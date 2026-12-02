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
