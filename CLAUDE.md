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
