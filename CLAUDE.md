# App del Mundial FMBB 2027

Web app instalable (PWA) para los Campeonatos Nacionales CEPPB (19–21 feb 2027, piloto) y el FMBB World Championship Spain 2027 (26 abr – 2 may 2027), ambos en Bahía Sur, San Fernando (Cádiz).

## Qué leer primero

1. `ENCARGO.md`: la especificación completa. Es la fuente de verdad del alcance.
2. `marca/MARCA.md`: colores, tipografía y logotipos.
3. `datos/`: las dos plantillas de Excel que la app debe importar.
4. `plano/LEEME.md`: qué muestran las imágenes del recinto.

## Con quién trabajas

El dueño del proyecto es Santi, presidente del CEPPB y organizador del Mundial. No es programador.

- Háblale siempre en español, directo y sin jerga técnica.
- Cuando haya que elegir tecnología, elige tú y explícale en una frase qué implica (coste, mantenimiento); no le pidas que decida entre librerías.
- Pregúntale lo que sea de reglamento, organización o contenido (ver «Pendiente de decidir» en `ENCARGO.md`). No inventes datos de participantes, horarios, direcciones ni reglas de puntuación.
- Los datos de ejemplo para desarrollar deben ser claramente ficticios y poder borrarse de una vez.

## Cómo trabajar

- Empieza proponiendo un plan corto para la fase 1 (piloto de febrero) y espera su visto bueno antes de programar.
- Construye por incrementos que se puedan abrir y probar en el móvil; enséñale cada uno.
- Fase 1 primero. No adelantes trabajo de la fase 3 salvo que no cueste nada.
- Todo el texto visible va en archivos de traducción (es, en, fr, de) desde el principio.
- Los logotipos se leen de una única carpeta para poder sustituirlos por los oficiales.
- Los formularios de calificación por disciplina se definen por configuración.
- Antes de dar algo por terminado, pruébalo: sin conexión, con dos operadores a la vez y en pantalla de móvil.

## Cómo arrancar (desde la entrega 1)

- `npm test` pasa las pruebas (`node --test`, sin dependencias). `npm run servir` sirve la app en http://localhost:8780/.
- Pila: HTML + CSS + JS (módulos) sin compilar; GitHub Pages desde `main` en la cuenta `clubcanino`; Supabase en la organización CEPPB (a partir de la entrega 2). Solo recursos del CEPPB, nunca de AmigoMío.
- Diseño: `docs/superpowers/specs/2026-12-02-fmbb-2027-fase1-design.md`. Planes por entrega en `docs/superpowers/plans/`.
- Fuentes Oswald e Inter en `assets/fuentes/` (woff2 de Fontsource, variables). Iconos de la app en `assets/iconos/` generados del logotipo del campeonato. Plano público: `assets/plano.jpg` (1600 px) a partir de `plano/plano_bahia_sur_ilustrado.jpg`.

## Estado a 2 de diciembre de 2026 · Entregas 1, 2a, 2b, 3 (panel de pista) y 5a (seguimiento y Mi agenda) publicadas

- Hecho: app instalable con la marca, cuatro idiomas, las cinco secciones (Ahora con plano y campos, Horarios, Equipos con ficha, Resultados provisionales, Más con plano de servicios, enlaces, avisos e idioma), funciona sin conexión. Todo con datos ficticios de `datos/ejemplo/nacionales-2027.json` (48 binomios, 144 salidas), que traen `demoAhora` para que «Ahora» muestre el sábado 20-02-2027 a las 09:50.
- Web pública: https://clubcanino.github.io/fmbb-2027/ (GitHub Pages desde `main`, repositorio `clubcanino/fmbb-2027`). Cada `git push` la actualiza en ~2 min: **antes de subir, `npm run huella` y `npm test`**.
- Entrega 2b: Supabase en marcha (ver `db/LEEME.md`): la app lee del RPC `datos_campeonato`; entrada por enlace mágico o código de seis cifras (correos por Resend, `noreply@ceppb.info`); «Publicar» carga participantes y sorteo; cuentas (`#/admin/cuentas`): Santi es admin; un jefe de equipo por país; operadores por disciplina y campeonato. Datos de prueba publicados el 02-12-2026 (49 binomios «Guía Ejemplo»).
- Entrega 3: panel de pista (`#/pista/<disciplina>/<día>`, `js/pantallas/pista.js`): entra/termina/saltar/reincorporar/no presentado/retirado/descalificado/retraso ±5/pausa/deshacer; acciones optimistas con cola IndexedDB (`js/cola.js`) y reenvío al volver la red; el público y el panel se refrescan cada 10 s si algo cambió (`js/refresco.js`). Pendiente: Realtime (no hace falta de momento), calificar desde el panel (entrega 4).
- Entrega 5a: seguir binomios, países y disciplinas (`js/seguimiento.js`, localStorage `fmbb.seguidos`), «Mi agenda» (`#/agenda`) con cuenta atrás sobre la hora real de la pista y tarjeta en «Ahora». Pendiente 5b: avisos push (Edge Function + VAPID + tabla de suscripciones) y traducción automática de avisos.
- 02-12 (noche), pedidos de Santi hechos: detalle de cada campo con «en pista ahora» + clasificación/horario/directo/maps; `#/oficina` (village: dos WhatsApp, números en `campeonato.oficina`, **pendientes de que Santi los dé**); `#/premiaciones` (belleza o ceremonias + resultados de todas las disciplinas, Obediencia y Canicross incluidas); Feria del Perro con expositores (`datos/feria.json`, logos en `marca/feria/`); avisos de difusión (`#/admin/avisos`, `publicar_aviso`, banner en Ahora); plano entero con zoom (`js/zoom.js`). En marcha: hostelería de Bahía Sur con reservas y pedidos.
- Entrega 4 (calificaciones por configuración) espera las respuestas de Santi a `docs/calificaciones-propuesta.md`.
- Entrega 2a: importación de Excel en «Más → Administración» (`js/importar/leer.js`, `revisar.js`, `js/pantallas/admin.js`; SheetJS en `vendor/`, cargado solo ahí). Lee las dos plantillas, enseña crear/cambiar/igual/errores/avisos/ausentes y permite bajar un JSON de prueba. «Publicar» espera a Supabase (entrega 2b). Ver `datos/LEEME.md`.
- Supabase: proyecto **fmbb-2027** en la organización CEPPB, ref `whrktpeutrporzbuwbfo` (eu-west-1, plan Free), creado el 02-12-2026. URL y clave publishable en `js/config.js`. El SQL se aplica desde el panel (SQL Editor) con la sesión de Santi en Chrome. Pendiente de Santi: corregir `docs/calificaciones-propuesta.md`, un listado real de participantes y sorteo, reparto de campos de febrero.
- Capturas: `docs/capturas/entrega-1/` y `docs/capturas/entrega-2a/`.
- Para verla: `npm run servir` y abrir http://localhost:8780/ (en el móvil, misma Wi-Fi: `http://<ip-del-mac>:8780/`).
- **Antes de publicar o de probar un cambio en el navegador: `npm run huella`.** Escribe en `sw.js` la `VERSION` con la huella de los archivos precacheados; sin eso la prueba `sw.test.mjs` falla y los móviles seguirían con la copia vieja. La app se recarga sola cuando entra una versión nueva.
- Planos: `assets/plano.jpg` y `plano-movil.jpg` (completo, para «Más») y `plano-deportivo*.jpg` (60 % izquierdo, para «Ahora»). Las coordenadas de campos y puntos son porcentajes sobre cada imagen (las de «Ahora» = las del plano completo ÷ 0,6). La leyenda de zonas de Santi está en `plano/LEEME.md`. Belleza en la sala de exposición (lila 2) es provisional; Agility va en la pista lila 1 (Santi, 02-12-2026).
- Pendientes menores de la revisión del 02-12-2026 (no bloquean): ver el libro de registro en git (`docs/superpowers/plans/`, commit «Correcciones de la revisión»).
- Falta (entregas 2-6): Supabase (esquema, RLS, importación de Excel), panel de operador, calificaciones por configuración, seguimiento y «Mi agenda», avisos push, ensayo. Pendiente de Santi: crear el repositorio `clubcanino/fmbb-2027` en GitHub (el sistema de permisos no dejó crearlo desde la sesión) y el proyecto de Supabase en la organización CEPPB.
- Herramienta auxiliar: `herramientas/recortar.swift` (recorte de imágenes; `sips` ignora el desplazamiento). Se compila con `swiftc -O -o herramientas/recortar herramientas/recortar.swift`; el binario no entra en git.

## Textos en varios idiomas dentro de los datos (02-12-2026)
Los archivos de `datos/` (viajes, restauracion, alojamiento, salud, lugares) llevan los campos de texto libre (nombre, nota, tipo, zona, horario, dirección) como `{"es":…,"en":…,"fr":…,"de":…}` o como cadena simple; las pantallas los pasan por `texto()` de `js/texto.js`, que elige el idioma activo y cae al español. Cualquier dato nuevo con texto visible va así. Las traducciones de la interfaz (`idiomas/*.json`) se revisaron a fondo el 02-12-2026 (fr tutea; «avisos» = annonces/Mitteilungen; «belleza» = Zuchtschau).

## Participantes, fotos y equipos (02-12-2026, noche)
Diseño en `docs/superpowers/specs/2026-12-02-participantes-design.md`. Resumen: columna «Correo» opcional en la plantilla de participantes; el guía entra en `#/mi` con ese correo (enlace o código) y su cuenta queda activa sola; `#/participante/<id>` es la ficha pública (horarios, resultados, puntos de encuentro, ubicaciones); fotos en Storage (`fotos/binomios/<id>.jpg`, reducidas a 640 px en el móvil) que pueden poner el participante, su jefe de equipo o el admin (`poner_foto`); clasificación por equipos (`clasificarEquipos`, `disciplina.equipo_cuentan`, 3 por defecto) en Resultados y Premiaciones; campos fuera del recinto (`campo.fuera`, `antelacion_min`, `direccion`) para el rastro de IGP, con hora de presentación en la ficha. Pendiente de Santi: regla de equipos por disciplina y ubicación de los campos de rastro.
