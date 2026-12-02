# SDD ledger — plan: /Users/santi/fmbb-2027/docs/superpowers/plans/2026-12-02-entrega-2a-importacion-excel.md
Ruling: en main sin worktree, como en la entrega 1. Pre-flight: T1 produce leerParticipantes/leerSorteo ← T2/T3 consumen; T2 produce revisar ← T3 consume. Sin conflictos.
Task 1: complete (commits dc88d22..3ef6f3b, tests: npm test → ℹ duration_ms 1212.414718)
Task 2: complete (commits 3ef6f3b..f5a8c86, tests: npm test → ℹ duration_ms 1354.334616)
Task 3: complete (commits f5a8c86..6b9f871, tests: npm test → ℹ duration_ms 1128.21039)
Final review: revisor independiente (Opus) sobre dc88d22..6b9f871: 0 Critical, 7 Important, 8 Minor.
Final: Ruling: clave de salida = disciplina + dorsal + fase (sin día): mover de día es «cambiar», no duplicar; los datos de ejemplo se regeneran con una fase por día — coste si falla: una disciplina con la misma fase en dos días (no existe en los reglamentos previstos)
Final: Ruling: lo que está en la app y no viene en el Excel se lista como «ausentes» y nunca se borra (regla 3 de la oficina); retirar un binomio será una acción explícita de administración
Final: fixed I-1 número de fila con filas vacías en medio — __rowNum__; prueba importar-leer «numeración real» RED→GREEN
Final: fixed I-2 fila de ejemplo del sorteo entraba como «crear» — esFilaEjemploSorteo; prueba RED→GREEN
Final: fixed I-3 fechas y horas imposibles — diaValido, rango 2000-2100, fecha+hora en una celda, día fuera del campeonato en revisar; pruebas RED→GREEN
Final: fixed I-4 categoría del sorteo contada como cambio que nunca se aplicaba — ahora aviso, no cambio; prueba RED→GREEN
Final: fixed I-5 (ruling) clave sin día + lista de ausentes; pruebas «mover de día» y «ausentes» RED→GREEN
Final: fixed I-6 revisión vieja tras un archivo que falla — recalcular y repintar también en el error; comprobado en Chrome
Final: fixed I-7 países — 54 países en los cuatro idiomas + datos/paises-alias.json (nombres en en/fr/de, alias, códigos de 3 letras); pruebas RED→GREEN
Final: fixed Minor 1 y 6 de paso (mensaje de hoja vacía, nadaQueHacer, aviso «las filas con error se dejan fuera»); Minor 3 (ids únicos) con prueba; Minor 4 (nombre del campo en la revisión)
Final: minor (deferred): Minor 2 filas a medias ahora se avisan (hecho) 
Final: minor (deferred): Minor 5 mensajes de error de leer/revisar en español fijo, sin i18n
Final: minor (deferred): Minor 7 la hoja «Instrucciones» de plantilla_sorteo.xlsx dice «Campo 1, Campo 2, Pabellón»; hay que actualizarla con los nombres del plano cuando Santi confirme el reparto (anotado en datos/LEEME.md)
Final: suite 57/57 tras el fix pass
