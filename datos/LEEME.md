# Plantillas de Excel

- `plantilla_participantes.xlsx` (hoja «Participantes»): País, Disciplina, Categoría o grado, Guía, Perro, Variedad, Dorsal.
- `plantilla_sorteo.xlsx` (hoja «Sorteo»): Disciplina, Categoría o grado, Fase o manga, Día, Campo, Orden de salida, Hora prevista, Dorsal.

La app las lee en **Más → Administración → Importar**. Acepta cabeceras con mayúsculas, tildes o espacios distintos, fechas y horas en formato de Excel, y el país por su nombre (en español, inglés, francés o alemán), por alias habituales («Holanda», «Germany») o por código de 2 o 3 letras (`datos/paises-alias.json`). La fila 2 de ejemplo de cada plantilla se ignora.

**Ojo con la columna Campo del sorteo**: tiene que ser uno de los campos del plano tal como salen en la app (Estadio, Campo de fútbol, Campo de obediencia, Pista de Agility, Sala de exposición). La hoja «Instrucciones» de la plantilla todavía dice «Campo 1, Campo 2, Pabellón»: hay que actualizarla cuando Santi confirme el reparto de febrero.

Una salida es «la fase X del dorsal N en su disciplina»: si en un Excel nuevo cambia de día, hora, campo u orden, la app lo enseña como cambio. Lo que esté en la app y no venga en el Excel se enseña como «ausente» y no se borra.

## Columna «Correo» (opcional, desde el 02-12-2026)
La plantilla de participantes admite una columna **Correo** con el correo del guía. Con él, el participante entra en la app («Más → Mi perfil») con un enlace o un código que recibe por correo, sin contraseña, y puede subir su foto. Si la columna no viene, no se borran los correos ya guardados. El correo nunca se publica.
