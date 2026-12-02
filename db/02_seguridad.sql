-- App FMBB 2027 · 02 Seguridad (RLS). Idempotente.
-- Regla: el público lee; nadie escribe directamente salvo por las funciones de 03. Un jefe de equipo
-- solo toca lo de su país, y solo a través de binomio_correccion.

-- Solo cuenta un usuario con el correo confirmado (el enlace mágico lo confirma)
create or replace function correo_confirmado()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null);
$$;

create or replace function mi_perfil()
returns perfil language sql stable security definer set search_path = public as $$
  select p.* from perfil p where p.user_id = auth.uid() and p.aceptado and correo_confirmado() limit 1;
$$;

create or replace function tiene_perfil()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfil where user_id = auth.uid() and aceptado) and correo_confirmado();
$$;

create or replace function es_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfil where user_id = auth.uid() and aceptado and rol = 'admin') and correo_confirmado();
$$;

-- Correo (confirmado) del usuario actual, en minúsculas
create or replace function mi_correo()
returns text language sql stable security definer set search_path = public as $$
  select lower(u.email) from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
$$;

-- Quién puede tocar la ficha de un binomio (foto): el propio participante (mismo correo), el jefe de equipo de su país y el administrador
create or replace function puede_editar_binomio(p_binomio uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select correo_confirmado() and exists (
    select 1 from binomio b where b.id = p_binomio and (
      (b.correo is not null and lower(b.correo) = mi_correo())
      or exists (select 1 from perfil p where p.user_id = auth.uid() and p.aceptado
                 and (p.rol = 'admin' or (p.rol = 'jefe_equipo' and p.pais = b.pais and (p.campeonato_id is null or p.campeonato_id = b.campeonato_id))))
    ));
$$;

-- Operar: administrador, u operador con esa disciplina y de ese campeonato (o sin campeonato fijado)
create or replace function puede_operar(p_campeonato text, p_disciplina text)
returns boolean language sql stable security definer set search_path = public as $$
  select correo_confirmado() and exists (
    select 1 from perfil
    where user_id = auth.uid() and aceptado
      and (rol = 'admin' or (rol = 'operador' and p_disciplina = any (disciplinas) and (campeonato_id is null or campeonato_id = p_campeonato)))
  );
$$;
drop function if exists puede_operar(text);

do $$
declare t text;
begin
  foreach t in array array['campeonato','campo','disciplina','binomio','salida','calificacion','actividad','punto_plano','enlace','aviso','incidencia','perfil','accion','binomio_correccion','estado_campo'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
  end loop;
end $$;

-- Lectura pública
do $$
declare t text;
begin
  foreach t in array array['campeonato','campo','disciplina','binomio','salida','calificacion','actividad','punto_plano','enlace','estado_campo'] loop
    execute format('drop policy if exists lectura_publica on %I', t);
    execute format('create policy lectura_publica on %I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

drop policy if exists avisos_publicados on aviso;
create policy avisos_publicados on aviso for select to anon, authenticated using (publicado or es_admin());

drop policy if exists incidencias_organizacion on incidencia;
create policy incidencias_organizacion on incidencia for select to authenticated using (tiene_perfil());

-- Perfiles: cada uno ve el suyo; el administrador, todos.
drop policy if exists perfil_propio on perfil;
create policy perfil_propio on perfil for select to authenticated using (user_id = auth.uid() or es_admin());

-- Acciones: la organización las lee; se escriben solo por aplicar_accion.
drop policy if exists acciones_organizacion on accion;
create policy acciones_organizacion on accion for select to authenticated using (tiene_perfil());

-- Correcciones: el jefe de equipo ve las suyas; el administrador todas. Se insertan por jefe_corrige_binomio.
drop policy if exists correcciones_propias on binomio_correccion;
create policy correcciones_propias on binomio_correccion for select to authenticated using (autor = auth.uid() or es_admin());

-- Sin políticas de insert/update/delete: ninguna escritura directa con la clave pública.
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public grant select on tables to anon, authenticated;

-- ---------- Almacén de fotos (Supabase Storage) ----------
-- Cubo público «fotos»: cualquiera ve las fotos; solo quien puede editar el binomio sube la suya (ruta binomios/<id>.jpg, 1 MB máx.).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 1048576, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function binomio_de_foto(p_ruta text)
returns uuid language sql immutable as $$
  select case when p_ruta ~ '^binomios/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$' then substring(p_ruta from 10 for 36)::uuid end;
$$;

drop policy if exists fotos_lectura on storage.objects;
create policy fotos_lectura on storage.objects for select to anon, authenticated using (bucket_id = 'fotos');
drop policy if exists fotos_subida on storage.objects;
create policy fotos_subida on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and puede_editar_binomio(binomio_de_foto(name)));
drop policy if exists fotos_cambio on storage.objects;
create policy fotos_cambio on storage.objects for update to authenticated using (bucket_id = 'fotos' and puede_editar_binomio(binomio_de_foto(name))) with check (bucket_id = 'fotos' and puede_editar_binomio(binomio_de_foto(name)));
drop policy if exists fotos_borrado on storage.objects;
create policy fotos_borrado on storage.objects for delete to authenticated using (bucket_id = 'fotos' and puede_editar_binomio(binomio_de_foto(name)));
