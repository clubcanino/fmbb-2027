# Crear el proyecto de Supabase (lo hace Santi, 5 minutos)

La app guardará participantes, sorteos, acciones de pista y resultados en Supabase, en la **organización CEPPB** (la misma donde está `ceppb-libro-de-cria`). Hace falta la sesión de Santi, por eso lo hace él.

1. Entrar en https://supabase.com/dashboard con la cuenta del CEPPB.
2. Arriba a la izquierda, elegir la organización **CEPPB** y pulsar **New project**.
3. Rellenar:
   - **Name**: `fmbb-2027`
   - **Database password**: generar una con el botón y **guardarla en el gestor de contraseñas** (no hace falta pasársela a Claude; solo se usa si algún día hay que conectar con otra herramienta).
   - **Region**: `West EU (Ireland)` o `Central EU (Frankfurt)`, la que salga más cerca.
   - Plan: **Free** de momento. En febrero y en abril-mayo se sube a Pro (25 $/mes) para que no se pause y aguante el público.
4. **Create new project** y esperar un minuto.
5. Cuando esté, ir a **Project Settings → API** y copiar dos cosas en el chat de Claude:
   - **Project URL** (algo como `https://xxxxxxxx.supabase.co`)
   - **anon public key** (la larga que empieza por `eyJ…`). Es pública por diseño: va en la app. **La `service_role` no se copia nunca.**

Con eso Claude prepara el SQL (tablas, permisos y funciones) y te dirá dónde pegarlo (**SQL Editor → New query → Run**), paso a paso, como en Mi CEPPB.

Aviso del plan gratuito: si el proyecto pasa 7 días sin uso se pausa solo; se reanuda desde el panel con un clic. Antes de los Nacionales se pasa a Pro y no vuelve a pasar.
