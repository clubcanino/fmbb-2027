# Entrega 2b · Supabase: datos reales, cuentas y publicación — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la app lea los datos del campeonato desde Supabase, que el botón «Publicar» de la importación cargue participantes y sorteo en la base de datos, y que existan las cuentas de la organización con sus límites: Santi administrador; colaboradores y comisarios aceptados por él con disciplinas asignadas; un jefe de equipo por país que solo toca los binomios de su país.

**Architecture:** Postgres en Supabase (proyecto `fmbb-2027`, org CEPPB). Las reglas viven en la base de datos: RLS en todas las tablas; el público lee con la clave publishable; la organización escribe solo a través de funciones `security definer` (`importar`, `aplicar_accion`, `admin_*`) que comprueban el perfil. Un RPC `datos_campeonato(id)` devuelve el mismo JSON que `datos/ejemplo/`, así las pantallas no cambian. Entrada con enlace mágico por correo (supabase-js UMD en `vendor/`, cargado solo en administración). Sin Postgres local: el SQL se aplica y se prueba desde el SQL Editor del panel (sesión de Santi en Chrome) con un script de pruebas en SQL (`db/pruebas.sql`) que debe terminar sin `RAISE EXCEPTION`.

**Tech Stack:** Postgres 15 (Supabase), RLS, plpgsql; supabase-js 2 UMD; JS sin compilar; `node --test` para el lado navegador.

**Spec:** `docs/superpowers/specs/2026-12-02-fmbb-2027-fase1-design.md` (Modelo de datos, Acciones, Cuentas, Importación); `ENCARGO.md` §2, §4, §5.

## Global Constraints
- Sin secretos en el repositorio: solo URL y clave publishable (`js/config.js`). La clave secreta no se usa nunca.
- Las reglas de permisos se hacen cumplir en Postgres (RLS + funciones), nunca solo en la interfaz.
- Nada se borra: retirar un binomio es `estado = 'retirado'`; las acciones se registran en `accion` con autor, hora y valor anterior.
- El JSON de `datos_campeonato` tiene exactamente la forma de `datos/ejemplo/nacionales-2027.json` (sin `demoAhora`).
- Un jefe de equipo: `perfil.rol = 'jefe_equipo'` y `perfil.pais` obligatorio; solo el administrador crea o cambia perfiles.
- Correo del administrador inicial: pres.ceppb@gmail.com (se ata al perfil cuando entre por primera vez con el enlace mágico).

## Review Focus
1. Un jefe de equipo intenta editar un binomio de otro país por REST directo (no por la interfaz): RLS lo rechaza (prueba SQL con `set role` y `request.jwt.claims`).
2. La misma `accion` enviada dos veces (misma `id`) no se aplica dos veces (prueba SQL).
3. `importar` con un dorsal repetido en el JSON deja la base de datos como estaba (transacción) y devuelve el error (prueba SQL).
4. Un usuario sin perfil (recién entrado por enlace mágico, no aceptado) no puede escribir nada y la pantalla de administración le dice «pendiente de aceptación» (prueba SQL + comprobación manual).
5. La app sin red sigue abriendo con la última copia de `datos_campeonato` (caché del SW: la ruta del RPC entra en «red primero»).

---

### Task 1: Esquema, RLS y funciones (SQL)
**Files:** Create `db/01_esquema.sql`, `db/02_seguridad.sql`, `db/03_funciones.sql`, `db/04_datos_iniciales.sql`, `db/pruebas.sql`, `db/LEEME.md`; `herramientas/juntar-sql.mjs` (`npm run sql` concatena en orden para pegar en el editor).
**Interfaces (tablas):** `campeonato(id text pk, nombre, sede, desde date, hasta date, geo jsonb)`, `disciplina(id text, campeonato_id, nombre, tipo, campo_id, categorias jsonb, orden int)`, `campo(id text, campeonato_id, nombre, x, y, etiqueta, video_url, lat, lng)`, `binomio(id uuid pk, campeonato_id, disciplina_id, dorsal int, pais text, guia, perro, variedad, categoria, foto_url, estado text default 'activo', unique(campeonato_id, disciplina_id, dorsal))`, `salida(id uuid pk, campeonato_id, disciplina_id, binomio_id, fase, dia date, campo_id, orden int, hora_prevista time, estado text default 'pendiente', hora_entrada timestamptz, hora_salida timestamptz, unique(binomio_id, fase))`, `calificacion(salida_id pk, total numeric, detalle jsonb, actualizado_en)`, `actividad`, `punto_plano`, `enlace`, `aviso`, `incidencia`, `perfil(user_id uuid pk → auth.users, correo, nombre, rol text check in ('admin','operador','comunicacion','jefe_equipo'), pais text, disciplinas text[], aceptado bool default false)`, `accion(id uuid pk, campeonato_id, disciplina_id, salida_id, tipo text, datos jsonb, antes jsonb, autor uuid, creada_en, hora_movil timestamptz)`.
**Interfaces (funciones, todas `security definer`, `set search_path = public`):** `mi_perfil() → perfil`; `es_admin() → bool`; `datos_campeonato(p_id text) → jsonb`; `importar(p_campeonato text, p_json jsonb) → jsonb` (`{creados, cambiados, iguales}`; solo admin; transacción; no toca fotos, calificaciones ni estados); `aplicar_accion(p jsonb) → jsonb` (operador de esa disciplina o admin; `insert … on conflict (id) do nothing` y si ya existía devuelve `{repetida: true}`; tipos: `entra`, `termina`, `salta`, `reincorpora`, `no_presentado`, `retirado`, `descalificado`, `retraso`, `pausa`, `calificar`, `deshacer`); `admin_perfil(p_correo, p_rol, p_pais, p_disciplinas, p_aceptado) → perfil` (solo admin; crea o actualiza; para `jefe_equipo` exige país); `jefe_corrige_binomio(p_binomio uuid, p_cambios jsonb)` (solo jefe de equipo del país del binomio; campos permitidos: guia, perro, variedad, foto_url; queda en `binomio_correccion` pendiente de aprobación del admin).
**RLS:** lectura pública (`anon`, `authenticated`) de campeonato, disciplina, campo, binomio (sin correos), salida, calificacion, actividad, punto_plano, enlace, aviso; `perfil`: cada uno lee el suyo, admin lee todos; `accion`: lee la organización; escrituras directas: ninguna (todo por funciones), salvo `binomio_correccion` insert por jefe de equipo de ese país.
**Datos iniciales:** campeonato `nacionales-2027` y `mundial-2027`, disciplinas y campos del ejemplo (sin binomios ni salidas), puntos del plano, enlaces, geo; `perfil` del administrador se crea con `admin_perfil` la primera vez desde el SQL Editor (`insert` directo con el `user_id` de pres.ceppb@gmail.com tras su primera entrada; hasta entonces, un `trigger` en `auth.users` que, si el correo es el del administrador inicial, crea el perfil admin aceptado).
- [ ] Escribir `db/pruebas.sql`: bloque `do $$ … $$` que crea dos usuarios de prueba en `auth.users` (uuid fijos), simula `request.jwt.claims` con `set local`, y comprueba los puntos 1-4 de Review Focus; termina con `raise notice 'PRUEBAS OK'`; al final hace `rollback` (se ejecuta dentro de `begin; … rollback;`).
- [ ] Escribir los cuatro SQL. `npm run sql` → `db/_todo.sql` (ignorado en git).
- [ ] Pegar `_todo.sql` en el SQL Editor del panel (Chrome, sesión de Santi) → sin errores. Pegar `pruebas.sql` → `PRUEBAS OK`.
- [ ] Commit `Supabase: esquema, seguridad y funciones`.

### Task 2: La app lee de Supabase
**Files:** Create `js/supabase.js` (`cliente()` carga `vendor/supabase.umd.js` con `import()` y crea el cliente con `js/config.js`; `cargarDatosRemotos(campeonatoId)` llama al RPC `datos_campeonato` por `fetch` a `${SUPABASE_URL}/rest/v1/rpc/datos_campeonato` con la cabecera `apikey` (sin cargar la librería para el público)); Modify `js/app.js` (si hay `SUPABASE_URL`, `DATOS_URL` pasa a ser el RPC; si falla y no hay caché, cae a `datos/ejemplo/` con un aviso «datos de ejemplo»), `sw.js` (la URL del RPC entra en «red primero»; `js/config.js` y `js/supabase.js` al precache), `pruebas/app-datos.test.mjs`.
- [ ] Prueba: `urlDatos(config)` devuelve el RPC cuando hay URL de Supabase y `datos/ejemplo/…` si no; `esEjemplo(url)`.
- [ ] Implementar; comprobar en Chrome que «Ahora» muestra las disciplinas y campos de la base de datos (sin binomios aún: «Sin actividad hoy»).
- [ ] Commit `La app lee el campeonato desde Supabase`.

### Task 3: Entrada de la organización y botón «Publicar»
**Files:** Modify `js/pantallas/admin.js` (pantalla de entrada: correo → enlace mágico; estado de sesión; «pendiente de aceptación» si no hay perfil aceptado; «Publicar» llama a `importar` con el plan convertido a JSON; tras publicar, recarga datos), `idiomas/*.json` (`admin.entrar`, `admin.correo`, `admin.enlaceEnviado`, `admin.pendiente`, `admin.salir`, `admin.publicado`), `js/importar/revisar.js` (`planAJson(plan)` → `{binomios: [...], salidas: [...]}`), `pruebas/importar-revisar.test.mjs`.
- [ ] Prueba: `planAJson` solo incluye crear y cambiar, con la forma que espera `importar`.
- [ ] Implementar; probar en Chrome: entrar con pres.ceppb@gmail.com (Santi pulsa el enlace del correo), publicar las plantillas de demo, ver los binomios en «Equipos».
- [ ] Commit `Administración: entrada por correo y publicación de la importación`.

### Task 4: Cuentas desde administración
**Files:** Create `js/pantallas/admin-cuentas.js` (`#/admin/cuentas`: lista de perfiles, alta por correo con rol, país y disciplinas, aceptar/rechazar; solo admin), Modify `js/pantallas/admin.js` (menú de administración: Importar, Cuentas), `idiomas/*.json`.
- [ ] Implementar; probar creando un jefe de equipo de prueba (correo ficticio de Santi) y comprobando que no puede importar ni ver cuentas.
- [ ] Commit `Administración: cuentas de colaboradores, comisarios y jefes de equipo`.
