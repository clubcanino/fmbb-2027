-- App FMBB 2027 · Pruebas de seguridad. Pegar ENTERO en el SQL Editor: crea usuarios de prueba, comprueba las
-- reglas y deshace todo al final (rollback). Debe terminar con el aviso «PRUEBAS OK».
begin;

-- Usuarios de prueba (desaparecen con el rollback)
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba-admin@example.org', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba-jefe-fr@example.org', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba-sin-perfil@example.org', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('44444444-4444-4444-4444-444444444444', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba-operador@example.org', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('55555555-5555-5555-5555-555555555555', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba-participante@example.org', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into perfil (user_id, correo, rol, aceptado) values ('11111111-1111-1111-1111-111111111111', 'prueba-admin@example.org', 'admin', true);
insert into perfil (user_id, correo, rol, pais, aceptado) values ('22222222-2222-2222-2222-222222222222', 'prueba-jefe-fr@example.org', 'jefe_equipo', 'FR', true);
insert into perfil (user_id, correo, rol, disciplinas, aceptado) values ('44444444-4444-4444-4444-444444444444', 'prueba-operador@example.org', 'operador', '{igp}', true);

do $$
declare
  r jsonb; n int; b_es uuid; b_fr uuid; s1 uuid; fallo boolean; antes int;
begin
  -- Como administrador: importar dos binomios y sus salidas
  perform set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  perform set_config('role', 'authenticated', true);
  r := importar('nacionales-2027', '{"binomios":[
      {"disciplinaId":"igp","dorsal":901,"pais":"ES","guia":"Prueba ES","perro":"Perro ES","correo":"Prueba-Participante@example.org"},
      {"disciplinaId":"igp","dorsal":902,"pais":"FR","guia":"Prueba FR","perro":"Perro FR"}],
    "salidas":[
      {"disciplinaId":"igp","dorsal":901,"fase":"B","dia":"2027-02-20","campoId":"estadio","orden":901,"horaPrevista":"17:00"},
      {"disciplinaId":"igp","dorsal":902,"fase":"B","dia":"2027-02-20","campoId":"estadio","orden":902,"horaPrevista":"17:20"}]}'::jsonb);
  if (r->>'creados')::int <> 4 then raise exception 'importar debía crear 4, creó %', r; end if;
  r := importar('nacionales-2027', '{"binomios":[{"disciplinaId":"igp","dorsal":901,"pais":"ES","guia":"Prueba ES","perro":"Perro ES"}],"salidas":[]}'::jsonb);
  if (r->>'iguales')::int <> 1 then raise exception 'volver a importar lo mismo (sin columna de correo) debía dar 1 igual: %', r; end if;
  if (select correo from binomio where disciplina_id = 'igp' and dorsal = 901) <> 'prueba-participante@example.org' then raise exception 'el correo no se guardó en minúsculas o se borró al reimportar sin correo'; end if;
  r := datos_campeonato('nacionales-2027');
  if r::text like '%prueba-participante@example.org%' then raise exception 'datos_campeonato publica correos'; end if;
  if (select x->>'conCuenta' from jsonb_array_elements(r->'binomios') x where (x->>'dorsal')::int = 901) <> 'true' then raise exception 'datos_campeonato no marca conCuenta'; end if;
  select id into b_es from binomio where disciplina_id = 'igp' and dorsal = 901;
  select id into b_fr from binomio where disciplina_id = 'igp' and dorsal = 902;
  select id into s1 from salida where binomio_id = b_es;

  -- 3. Dorsal repetido en el archivo: nada cambia
  select count(*) into antes from binomio;
  fallo := false;
  begin
    perform importar('nacionales-2027', '{"binomios":[{"disciplinaId":"igp","dorsal":903,"pais":"ES","guia":"a","perro":"b"},{"disciplinaId":"igp","dorsal":903,"pais":"ES","guia":"c","perro":"d"}],"salidas":[]}'::jsonb);
  exception when others then fallo := true; end;
  if not fallo then raise exception 'importar debía rechazar el dorsal repetido'; end if;
  select count(*) into n from binomio;
  if n <> antes then raise exception 'importar con error dejó filas (% → %)', antes, n; end if;

  -- 1. Jefe de equipo de FR: no puede tocar ES, ni directamente ni por función
  perform set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  -- Un update directo debe fallar por privilegios o, como mucho, no tocar ninguna fila (RLS)
  begin
    update binomio set guia = 'HACKEADO' where id = b_es;
    get diagnostics n = row_count;
    if n <> 0 then raise exception 'RLS permitió un update directo al jefe de equipo'; end if;
  exception when insufficient_privilege then null; end;
  fallo := false;
  begin
    perform jefe_corrige_binomio(b_es, '{"guia":"Otro"}'::jsonb);
  exception when others then fallo := true; end;
  if not fallo then raise exception 'jefe_corrige_binomio permitió corregir un binomio de otro país'; end if;
  perform jefe_corrige_binomio(b_fr, '{"perro":"Perro FR corregido"}'::jsonb); -- el suyo sí
  if (select count(*) from binomio_correccion where binomio_id = b_fr) <> 1 then raise exception 'la corrección propia no quedó registrada'; end if;
  fallo := false;
  begin
    perform importar('nacionales-2027', '{"binomios":[],"salidas":[]}'::jsonb);
  exception when others then fallo := true; end;
  if not fallo then raise exception 'un jefe de equipo pudo importar'; end if;

  -- 5. Participante (sin perfil, mismo correo que el binomio 901): foto de su binomio sí, de otro no; un jefe, la de su país
  perform set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
  if not puede_editar_binomio(b_es) then raise exception 'el participante no puede editar su propio binomio'; end if;
  if puede_editar_binomio(b_fr) then raise exception 'el participante puede editar un binomio ajeno'; end if;
  if jsonb_array_length(mis_binomios()->'propios') <> 1 then raise exception 'mis_binomios no devuelve el binomio del participante: %', mis_binomios(); end if;
  perform poner_foto(b_es, 'https://example.org/foto.jpg');
  if (select foto_url from binomio where id = b_es) <> 'https://example.org/foto.jpg' then raise exception 'poner_foto no guardó la foto'; end if;
  fallo := false;
  begin
    perform poner_foto(b_fr, 'https://example.org/foto.jpg');
  exception when others then fallo := true; end;
  if not fallo then raise exception 'el participante pudo poner la foto de otro'; end if;
  fallo := false;
  begin
    perform poner_foto(b_es, 'http://inseguro.example.org/foto.jpg');
  exception when others then fallo := true; end;
  if not fallo then raise exception 'se aceptó una foto sin https'; end if;
  if binomio_de_foto('binomios/' || b_es || '.jpg') <> b_es or binomio_de_foto('otra/cosa.jpg') is not null then raise exception 'binomio_de_foto no saca el id de la ruta'; end if;
  perform set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  if not puede_editar_binomio(b_fr) or puede_editar_binomio(b_es) then raise exception 'el jefe de FR debía poder con FR y no con ES'; end if;
  if not exists (select 1 from jsonb_array_elements(mis_binomios()->'equipo') x where (x->>'id')::uuid = b_fr) then raise exception 'mis_binomios no devuelve el equipo del jefe'; end if;
  if exists (select 1 from jsonb_array_elements(mis_binomios()->'equipo') x where (x->>'id')::uuid = b_es) then raise exception 'mis_binomios da al jefe de FR un binomio de ES'; end if;
  perform poner_foto(b_fr, null);

  -- 4. Usuario sin perfil: no puede nada
  perform set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
  if tiene_perfil() or (mi_perfil()).id is not null then raise exception 'mi_perfil devolvió algo para un usuario sin perfil'; end if;
  if puede_editar_binomio(b_es) or puede_editar_binomio(b_fr) then raise exception 'un usuario sin perfil ni correo de participante puede editar binomios'; end if;
  fallo := false;
  begin
    perform aplicar_accion(jsonb_build_object('id', gen_random_uuid(), 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'salidaId', s1, 'tipo', 'entra'));
  exception when others then fallo := true; end;
  if not fallo then raise exception 'un usuario sin perfil pudo aplicar una acción'; end if;

  -- 2. Operador de IGP: la misma acción dos veces no se aplica dos veces; terminar pasa el siguiente a pista; deshacer
  perform set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000001', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'salidaId', s1, 'tipo', 'entra', 'horaMovil', '2027-02-20T17:03:00+01:00'));
  if (select estado from salida where id = s1) <> 'enPista' then raise exception 'entra no puso la salida en pista'; end if;
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000001', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'salidaId', s1, 'tipo', 'entra'));
  if coalesce((r->>'repetida')::boolean, false) is not true then raise exception 'la acción repetida no se detectó: %', r; end if;
  select count(*) into n from accion where id = 'aaaaaaaa-0000-0000-0000-000000000001';
  if n <> 1 then raise exception 'la acción repetida: % filas visibles (respuesta %; perfil %)', n, r, (select rol from perfil where user_id = auth.uid()); end if;
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000002', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'salidaId', s1, 'tipo', 'termina'));
  if (select estado from salida where id = s1) <> 'terminado' then raise exception 'termina no cerró la salida'; end if;
  if (select estado from salida where binomio_id = b_fr) <> 'enPista' then raise exception 'al terminar, el siguiente no pasó a pista'; end if;
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000003', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'tipo', 'deshacer'));
  if (select estado from salida where id = s1) <> 'enPista' then raise exception 'deshacer no devolvió la salida a pista'; end if;
  if (select estado from salida where binomio_id = b_fr) <> 'pendiente' then raise exception 'deshacer no devolvió el siguiente a pendiente'; end if;
  fallo := false;
  begin
    perform aplicar_accion(jsonb_build_object('id', gen_random_uuid(), 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'agility', 'salidaId', s1, 'tipo', 'entra'));
  exception when others then fallo := true; end;
  if not fallo then raise exception 'un operador de IGP pudo actuar en Agility'; end if;

  -- Retraso y pausa: se declaran por campo y día; deshacer los revierte
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000010', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'tipo', 'retraso', 'datos', jsonb_build_object('campoId', 'estadio', 'dia', '2027-02-20', 'minutos', 5)));
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000011', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'tipo', 'pausa', 'datos', jsonb_build_object('campoId', 'estadio', 'dia', '2027-02-20', 'hasta', '2027-02-20T12:00:00+01:00')));
  if (select retraso_min from estado_campo where campo_id = 'estadio' and dia = '2027-02-20') <> 5 then raise exception 'retraso no guardado'; end if;
  if (select pausa_hasta from estado_campo where campo_id = 'estadio' and dia = '2027-02-20') is null then raise exception 'pausa no guardada'; end if;
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000012', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'tipo', 'deshacer'));
  if (select pausa_hasta from estado_campo where campo_id = 'estadio' and dia = '2027-02-20') is not null then raise exception 'deshacer no quitó la pausa'; end if;
  r := datos_campeonato('nacionales-2027');
  if (r->'estadosCampo'->0->>'retrasoMin')::int <> 5 then raise exception 'datos_campeonato no trae estadosCampo: %', r->'estadosCampo'; end if;

  -- Dos operadores: terminar lo ya terminado no cambia nada
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000013', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'salidaId', s1, 'tipo', 'termina'));
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000014', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'salidaId', s1, 'tipo', 'termina'));
  if coalesce((r->>'sinCambio')::boolean, false) is not true then raise exception 'terminar dos veces debía ser sinCambio: %', r; end if;

  -- Campeonato que no cuadra con la salida: rechazado
  fallo := false;
  begin
    perform aplicar_accion(jsonb_build_object('id', gen_random_uuid(), 'campeonatoId', 'mundial-2027', 'disciplinaId', 'igp', 'salidaId', s1, 'tipo', 'entra'));
  exception when others then fallo := true; end;
  if not fallo then raise exception 'se aceptó una acción con campeonato que no es el de la salida'; end if;

  -- Un operador no gestiona cuentas, ni un jefe de equipo se cambia de país
  fallo := false;
  begin
    perform admin_perfil('prueba-operador@example.org', 'admin');
  exception when others then fallo := true; end;
  if not fallo then raise exception 'un operador pudo ascenderse'; end if;
  perform set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
  fallo := false;
  begin
    perform admin_perfil('prueba-jefe-fr@example.org', 'jefe_equipo', 'ES');
  exception when others then fallo := true; end;
  if not fallo then raise exception 'un jefe de equipo pudo cambiarse de país'; end if;

  -- El administrador no se toca a sí mismo ni deja la app sin administrador
  perform set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  fallo := false;
  begin
    perform admin_perfil('prueba-admin@example.org', 'operador');
  exception when others then fallo := true; end;
  if not fallo then raise exception 'el administrador pudo cambiar su propia cuenta'; end if;
  perform admin_perfil('nuevo-operador@example.org', 'operador', null, '{agility}', true, 'nacionales-2027');
  if (select count(*) from accion where tipo = 'perfil') < 1 then raise exception 'admin_perfil no dejó rastro en accion'; end if;

  -- Termina no pasa a pista a una salida de otra disciplina en el mismo campo y día
  perform importar('nacionales-2027', '{"binomios":[{"disciplinaId":"agility","dorsal":950,"pais":"ES","guia":"Prueba AG","perro":"Perro AG"}],
    "salidas":[{"disciplinaId":"agility","dorsal":950,"fase":"Manga 1","dia":"2027-02-20","campoId":"estadio","orden":903,"horaPrevista":"17:40"}]}'::jsonb);
  perform set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000015', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'salidaId', (select id from salida where binomio_id = b_fr), 'tipo', 'reincorpora'));
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000016', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'salidaId', (select id from salida where binomio_id = b_fr), 'tipo', 'entra'));
  r := aplicar_accion(jsonb_build_object('id', 'aaaaaaaa-0000-0000-0000-000000000017', 'campeonatoId', 'nacionales-2027', 'disciplinaId', 'igp', 'salidaId', (select id from salida where binomio_id = b_fr), 'tipo', 'termina'));
  if (select estado from salida where disciplina_id = 'agility' and orden = 903) <> 'pendiente' then raise exception 'termina pasó a pista una salida de otra disciplina'; end if;

  -- Avisos: el operador no puede; el administrador sí, y el público los ve
  fallo := false;
  begin
    perform publicar_aviso('nacionales-2027', 'Prueba de aviso');
  exception when others then fallo := true; end;
  if not fallo then raise exception 'un operador pudo publicar un aviso'; end if;
  perform set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
  perform publicar_aviso('nacionales-2027', 'Prueba de aviso de administración', 'igp');
  if (select count(*) from aviso where texto = 'Prueba de aviso de administración') <> 1 then raise exception 'el aviso no se guardó'; end if;
  perform set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);

  -- El público no ve perfiles ni acciones
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('role', 'anon', true);
  if (select count(*) from perfil) <> 0 then raise exception 'anon ve perfiles'; end if;
  if (select count(*) from accion) <> 0 then raise exception 'anon ve acciones'; end if;
  perform set_config('role', 'authenticated', true);

  -- datos_campeonato devuelve los binomios de prueba con la forma de la app
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  r := datos_campeonato('nacionales-2027');
  if jsonb_array_length(r->'binomios') < 2 or (r->'salidas'->0->>'horaPrevista') !~ '^\d\d:\d\d$' then raise exception 'datos_campeonato no tiene la forma esperada'; end if;

  raise notice 'PRUEBAS OK';
end $$;

rollback;
