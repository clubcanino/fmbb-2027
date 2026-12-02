# Formularios de calificación · propuesta para que Santi la corrija

Fecha: 02-12-2026. Esto es lo que la app pediría al operador de pista al terminar cada binomio y cómo ordenaría la clasificación. **Es una propuesta sacada de los reglamentos; la fija Santi como juez antes de la entrega 4.** Lo que se confirme pasa a `config/disciplinas.json` y el código no cambia.

Para cada disciplina hace falta decidir: (1) qué casillas rellena el operador, (2) cómo se calcula el total, (3) cómo se ordena, (4) desempates, (5) qué pasa con los no presentados, retirados y descalificados (propuesta: salen al final, sin puesto, con su etiqueta).

## IGP (Nacionales y Mundial)

| Casilla | Valores | Nota |
|---|---|---|
| Fase A (rastro) | 0-100 | |
| Fase B (obediencia) | 0-100 | |
| Fase C (protección) | 0-100 | |
| TSB (fase C) | pronunciado / suficiente / insuficiente | solo informativo |
| Calificación | V (96-100) · SG (90-95) · G (80-89) · S (70-79) · M (<70) | se calcula sola por fase y total; el operador puede corregirla |

- Total: A + B + C (máx. 300). Si una fase queda por debajo de 70, el binomio no aprueba (sigue en la tabla, marcado).
- Orden: total descendente. **Desempate (propuesta FCI): mayor puntuación en C; si sigue igual, en B; si sigue igual, empatados.** ¿Es así en el CEPPB y en la FMBB? ¿Hay repesca o desempate en pista?
- Las fases se introducen por separado (cada una tiene su día y su sorteo); el total se publica cuando están las tres.

## Mondioring

| Casilla | Valores |
|---|---|
| Grado | 1 (máx. 200) · 2 (máx. 300) · 3 (máx. 400) |
| Puntos totales | 0 - máx. del grado |
| Mención | Excelente / Muy bueno / Bueno / Suficiente / Insuficiente (según porcentaje) |

- Orden: total descendente **dentro de cada grado**; la clasificación se publica por grado.
- ¿Se quieren los puntos por ejercicio (obediencia, saltos, mordidas) o solo el total? Propuesta: solo el total, con un campo libre «observaciones».
- Desempate: ¿quién tiene más puntos en protección? ¿Empatados?

## Agility

| Casilla | Valores |
|---|---|
| Categoría de altura | S · M · I · L (y XS si la FCI la aplica) |
| Manga | Agility · Jumping (o manga 1 / manga 2) |
| Faltas | número (5 puntos cada una) |
| Rehúses | número (5 puntos cada uno; al 3.º, eliminado) |
| Tiempo | segundos con centésimas |
| TRS (tiempo estándar) | lo fija el juez por manga y categoría |
| Eliminado | sí/no |

- Penalización de la manga: 5 × faltas + 5 × rehúses + (tiempo − TRS si es positivo).
- Orden por manga: penalización ascendente; a igualdad, menor tiempo.
- Clasificación combinada (dos mangas): suma de penalizaciones; a igualdad, suma de tiempos. Un eliminado en una manga queda detrás de todos los que terminaron las dos.
- ¿En los Nacionales de febrero hay una manga o dos? ¿Se clasifica por categoría de altura (sí, propuesta) y también una general?

## Belleza (exposición de estructura)

| Casilla | Valores |
|---|---|
| Variedad | Groenendael · Tervueren · Malinois · Laekenois |
| Sexo | macho · hembra |
| Clase | cachorros · jóvenes · intermedia · abierta · trabajo · campeones · veteranos (confirmar cuáles) |
| Calificación | Excelente · Muy bueno · Bueno · Suficiente · Descalificado · No puede juzgarse |
| Puesto en la clase | 1.º a 4.º (los demás sin puesto) |
| Títulos | CAC · RCAC · CACIB · RCACIB · Mejor de variedad · BOS · BOB · Mejor de raza (confirmar cuáles se otorgan) |

- Orden: por variedad, sexo y clase, puesto ascendente; los de calificación Excelente antes que Muy bueno, etc.
- ¿Se publica la clasificación en vivo o solo al cerrar cada clase (propuesta: al cerrar la clase, porque el juez coloca a los cuatro primeros a la vez)?

## Obediencia (Mundial, fase 3)

Puntos totales (máx. 320 en clase 3 FCI), calificación (Excelente ≥ 256, Muy bueno ≥ 224, Bueno ≥ 192) y, si se quiere, puntos por ejercicio. Orden: total descendente; desempate propuesto: el reglamento FCI prevé repetir un ejercicio sorteado.

## Canicross (Mundial, fase 3)

Tiempo (mm:ss,cc) por categoría (edad y sexo del guía; confirmar las de la FMBB) y penalizaciones en minutos. Orden: tiempo ascendente. Las salidas suelen ser por tandas: el «orden de salida» sería la tanda y la hora de salida de cada una.

## Preguntas abiertas para Santi (una respuesta por línea vale)

1. IGP: desempate C → B, ¿correcto? ¿Se publica la fase A el día que se hace?
2. Mondioring: ¿solo total o también por bloques? ¿Desempate?
3. Agility: ¿una o dos mangas en febrero? ¿Categorías S/M/I/L?
4. Belleza: lista de clases y títulos que se dan en los Nacionales; ¿en vivo o al cerrar la clase?
5. En todas: ¿quiere que el operador introduzca la nota o lo hará secretaría desde el acta?
