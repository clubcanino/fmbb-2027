-- App FMBB 2027 · 03 Funciones. Todas security definer: comprueban el perfil y escriben por el usuario.

-- ---------- Cuentas ----------

-- Al entrar por primera vez, el usuario se ata al perfil que el administrador creó con su correo.
-- El correo del administrador inicial se crea solo como admin aceptado.
create or replace function atar_perfil_al_entrar()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) = 'pres.ceppb@gmail.com' then
    insert into perfil (user_id, correo, nombre, rol, aceptado)
    values (new.id, lower(new.email), 'Santiago Díaz Fandiño', 'admin', true)
    on conflict (correo) do update set user_id = excluded.user_id, rol = 'admin', aceptado = true;
  else
    update perfil set user_id = new.id where lower(correo) = lower(new.email) and user_id is null;
  end if;
  return new;
end $$;

drop trigger if exists atar_perfil on auth.users;
create trigger atar_perfil after insert on auth.users for each row execute function atar_perfil_al_entrar();

-- Nadie se asciende: perfiles solo por esta función y solo el administrador.
drop function if exists admin_perfil(text, text, text, text[], boolean);
create or replace function admin_perfil(p_correo text, p_rol text, p_pais text default null, p_disciplinas text[] default '{}', p_aceptado boolean default true, p_campeonato text default null)
returns perfil language plpgsql security definer set search_path = public as $$
declare r perfil; u uuid; v_antes perfil; mio text;
begin
  if not es_admin() then raise exception 'Solo el administrador gestiona cuentas' using errcode = '42501'; end if;
  if p_rol not in ('admin','operador','comunicacion','jefe_equipo') then raise exception 'Rol desconocido'; end if;
  if p_rol = 'jefe_equipo' and (p_pais is null or p_pais !~ '^[A-Z]{2}$') then raise exception 'Un jefe de equipo necesita país (código de dos letras)'; end if;
  select correo into mio from perfil where user_id = auth.uid();
  if lower(p_correo) = mio then raise exception 'No puedes cambiar tu propia cuenta; que lo haga otro administrador' using errcode = '42501'; end if;
  select * into v_antes from perfil where correo = lower(p_correo);
  if v_antes.id is not null and v_antes.rol = 'admin' and v_antes.aceptado and (p_rol <> 'admin' or not p_aceptado)
     and (select count(*) from perfil where rol = 'admin' and aceptado) <= 1 then
    raise exception 'No puede quedar la app sin administrador';
  end if;
  select id into u from auth.users where lower(email) = lower(p_correo) limit 1;
  insert into perfil (user_id, correo, rol, pais, disciplinas, aceptado, campeonato_id)
  values (u, lower(p_correo), p_rol, p_pais, coalesce(p_disciplinas, '{}'), p_aceptado, p_campeonato)
  on conflict (correo) do update
    set rol = excluded.rol, pais = excluded.pais, disciplinas = excluded.disciplinas, aceptado = excluded.aceptado,
        campeonato_id = excluded.campeonato_id, user_id = coalesce(perfil.user_id, excluded.user_id)
  returning * into r;
  insert into accion (id, campeonato_id, tipo, datos, antes, autor)
  values (gen_random_uuid(), coalesce(p_campeonato, (select id from campeonato where actual limit 1)), 'perfil',
          jsonb_build_object('correo', lower(p_correo), 'rol', p_rol, 'pais', p_pais, 'disciplinas', p_disciplinas, 'aceptado', p_aceptado),
          case when v_antes.id is null then null else to_jsonb(v_antes) - 'user_id' end, auth.uid());
  return r;
end $$;

-- El jefe de equipo propone cambios de los binomios de su país; el administrador los aprueba.
create or replace function jefe_corrige_binomio(p_binomio uuid, p_cambios jsonb)
returns binomio_correccion language plpgsql security definer set search_path = public as $$
declare p perfil; b binomio; r binomio_correccion; permitidos text[] := array['guia','perro','variedad','foto_url'];
begin
  p := mi_perfil();
  if p.id is null or p.rol not in ('jefe_equipo','admin') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  select * into b from binomio where id = p_binomio;
  if b is null then raise exception 'Binomio inexistente'; end if;
  if p.rol = 'jefe_equipo' and b.pais <> p.pais then raise exception 'Solo puedes corregir binomios de tu país (%)', p.pais using errcode = '42501'; end if;
  if exists (select 1 from jsonb_object_keys(p_cambios) k where k <> all (permitidos)) then raise exception 'Solo se pueden cambiar guía, perro, variedad y foto'; end if;
  insert into binomio_correccion (binomio_id, cambios, autor) values (p_binomio, p_cambios, auth.uid()) returning * into r;
  return r;
end $$;

create or replace function admin_resuelve_correccion(p_id uuid, p_aprobar boolean)
returns void language plpgsql security definer set search_path = public as $$
declare c binomio_correccion;
begin
  if not es_admin() then raise exception 'Solo el administrador' using errcode = '42501'; end if;
  select * into c from binomio_correccion where id = p_id and estado = 'pendiente';
  if c is null then raise exception 'Corrección inexistente o ya resuelta'; end if;
  if p_aprobar then
    update binomio set
      guia = coalesce(c.cambios->>'guia', guia), perro = coalesce(c.cambios->>'perro', perro),
      variedad = coalesce(c.cambios->>'variedad', variedad), foto_url = coalesce(c.cambios->>'foto_url', foto_url),
      actualizado_en = now()
    where id = c.binomio_id;
  end if;
  update binomio_correccion set estado = case when p_aprobar then 'aprobada' else 'rechazada' end, resuelta_en = now() where id = p_id;
end $$;

-- ---------- Participantes ----------
-- Lo que ve un usuario con sesión: sus binomios (mismo correo), los de su equipo si es jefe, y su rol.
create or replace function mis_binomios()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'correo', mi_correo(),
    'rol', (select p.rol from perfil p where p.user_id = auth.uid() and p.aceptado limit 1),
    'pais', (select p.pais from perfil p where p.user_id = auth.uid() and p.aceptado limit 1),
    'propios', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'campeonatoId', b.campeonato_id, 'disciplinaId', b.disciplina_id, 'dorsal', b.dorsal, 'pais', b.pais, 'guia', b.guia, 'perro', b.perro, 'fotoUrl', b.foto_url) order by b.campeonato_id, b.disciplina_id, b.dorsal)
                        from binomio b where mi_correo() is not null and lower(b.correo) = mi_correo()), '[]'::jsonb),
    'equipo', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'campeonatoId', b.campeonato_id, 'disciplinaId', b.disciplina_id, 'dorsal', b.dorsal, 'pais', b.pais, 'guia', b.guia, 'perro', b.perro, 'fotoUrl', b.foto_url, 'conCuenta', b.correo is not null) order by b.campeonato_id, b.disciplina_id, b.dorsal)
                       from binomio b join perfil p on p.user_id = auth.uid() and p.aceptado and p.rol = 'jefe_equipo' and p.pais = b.pais and (p.campeonato_id is null or p.campeonato_id = b.campeonato_id)
                       where correo_confirmado()), '[]'::jsonb)
  );
$$;

-- Foto del binomio: la pone el participante, su jefe de equipo o el administrador (sin aprobación). p_url null la quita.
create or replace function poner_foto(p_binomio uuid, p_url text)
returns binomio language plpgsql security definer set search_path = public as $$
declare b binomio;
begin
  if not puede_editar_binomio(p_binomio) then raise exception 'Sin permiso para cambiar esta foto' using errcode = '42501'; end if;
  if p_url is not null and p_url not like 'https://%' then raise exception 'La foto debe ser una URL https'; end if;
  select * into b from binomio where id = p_binomio;
  insert into accion (id, campeonato_id, disciplina_id, tipo, datos, antes, autor)
  values (gen_random_uuid(), b.campeonato_id, b.disciplina_id, 'foto', jsonb_build_object('binomioId', b.id, 'fotoUrl', p_url), jsonb_build_object('fotoUrl', b.foto_url), auth.uid());
  update binomio set foto_url = p_url, actualizado_en = now() where id = p_binomio returning * into b;
  return b;
end $$;

-- ---------- Avisos (mensajes de difusión) ----------
-- Los publican el administrador y el perfil de comunicación. Un aviso se puede ocultar (publicado = false), nunca se borra.
create or replace function publicar_aviso(p_campeonato text, p_texto text, p_disciplina text default null)
returns aviso language plpgsql security definer set search_path = public as $$
declare p perfil; r aviso;
begin
  p := mi_perfil();
  if p.id is null or p.rol not in ('admin','comunicacion') then raise exception 'Solo administración o comunicación publican avisos' using errcode = '42501'; end if;
  if length(trim(coalesce(p_texto, ''))) < 3 then raise exception 'El aviso está vacío'; end if;
  if p_disciplina is not null and not exists (select 1 from disciplina where campeonato_id = p_campeonato and id = p_disciplina) then raise exception 'Disciplina inexistente'; end if;
  insert into aviso (campeonato_id, texto, disciplina_id) values (p_campeonato, trim(p_texto), p_disciplina) returning * into r;
  insert into accion (id, campeonato_id, disciplina_id, tipo, datos, autor) values (gen_random_uuid(), p_campeonato, p_disciplina, 'aviso', jsonb_build_object('avisoId', r.id, 'texto', r.texto), auth.uid());
  return r;
end $$;

create or replace function ocultar_aviso(p_id uuid, p_publicado boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare p perfil; v aviso;
begin
  p := mi_perfil();
  if p.id is null or p.rol not in ('admin','comunicacion') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  select * into v from aviso where id = p_id;
  if v.id is null then raise exception 'Aviso inexistente'; end if;
  insert into accion (id, campeonato_id, tipo, datos, antes, autor) values (gen_random_uuid(), v.campeonato_id, 'aviso_visible', jsonb_build_object('avisoId', v.id, 'publicado', p_publicado), jsonb_build_object('publicado', v.publicado), auth.uid());
  update aviso set publicado = p_publicado where id = p_id;
end $$;

-- ---------- Datos para la app (misma forma que datos/ejemplo/*.json) ----------

create or replace function datos_campeonato(p_id text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'campeonato', (select jsonb_build_object('id', c.id, 'nombre', c.nombre, 'sede', c.sede, 'desde', to_char(c.desde, 'YYYY-MM-DD'), 'hasta', to_char(c.hasta, 'YYYY-MM-DD')) from campeonato c where c.id = p_id),
    'geo', (select c.geo from campeonato c where c.id = p_id),
    'oficina', (select c.oficina from campeonato c where c.id = p_id),
    'disciplinas', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'nombre', d.nombre, 'tipo', d.tipo, 'campoId', d.campo_id, 'categorias', d.categorias, 'equipoCuentan', d.equipo_cuentan) order by d.orden, d.id) from disciplina d where d.campeonato_id = p_id), '[]'::jsonb),
    'campos', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'nombre', k.nombre, 'x', k.x, 'y', k.y, 'etiqueta', k.etiqueta, 'videoUrl', k.video_url, 'lat', k.lat, 'lng', k.lng, 'fuera', k.fuera, 'antelacionMin', k.antelacion_min, 'direccion', k.direccion) order by k.id) from campo k where k.campeonato_id = p_id), '[]'::jsonb),
    'binomios', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'disciplinaId', b.disciplina_id, 'dorsal', b.dorsal, 'pais', b.pais, 'guia', b.guia, 'perro', b.perro, 'variedad', b.variedad, 'categoria', b.categoria, 'fotoUrl', b.foto_url, 'estado', b.estado, 'conCuenta', b.correo is not null) order by b.disciplina_id, b.dorsal) from binomio b where b.campeonato_id = p_id), '[]'::jsonb),
    'salidas', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'disciplinaId', s.disciplina_id, 'binomioId', s.binomio_id, 'fase', s.fase, 'dia', to_char(s.dia, 'YYYY-MM-DD'), 'campoId', s.campo_id, 'orden', s.orden, 'horaPrevista', to_char(s.hora_prevista, 'HH24:MI'), 'estado', s.estado, 'horaEntrada', s.hora_entrada, 'horaSalida', s.hora_salida) order by s.dia, s.campo_id, s.orden) from salida s where s.campeonato_id = p_id), '[]'::jsonb),
    'calificaciones', coalesce((select jsonb_agg(jsonb_build_object('salidaId', q.salida_id, 'total', q.total, 'detalle', q.detalle)) from calificacion q join salida s on s.id = q.salida_id where s.campeonato_id = p_id), '[]'::jsonb),
    'actividades', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'nombre', a.nombre, 'dia', to_char(a.dia, 'YYYY-MM-DD'), 'hora', to_char(a.hora, 'HH24:MI'), 'lugar', a.lugar) order by a.dia, a.hora) from actividad a where a.campeonato_id = p_id), '[]'::jsonb),
    'puntos', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'tipo', p.tipo, 'nombre', p.nombre, 'x', p.x, 'y', p.y, 'lat', p.lat, 'lng', p.lng)) from punto_plano p where p.campeonato_id = p_id), '[]'::jsonb),
    'enlaces', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'nombre', e.nombre, 'url', e.url) order by e.orden) from enlace e where e.campeonato_id = p_id), '[]'::jsonb),
    'avisos', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'fecha', v.fecha, 'texto', v.texto, 'disciplinaId', v.disciplina_id) order by v.fecha desc) from aviso v where v.campeonato_id = p_id and v.publicado), '[]'::jsonb),
    'estadosCampo', coalesce((select jsonb_agg(jsonb_build_object('campoId', x.campo_id, 'dia', to_char(x.dia, 'YYYY-MM-DD'), 'retrasoMin', x.retraso_min, 'pausaHasta', x.pausa_hasta)) from estado_campo x where x.campeonato_id = p_id), '[]'::jsonb),
    'generado', now()
  );
$$;

-- ---------- Importación (plantillas de Excel) ----------
-- p_json: {"binomios":[{disciplinaId,dorsal,pais,categoria,guia,perro,variedad,correo?}], "salidas":[{disciplinaId,dorsal,fase,dia,campoId,orden,horaPrevista}]}
-- El correo (opcional) solo se cambia si viene: un Excel sin esa columna no borra correos.
-- Crea o actualiza; no toca fotos, estados, calificaciones ni seguidores. Todo o nada.
create or replace function importar(p_campeonato text, p_json jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  b jsonb; s jsonb; n_crear int := 0; n_cambiar int := 0; n_igual int := 0; existente binomio; existente_s salida; bid uuid;
  cambios jsonb := '[]'::jsonb; choque record;
begin
  if not es_admin() then raise exception 'Solo el administrador puede importar' using errcode = '42501'; end if;
  if not exists (select 1 from campeonato where id = p_campeonato) then raise exception 'Campeonato % inexistente', p_campeonato; end if;

  -- Dorsal repetido dentro del propio archivo: se para antes de tocar nada
  if (select count(*) - count(distinct (x->>'disciplinaId') || '#' || (x->>'dorsal')) from jsonb_array_elements(coalesce(p_json->'binomios', '[]'::jsonb)) x) > 0 then
    raise exception 'Dorsal repetido dentro del archivo de participantes';
  end if;
  if (select count(*) - count(distinct (x->>'disciplinaId') || '#' || (x->>'dorsal') || '#' || lower(coalesce(x->>'fase','Único'))) from jsonb_array_elements(coalesce(p_json->'salidas', '[]'::jsonb)) x) > 0 then
    raise exception 'Salida repetida (mismo dorsal y fase) dentro del archivo de sorteo';
  end if;

  for b in select * from jsonb_array_elements(coalesce(p_json->'binomios', '[]'::jsonb)) loop
    if not exists (select 1 from disciplina where campeonato_id = p_campeonato and id = b->>'disciplinaId') then
      raise exception 'Disciplina % no existe en %', b->>'disciplinaId', p_campeonato;
    end if;
    select * into existente from binomio where campeonato_id = p_campeonato and disciplina_id = b->>'disciplinaId' and dorsal = (b->>'dorsal')::int;
    if existente is null then
      insert into binomio (campeonato_id, disciplina_id, dorsal, pais, guia, perro, variedad, categoria, correo)
      values (p_campeonato, b->>'disciplinaId', (b->>'dorsal')::int, upper(b->>'pais'), b->>'guia', b->>'perro', nullif(b->>'variedad',''), nullif(b->>'categoria',''), lower(nullif(b->>'correo','')));
      n_crear := n_crear + 1;
    elsif existente.pais is distinct from upper(b->>'pais') or existente.guia is distinct from (b->>'guia') or existente.perro is distinct from (b->>'perro')
          or existente.variedad is distinct from nullif(b->>'variedad','') or existente.categoria is distinct from nullif(b->>'categoria','')
          or (nullif(b->>'correo','') is not null and existente.correo is distinct from lower(b->>'correo')) then
      cambios := cambios || jsonb_build_object('tabla', 'binomio', 'id', existente.id, 'antes', jsonb_build_object('pais', existente.pais, 'guia', existente.guia, 'perro', existente.perro, 'variedad', existente.variedad, 'categoria', existente.categoria, 'correo', existente.correo));
      update binomio set pais = upper(b->>'pais'), guia = b->>'guia', perro = b->>'perro', variedad = nullif(b->>'variedad',''), categoria = nullif(b->>'categoria',''),
        correo = coalesce(lower(nullif(b->>'correo','')), correo), actualizado_en = now()
      where id = existente.id;
      n_cambiar := n_cambiar + 1;
    else
      n_igual := n_igual + 1;
    end if;
  end loop;

  for s in select * from jsonb_array_elements(coalesce(p_json->'salidas', '[]'::jsonb)) loop
    select id into bid from binomio where campeonato_id = p_campeonato and disciplina_id = s->>'disciplinaId' and dorsal = (s->>'dorsal')::int;
    if bid is null then raise exception 'El dorsal % de % no está en participantes', s->>'dorsal', s->>'disciplinaId'; end if;
    if not exists (select 1 from campo where campeonato_id = p_campeonato and id = s->>'campoId') then raise exception 'El campo % no existe', s->>'campoId'; end if;
    select * into existente_s from salida where binomio_id = bid and lower(fase) = lower(coalesce(s->>'fase','Único'));
    if existente_s is null then
      insert into salida (campeonato_id, disciplina_id, binomio_id, fase, dia, campo_id, orden, hora_prevista)
      values (p_campeonato, s->>'disciplinaId', bid, coalesce(s->>'fase','Único'), (s->>'dia')::date, s->>'campoId', (s->>'orden')::int, (s->>'horaPrevista')::time);
      n_crear := n_crear + 1;
    elsif existente_s.dia <> (s->>'dia')::date or existente_s.campo_id <> (s->>'campoId') or existente_s.orden <> (s->>'orden')::int or existente_s.hora_prevista <> (s->>'horaPrevista')::time then
      cambios := cambios || jsonb_build_object('tabla', 'salida', 'id', existente_s.id, 'antes', jsonb_build_object('dia', existente_s.dia, 'campoId', existente_s.campo_id, 'orden', existente_s.orden, 'horaPrevista', existente_s.hora_prevista));
      update salida set dia = (s->>'dia')::date, campo_id = s->>'campoId', orden = (s->>'orden')::int, hora_prevista = (s->>'horaPrevista')::time, actualizado_en = now()
      where id = existente_s.id;
      n_cambiar := n_cambiar + 1;
    else
      n_igual := n_igual + 1;
    end if;
  end loop;

  -- Dos salidas vivas no pueden compartir campo, día y orden (una antigua que ya no viene en el archivo chocaría con la nueva)
  select s1.orden, s1.campo_id, s1.dia, b1.dorsal as dorsal1, b2.dorsal as dorsal2 into choque
  from salida s1 join salida s2 on s1.campeonato_id = s2.campeonato_id and s1.dia = s2.dia and s1.campo_id = s2.campo_id and s1.orden = s2.orden and s1.id < s2.id
  join binomio b1 on b1.id = s1.binomio_id join binomio b2 on b2.id = s2.binomio_id
  where s1.campeonato_id = p_campeonato and s1.estado <> 'anulada' and s2.estado <> 'anulada' limit 1;
  if choque is not null then
    raise exception 'Dos salidas ocupan el orden % del campo % el día %: dorsales % y %. Anula la que sobre desde administración (ausentes) y vuelve a publicar', choque.orden, choque.campo_id, choque.dia, choque.dorsal1, choque.dorsal2;
  end if;
  insert into accion (id, campeonato_id, tipo, datos, antes, autor)
  values (gen_random_uuid(), p_campeonato, 'importar', jsonb_build_object('creados', n_crear, 'cambiados', n_cambiar, 'iguales', n_igual), cambios, auth.uid());
  return jsonb_build_object('creados', n_crear, 'cambiados', n_cambiar, 'iguales', n_igual);
end $$;

-- Anular una salida que ya no está en el sorteo (no se borra: queda como anulada). Solo administrador.
create or replace function admin_anula_salida(p_salida uuid)
returns void language plpgsql security definer set search_path = public as $$
declare s salida;
begin
  if not es_admin() then raise exception 'Solo el administrador' using errcode = '42501'; end if;
  select * into s from salida where id = p_salida;
  if s.id is null then raise exception 'Salida inexistente'; end if;
  insert into accion (id, campeonato_id, disciplina_id, salida_id, tipo, antes, autor)
  values (gen_random_uuid(), s.campeonato_id, s.disciplina_id, s.id, 'anular', jsonb_build_object('estado', s.estado, 'hora_entrada', s.hora_entrada, 'hora_salida', s.hora_salida), auth.uid());
  update salida set estado = 'anulada', actualizado_en = now() where id = s.id;
end $$;

-- ---------- Acciones de pista ----------
-- p: {"id": uuid del móvil, "campeonatoId", "disciplinaId", "salidaId", "tipo", "datos": {...}, "horaMovil": iso}
-- Tipos: entra, termina, salta, reincorpora, noPresentado, retirado, descalificado, calificar, deshacer,
-- retraso {minutos} y pausa {hasta} (sobre datos.campoId + datos.dia, sin salida).
create or replace function aplicar_accion(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s salida; q calificacion; n_filas int; insertada boolean; hora timestamptz; ultima accion; v_antes jsonb; siguiente uuid; ec estado_campo;
begin
  if (p->>'disciplinaId') is null or (p->>'campeonatoId') is null or not puede_operar(p->>'campeonatoId', p->>'disciplinaId') then
    raise exception 'Sin permiso para operar en esta disciplina' using errcode = '42501';
  end if;
  hora := coalesce((p->>'horaMovil')::timestamptz, now());

  insert into accion (id, campeonato_id, disciplina_id, salida_id, tipo, datos, autor, hora_movil)
  values ((p->>'id')::uuid, p->>'campeonatoId', p->>'disciplinaId', (p->>'salidaId')::uuid, p->>'tipo', coalesce(p->'datos', '{}'::jsonb), auth.uid(), hora)
  on conflict (id) do nothing;
  get diagnostics n_filas = row_count;
  insertada := n_filas > 0;
  if not insertada then return jsonb_build_object('repetida', true); end if;

  if p->>'tipo' = 'deshacer' then
    select * into ultima from accion where autor = auth.uid() and campeonato_id = p->>'campeonatoId' and disciplina_id = p->>'disciplinaId'
      and tipo not in ('deshacer','importar') and not deshecha order by creada_en desc limit 1;
    if ultima is null then raise exception 'Nada que deshacer'; end if;
    if ultima.tipo = 'calificar' then
      if ultima.antes is null or ultima.antes = 'null'::jsonb then delete from calificacion where salida_id = ultima.salida_id;
      else update calificacion set total = (ultima.antes->>'total')::numeric, detalle = ultima.antes->'detalle', actualizado_en = now() where salida_id = ultima.salida_id; end if;
    else
      update salida set estado = ultima.antes->>'estado', hora_entrada = (ultima.antes->>'hora_entrada')::timestamptz, hora_salida = (ultima.antes->>'hora_salida')::timestamptz, actualizado_en = now()
      where id = ultima.salida_id;
      if (ultima.datos->>'siguienteId') is not null then
        update salida set estado = 'pendiente', hora_entrada = null, actualizado_en = now() where id = (ultima.datos->>'siguienteId')::uuid and estado = 'enPista';
      end if;
    end if;
    if ultima.tipo in ('retraso', 'pausa') then
      update estado_campo set retraso_min = (ultima.antes->>'retraso_min')::int, pausa_hasta = (ultima.antes->>'pausa_hasta')::timestamptz, actualizado_en = now()
      where campeonato_id = ultima.campeonato_id and campo_id = ultima.datos->>'campoId' and dia = (ultima.datos->>'dia')::date;
    end if;
    update accion set deshecha = true where id = ultima.id;
    update accion set datos = datos || jsonb_build_object('deshizo', ultima.id) where id = (p->>'id')::uuid;
    return jsonb_build_object('deshecha', ultima.id, 'tipo', ultima.tipo);
  end if;

  if p->>'tipo' in ('retraso', 'pausa') then
    if (p->'datos'->>'campoId') is null or (p->'datos'->>'dia') is null then raise exception 'Retraso y pausa necesitan campo y día'; end if;
    if not exists (select 1 from campo where campeonato_id = p->>'campeonatoId' and id = p->'datos'->>'campoId') then raise exception 'Campo inexistente'; end if;
    insert into estado_campo (campeonato_id, campo_id, dia) values (p->>'campeonatoId', p->'datos'->>'campoId', (p->'datos'->>'dia')::date)
    on conflict (campeonato_id, campo_id, dia) do nothing;
    select * into ec from estado_campo where campeonato_id = p->>'campeonatoId' and campo_id = p->'datos'->>'campoId' and dia = (p->'datos'->>'dia')::date;
    v_antes := jsonb_build_object('retraso_min', ec.retraso_min, 'pausa_hasta', ec.pausa_hasta);
    if p->>'tipo' = 'retraso' then
      update estado_campo set retraso_min = retraso_min + coalesce((p->'datos'->>'minutos')::int, 0), actualizado_en = now()
      where campeonato_id = ec.campeonato_id and campo_id = ec.campo_id and dia = ec.dia;
    else
      update estado_campo set pausa_hasta = (p->'datos'->>'hasta')::timestamptz, actualizado_en = now()
      where campeonato_id = ec.campeonato_id and campo_id = ec.campo_id and dia = ec.dia;
    end if;
    update accion set antes = v_antes where id = (p->>'id')::uuid;
    return jsonb_build_object('ok', true);
  end if;

  select * into s from salida where id = (p->>'salidaId')::uuid and disciplina_id = p->>'disciplinaId' and campeonato_id = p->>'campeonatoId';
  if s.id is null then raise exception 'Salida inexistente en esta disciplina y campeonato'; end if;
  if s.estado = 'anulada' then raise exception 'La salida está anulada'; end if;
  -- Dos operadores: si la acción ya no cambia nada (el otro la hizo antes), no se repite
  if (p->>'tipo' = 'termina' and s.estado = 'terminado') or (p->>'tipo' = 'entra' and s.estado = 'enPista') then
    update accion set datos = datos || '{"sinCambio": true}'::jsonb where id = (p->>'id')::uuid;
    return jsonb_build_object('sinCambio', true);
  end if;

  if p->>'tipo' = 'calificar' then
    select * into q from calificacion where salida_id = s.id;
    v_antes := case when q is null then 'null'::jsonb else jsonb_build_object('total', q.total, 'detalle', q.detalle) end;
    insert into calificacion (salida_id, total, detalle) values (s.id, (p->'datos'->>'total')::numeric, coalesce(p->'datos'->'detalle', '{}'::jsonb))
    on conflict (salida_id) do update set total = excluded.total, detalle = excluded.detalle, actualizado_en = now();
    update accion set antes = v_antes where id = (p->>'id')::uuid;
    return jsonb_build_object('ok', true);
  end if;

  v_antes := jsonb_build_object('estado', s.estado, 'hora_entrada', s.hora_entrada, 'hora_salida', s.hora_salida);
  case p->>'tipo'
    when 'entra' then update salida set estado = 'enPista', hora_entrada = hora, actualizado_en = now() where id = s.id;
    when 'termina' then
      update salida set estado = 'terminado', hora_salida = hora, hora_entrada = coalesce(hora_entrada, hora), actualizado_en = now() where id = s.id;
      -- el siguiente pendiente del mismo campo y día pasa a pista
      select id into siguiente from salida where campeonato_id = s.campeonato_id and disciplina_id = s.disciplina_id and fase = s.fase and campo_id = s.campo_id and dia = s.dia and estado = 'pendiente' and orden > s.orden order by orden limit 1;
      if siguiente is not null then
        update salida set estado = 'enPista', hora_entrada = hora, actualizado_en = now() where id = siguiente;
        update accion set datos = datos || jsonb_build_object('siguienteId', siguiente) where id = (p->>'id')::uuid;
      end if;
    when 'salta' then update salida set estado = 'saltado', actualizado_en = now() where id = s.id;
    when 'reincorpora' then update salida set estado = 'pendiente', hora_entrada = null, hora_salida = null, actualizado_en = now() where id = s.id;
    when 'noPresentado' then update salida set estado = 'noPresentado', actualizado_en = now() where id = s.id;
    when 'retirado' then update salida set estado = 'retirado', actualizado_en = now() where id = s.id;
    when 'descalificado' then update salida set estado = 'descalificado', actualizado_en = now() where id = s.id;
    else raise exception 'Tipo de acción desconocido: %', p->>'tipo';
  end case;
  update accion set antes = v_antes where id = (p->>'id')::uuid;
  return jsonb_build_object('ok', true);
end $$;

-- Permisos de ejecución: el público solo lee datos; lo demás, usuarios identificados (las funciones comprueban el perfil).
revoke all on function datos_campeonato(text) from public;
grant execute on function datos_campeonato(text) to anon, authenticated;
revoke all on function importar(text, jsonb) from public, anon;
grant execute on function importar(text, jsonb) to authenticated;
revoke all on function aplicar_accion(jsonb) from public, anon;
grant execute on function aplicar_accion(jsonb) to authenticated;
revoke all on function admin_perfil(text, text, text, text[], boolean, text) from public, anon;
grant execute on function admin_perfil(text, text, text, text[], boolean, text) to authenticated;
revoke all on function publicar_aviso(text, text, text) from public, anon;
grant execute on function publicar_aviso(text, text, text) to authenticated;
revoke all on function ocultar_aviso(uuid, boolean) from public, anon;
grant execute on function ocultar_aviso(uuid, boolean) to authenticated;
revoke all on function admin_anula_salida(uuid) from public, anon;
grant execute on function admin_anula_salida(uuid) to authenticated;
revoke all on function jefe_corrige_binomio(uuid, jsonb) from public, anon;
grant execute on function jefe_corrige_binomio(uuid, jsonb) to authenticated;
revoke all on function admin_resuelve_correccion(uuid, boolean) from public, anon;
grant execute on function admin_resuelve_correccion(uuid, boolean) to authenticated;
revoke all on function mi_perfil() from public, anon;
grant execute on function mi_perfil() to authenticated;
grant execute on function es_admin() to anon, authenticated;
grant execute on function tiene_perfil() to authenticated;
grant execute on function puede_operar(text, text) to authenticated;
grant execute on function correo_confirmado() to authenticated;
