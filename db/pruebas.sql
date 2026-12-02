-- App FMBB 2027 · Pruebas de seguridad. Pegar ENTERO en el SQL Editor: crea usuarios de prueba, comprueba las
-- reglas y deshace todo al final (rollback). Debe terminar con el aviso «PRUEBAS OK».
begin;

-- Usuarios de prueba (desaparecen con el rollback)
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba-admin@example.org', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba-jefe-fr@example.org', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba-sin-perfil@example.org', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('44444444-4444-4444-4444-444444444444', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'prueba-operador@example.org', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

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
      {"disciplinaId":"igp","dorsal":901,"pais":"ES","guia":"Prueba ES","perro":"Perro ES"},
      {"disciplinaId":"igp","dorsal":902,"pais":"FR","guia":"Prueba FR","perro":"Perro FR"}],
    "salidas":[
      {"disciplinaId":"igp","dorsal":901,"fase":"B","dia":"2027-02-20","campoId":"estadio","orden":901,"horaPrevista":"17:00"},
      {"disciplinaId":"igp","dorsal":902,"fase":"B","dia":"2027-02-20","campoId":"estadio","orden":902,"horaPrevista":"17:20"}]}'::jsonb);
  if (r->>'creados')::int <> 4 then raise exception 'importar debía crear 4, creó %', r; end if;
  r := importar('nacionales-2027', '{"binomios":[{"disciplinaId":"igp","dorsal":901,"pais":"ES","guia":"Prueba ES","perro":"Perro ES"}],"salidas":[]}'::jsonb);
  if (r->>'iguales')::int <> 1 then raise exception 'volver a importar lo mismo debía dar 1 igual: %', r; end if;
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

  -- 4. Usuario sin perfil: no puede nada
  perform set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
  if tiene_perfil() or (mi_perfil()).id is not null then raise exception 'mi_perfil devolvió algo para un usuario sin perfil'; end if;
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

  -- datos_campeonato devuelve los binomios de prueba con la forma de la app
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  r := datos_campeonato('nacionales-2027');
  if jsonb_array_length(r->'binomios') < 2 or (r->'salidas'->0->>'horaPrevista') !~ '^\d\d:\d\d$' then raise exception 'datos_campeonato no tiene la forma esperada'; end if;

  raise notice 'PRUEBAS OK';
end $$;

rollback;
