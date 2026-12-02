# SDD ledger — plan: /Users/santi/fmbb-2027/docs/superpowers/plans/2026-12-02-entrega-1-esqueleto.md
Ruling: se trabaja directamente en main, sin worktree — repositorio recién creado, sin remoto ni colaboradores; Santi no es programador y no quiere ramas — coste si falla: ninguno (nada publicado).
Pre-flight: T2 produce t()/cargarIdioma ← T5/T6 consumen: coinciden. T3 produce Datos/validarDatos ← T4/T5/T6 consumen el mismo formato: coinciden. T4 produce estadoCampo/ordenDelDia ← T5 consume: coinciden. T5 produce router/ui ← T6 consume: coinciden. Sin conflictos.
Task 1: complete (commits fdaa2f6..14eb7ef, tests: npm test → ℹ duration_ms 185.269865)
Task 2: complete (commits 14eb7ef..213601b, tests: npm test → ℹ duration_ms 150.314141)
Task 3: complete (commits 213601b..4161341, tests: npm test → ℹ duration_ms 149.276928)
Task 4: complete (commits 4161341..0376855, tests: npm test → ℹ duration_ms 289.588553)
Task 5: Ruling: los datos de ejemplo llevan demoAhora (2027-02-20 09:50) y app.js lo usa como «ahora» — sin él la demo de febrero no mostraría actividad en diciembre — coste si falla: ninguno, los datos reales no lo traen.
Task 5: Ruling: el plano público es el recorte izquierdo (60 %) del ilustrado, hecho con herramientas/recortar.swift (sips ignora el desplazamiento del recorte) — en el móvil la zona deportiva se veía minúscula — coste si falla: perder la Feria del Perro del plano, que es de la fase 3.
Task 5: complete (commits 0376855..5ca1bde, tests: npm test → ℹ duration_ms 280.179842)
Task 6: complete (commits 5ca1bde..f5c7020, tests: npm test → ℹ duration_ms 384.328617)
Task 7: Ruling: clasificar() suma las calificaciones de todas las fases de un binomio (IGP B+C en el ejemplo) en una fila — con una fila por fase el mismo binomio salía dos veces; los criterios reales por disciplina llegan en la entrega 4 — coste si falla: ninguno en producción (sin datos reales aún). Ruling: montar() en ui.js sustituye a raiz.append para que un null no se pinte como texto (visto en Resultados).
Task 7: complete (commits f5c7020..10266bc, tests: npm test → ℹ duration_ms 439.015669)
Task 8: complete (commits 10266bc..c04e998, tests: npm test → ℹ duration_ms 422.910328)
Final review: revisor independiente (subagente, modelo Opus) sobre fdaa2f6..c04e998. Sin Critical; 8 Important; 13 Minor.
Final: fixed I-1 prueba dependiente de la zona horaria — estado.test «horaRealEstimada» con toISOString + prueba de 00:30 → RED→GREEN, suite 38/38 (también con TZ=UTC y America/New_York)
Final: fixed I-2 SW guardaba archivos viejos y VERSION a mano — precache con cache:"reload" + huella de contenido (herramientas/huella.mjs, npm run huella) y prueba sw.test «huella actual» RED→GREEN
Final: fixed I-3 SW guardaba respuestas de error — comprobación .ok en las dos ramas; prueba sw.test RED→GREEN
Final: fixed I-4 pantallas fallan con datos vacíos — normalizarDatos() en cargarDatos + try/catch en el router con comun.error; prueba datos.test RED→GREEN
Final: fixed I-5 hash mal codificado tumbaba el arranque — decodeURIComponent protegido; prueba router.test RED→GREEN
Final: fixed I-6 contraste naranja — --naranja #A8540F (5,3:1 con blanco); prueba base.test RED→GREEN
Final: fixed I-7 chips de 36 px — min-height 44px; prueba base.test RED→GREEN
Final: fixed I-8 peso en la primera visita — logo 200 px, franja 1000 px, planos de 800 px con srcset; prueba base.test RED→GREEN
Final: fixed M-12 (regradado Important: Santi lo vería en la demo) Agility ordenaba de mayor a menor — MENOR_GANA para Agility y Canicross; prueba clasificacion.test RED→GREEN
Final: fixed M-6 (regradado Important: lo exige ENCARGO §3) sin «Ver en directo» en el detalle del campo — añadido
Final: Ruling: demoAhora solo se respeta si la URL de datos es datos/ejemplo/ (recomendación del revisor) — con datos reales nunca congela el reloj — coste si falla: ninguno
Final: minor (deferred): M-1 «Sin actividad hoy» sale en verde (clase verde+gris)
Final: minor (deferred): M-2 día por defecto de Horarios usa el día UTC, no diaEnEspana
Final: minor (deferred): M-3 al cambiar idioma el h1 vuelve al texto de comun.campeonato y el aviso de red no se retraduce
Final: minor (deferred): M-4 pin lateral activo se deforma (border-top-color amarillo)
Final: minor (deferred): M-5 el punto del plano no muestra guía/perro/bandera del binomio en pista (solo disciplina y dorsal)
Final: minor (deferred): M-7 orden de horaEntrada por cadena; con «Z» o +00:00 saldría mal → comparar Date.parse en la entrega 3
Final: minor (deferred): M-8 validarDatos no señala salida sin día, orden repetido ni calificación duplicada
Final: minor (deferred): M-9 (resuelto de paso en I-4: textContent y comun.error)
Final: minor (deferred): M-10 ficha muestra el día en bruto; país inexistente sin mensaje de vacío
Final: minor (deferred): M-11 accesibilidad: aria-live en main, sin aria-current, aria-label sin traducir
Final: minor (deferred): M-13 videoUrl/enlaces sin filtrar a https: (cuando se editen desde administración)
