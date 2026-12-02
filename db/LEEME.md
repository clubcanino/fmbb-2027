# Base de datos (Supabase, proyecto fmbb-2027 de la organización CEPPB)

- `01_esquema.sql` tablas · `02_seguridad.sql` RLS y funciones de perfil · `03_funciones.sql` importar, aplicar_accion, cuentas, datos_campeonato · `04_datos_iniciales.sql` campeonatos, campos, disciplinas, puntos, enlaces y actividades (se genera con `npm run sql` a partir de `datos/ejemplo/`).
- **Aplicar**: `npm run sql` → pegar `db/_todo.sql` en el panel (SQL Editor → New query → Run). Es idempotente.
- **Probar**: pegar `db/pruebas.sql` entero; debe acabar con el aviso `PRUEBAS OK` y no deja rastro (rollback).
- Sin Postgres local: las pruebas de SQL se ejecutan en el panel, con la sesión de Santi en Chrome.
- Reglas: nada se escribe con la clave pública; todo pasa por funciones que comprueban el perfil. Los jefes de equipo solo proponen correcciones de su país. Nada se borra: retirar es un estado.
