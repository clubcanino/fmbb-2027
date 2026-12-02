# App del Mundial FMBB 2027 · Encargo

Web app instalable que acompaña al público y a los participantes durante los Campeonatos Nacionales CEPPB y el FMBB World Championship Spain 2027: qué está pasando ahora en cada campo, horarios, equipos, resultados en vivo y servicios del recinto, con un panel de organización para varios usuarios.

## 1. Objetivo y contexto

La referencia de experiencia es la app de un parque temático: abres, ves qué pasa ahora y dónde, y encuentras todo lo demás en dos toques.

| Dato | Valor |
| --- | --- |
| Organizador | Club Español del Perro Pastor Belga (CEPPB), por designación de la FMBB (Fédération Mondiale du Berger Belge) |
| Sede | Complejo Deportivo Bahía Sur, San Fernando (Cádiz). El Canicross se corre en Fadricas, con los arcos de meta en Bahía Sur |
| Evento piloto | Campeonatos Nacionales CEPPB, 19–21 de febrero de 2027: IGP, Mondioring, Agility y Belleza |
| Evento principal | FMBB World Championship, 26 de abril – 2 de mayo de 2027: IGP, Mondioring, Agility, Obediencia, Canicross y Belleza |
| Escala prevista | Más de 1.000 binomios, más de 40 países, más de 10.000 visitantes |
| Formato | Web app instalable (PWA), sin tiendas de aplicaciones; se abre por enlace o código QR |

La misma aplicación sirve a los dos eventos: cada uno es un «campeonato» con sus disciplinas, campos, horarios y participantes. Un binomio es el equipo formado por un guía y un perro.

## 2. Perfiles y permisos

El público entra sin registrarse. La organización usa cuentas individuales, nunca una contraseña compartida, y cada cambio queda registrado con autor y hora.

| Perfil | Qué puede hacer |
| --- | --- |
| Público | Ver todo el contenido publicado, elegir idioma, seguir binomios, países y disciplinas y recibir avisos |
| Administrador general | Todo: usuarios, campeonatos, horarios, plano, enlaces, avisos, aprobación de fotos, corrección de cualquier dato |
| Operador de pista | En las disciplinas que tenga asignadas: pasar al siguiente binomio, introducir calificaciones, declarar retrasos y registrar incidencias |
| Delegado de país | Subir fotos y corregir datos de los binomios de su país, en todas las disciplinas |
| Comunicación | Publicar avisos y editar enlaces, actividades y puntos del plano |

- Puede haber varios operadores por disciplina y trabajar a la vez; no existe un jefe de pista único.
- Acceso de la organización por enlace enviado al correo o PIN, pensado para el móvil a pie de pista.
- El delegado de país entra con un enlace privado por país, sin crear contraseña.

## 3. Pantallas públicas

La pantalla de inicio es «Ahora». El resto cuelga de una barra inferior de cinco secciones.

| Sección | Contenido |
| --- | --- |
| Ahora | Plano de Bahía Sur con cada campo. En cada uno: disciplina, binomio en pista (guía, perro, país, dorsal), siguiente binomio y retraso acumulado. Al tocar un campo se abre el orden de salida completo de esa disciplina |
| Horarios | Programa por día y por disciplina, con filtros. Incluye ceremonias, actividades de la Feria del Perro y puntos de encuentro, cada uno con su lugar |
| Equipos | Catálogo por país y por disciplina. Ficha de cada binomio: foto, guía, perro, país, disciplina, hora y campo de salida, y su resultado cuando lo tenga |
| Resultados | Clasificación en vivo por disciplina y categoría, marcada como provisional. Clasificación por países cuando la disciplina la tenga |
| Más | Plano de servicios, enlaces, avisos, patrocinadores e idioma |

**Plano de servicios.** Secretaría, oficina del participante, control veterinario, aparcamientos, zonas de paseo para perros, aseos, restauración, Feria del Perro, puntos de encuentro y acceso al recorrido de Canicross en Fadricas. El plano es una imagen propia con puntos editables desde administración, no un mapa de terceros.

**Enlaces.** Plataforma oficial de vídeo, reserva de alojamiento (Viajes El Corte Inglés), restaurantes de la zona, web del CEPPB (https://www.ceppb.info) y web de la FMBB (https://fmbb.be/2027/). Editables desde administración.

**Vídeo en directo.** La retransmisión se emite en una plataforma externa de pago, con alta y suscripción propias. La app no reproduce vídeo ni gestiona pagos: solo enlaza a esa plataforma con un botón «Ver en directo», visible en la pantalla de inicio y en el directo de cada campo, que la abre fuera de la app. Cada campo puede tener su propia dirección de vídeo o compartir una general.

**Seguimiento y avisos.** El usuario puede seguir tres cosas, con un toque desde cualquier ficha o lista:

- **Un participante:** un binomio concreto.
- **Un país:** todos sus binomios, en todas las disciplinas.
- **Una disciplina:** todo lo que ocurra en ella.

Lo que sigue aparece reunido en «Mi agenda», ordenado por hora, con una cuenta atrás para cada salida: cuánto falta, en qué campo y cuántos binomios hay por delante. La cuenta atrás usa la hora real de la pista, no la del horario, así que se ajusta sola con los retrasos.

Para cada cosa que sigue, el usuario elige qué avisos recibe:

| Aviso | Cuándo llega |
| --- | --- |
| Sale pronto | Cuando faltan 3 binomios para su salida; el usuario puede cambiarlo a 1, 5 o 10 |
| En pista | En el momento en que entra a competir |
| Resultado | Cuando se publica su calificación |
| Cambios | Retraso, cambio de orden o de campo, no presentado, retirado o descalificado |
| Inicio de disciplina | Al empezar cada jornada o fase de una disciplina seguida |

Seguir un país agrupa los avisos para no saturar: uno por binomio al salir y un resumen de resultados, no un aviso por cada cambio. No hace falta registrarse; lo seguido se guarda en el móvil.

**Código QR por campo.** Cada campo tiene una dirección propia que abre directamente su directo, para imprimirla en un cartel junto a la pista.

**Modo pantalla grande.** Vista de solo lectura por campo y vista general, en formato horizontal, para la pantalla LED del recinto.

## 4. Administración

Todo el panel debe poder manejarse con una mano desde el móvil, al aire libre y con prisa: botones grandes, pocos pasos y confirmación antes de cualquier acción que se publique.

**Directo en pista.** El operador ve el orden de salida de su disciplina y tiene estas acciones:

- Marcar que el binomio entra en pista y que termina; al terminar, el siguiente pasa a «en pista».
- Saltar un binomio, cambiar el orden o reincorporar a uno saltado.
- Marcar un binomio como no presentado, retirado o descalificado, con motivo opcional.
- Declarar un retraso en minutos o una pausa (descanso, comida, interrupción).
- Deshacer la última acción.

El retraso que ve el público se calcula solo, comparando la hora real con la del horario. Si nadie opera una pista, la app estima por horario y aplica el último retraso declarado, e indica que es una estimación.

**Calificaciones.** El operador introduce la puntuación al terminar cada binomio y se publica al instante como provisional. El resultado oficial es el acta en papel; la app lo dice en cada clasificación. Cualquier nota puede corregirse, y la corrección queda registrada. Cada disciplina tiene su propio formulario, definido por configuración y no escrito a mano en el código:

| Disciplina | Qué se introduce | Cómo se ordena |
| --- | --- | --- |
| IGP | Puntos de las fases A, B y C y calificación | Total de puntos |
| Mondioring | Puntos totales, por grado | Total de puntos dentro de cada grado |
| Agility | Faltas, rehúses y tiempo por manga, por categoría de altura | Penalización total y tiempo |
| Obediencia | Puntos totales y calificación | Total de puntos |
| Canicross | Tiempo, por categoría | Tiempo |
| Belleza | Calificación y puesto, por variedad, sexo y clase | Puesto |

Los campos exactos de cada formulario y los criterios de desempate se confirman con el organizador antes de programarlos. El organizador es juez de IGP y conoce los reglamentos: preguntar, no suponer.

**Incidencias y avisos.** Lista cronológica por disciplina y general. Cada incidencia puede publicarse como aviso y enviarse como notificación a quien siga esa disciplina.

**Fotos y fichas.** El delegado de país sube una foto por binomio y propone correcciones de datos. Nada se publica hasta que el administrador lo aprueba. La app recorta y reduce las fotos automáticamente.

**Contenido.** Edición de horarios, actividades, puntos del plano, enlaces y patrocinadores sin tocar código.

## 5. Datos e importación

La app carga participantes y horarios desde una única plantilla de Excel (ver `datos/`). Los listados que lleguen en Word o PDF se convierten a esa plantilla antes de subirlos; la app no intenta leerlos directamente.

**Plantilla de participantes** (`datos/plantilla_participantes.xlsx`). Una fila por binomio y disciplina: País, Disciplina, Categoría o grado, Guía, Perro, Variedad, Dorsal.

**Plantilla de sorteo** (`datos/plantilla_sorteo.xlsx`). Una fila por salida: Disciplina, Categoría o grado, Fase o manga, Día, Campo, Orden de salida, Hora prevista, Dorsal. El dorsal, dentro de cada disciplina, enlaza el sorteo con el participante.

**Carga.** El administrador sube el archivo, la app muestra una pantalla de revisión con lo que va a crear, cambiar o dejar igual, señala filas con errores y solo publica al confirmar. Volver a cargar un archivo corregido actualiza los datos sin borrar fotos, resultados ni seguidores.

**Datos personales.** Se publican nombre del guía, país, nombre del perro y foto. Hace falta el consentimiento de imagen en la inscripción y una forma de retirar una ficha a petición del interesado.

## 6. Idiomas, marca y patrocinadores

**Idiomas.** Español, inglés, francés y alemán. La interfaz se traduce completa. Los avisos e incidencias se escriben en español y se ofrecen traducidos automáticamente a los otros tres, con indicación de que es traducción automática. El idioma inicial es el del móvil y se puede cambiar.

**Marca.** Identidad del cartel oficial «Spain 2027 · FMBB World Championship» (ver `marca/`): granate, amarillo, negro y blanco, con tipografía condensada en titulares. Logotipos presentes: campeonato, FMBB, CEPPB, FCI, RSCE y San Fernando. De momento se usan los archivos de `marca/logos/`, recortados del cartel; se sustituirán por los vectoriales oficiales si no dan la calidad suficiente, así que deben quedar en una carpeta única y fácil de reemplazar.

**Patrocinadores.** Espacios administrables sin tocar código: franja en la pantalla de inicio, patrocinador por disciplina (aparece en su directo y en sus resultados), página de patrocinadores por nivel y mención en avisos. Cada espacio admite logotipo y enlace.

## 7. Requisitos técnicos

La elección de tecnologías queda a criterio de Claude Code, con estas condiciones:

- **Web app instalable.** Funciona en el navegador de cualquier móvil, se puede añadir a la pantalla de inicio y se ve bien también en ordenador.
- **Tiempo real.** Un cambio hecho por un operador aparece en los móviles del público en pocos segundos, sin recargar.
- **Mala cobertura.** Horarios, equipos y plano quedan guardados en el móvil tras la primera visita. Si el operador pierde la conexión, sus acciones se guardan y se envían al recuperarla, sin duplicarse.
- **Dos operadores a la vez.** Si dos personas actúan sobre la misma pista, la app no pierde ni duplica acciones y cada una ve lo que hizo la otra.
- **Carga.** Debe soportar varios miles de personas consultando a la vez durante las finales.
- **Notificaciones.** Avisos al móvil para quien los active; en iPhone solo funcionan con la app añadida a la pantalla de inicio, y la app debe explicarlo.
- **Registro de cambios.** Toda acción de la organización guarda autor, hora y valor anterior, y el administrador puede revertirla.
- **Coste y mantenimiento.** Alojamiento de bajo coste, sin servidores que administrar a mano, y con un dominio propio por decidir.
- **Histórico.** Al acabar cada campeonato, sus resultados y fichas quedan consultables como archivo.
- **Accesibilidad.** Texto legible a pleno sol, buen contraste y botones grandes.

## 8. Fases y calendario

La primera versión se estrena en los Campeonatos Nacionales de febrero, como prueba real antes del Mundial.

| Fase | Para cuándo | Qué incluye |
| --- | --- | --- |
| 1. Piloto | Lista para ensayo a finales de enero de 2027; en uso del 19 al 21 de febrero | Ahora con plano, horarios, equipos con ficha básica, resultados en vivo de IGP, Mondioring, Agility y Belleza, panel de operador y de administrador, importación por Excel, seguimiento con «Mi agenda» y avisos, cuatro idiomas, enlaces y marca |
| 2. Revisión | Marzo de 2027 | Correcciones a partir de lo aprendido en febrero con operadores y público |
| 3. Mundial | Lista a principios de abril de 2027; en uso del 26 de abril al 2 de mayo | Enlaces de delegado de país y aprobación de fotos, formularios de Obediencia y Canicross, clasificación por países, modo pantalla grande, QR por campo, patrocinadores, Feria del Perro, archivo histórico |

Si la fase 1 no llega a tiempo completa, lo primero que se retrasa son los avisos al móvil, manteniendo «Mi agenda» con la cuenta atrás.

Antes del piloto hace falta un ensayo con los operadores de pista usando un sorteo de prueba.

## 9. Pendiente de decidir

Preguntar al organizador cuando haga falta; no inventar estos datos.

- [ ] Plano de Bahía Sur: lo aporta el organizador o se dibuja a partir de las fotos aéreas de `plano/`.
- [ ] Reparto definitivo de disciplinas por campo en cada campeonato.
- [ ] Campos exactos y desempates del formulario de calificación de cada disciplina.
- [ ] Número de operadores de pista y quiénes son.
- [ ] Dominio de la app y quién paga el alojamiento.
- [ ] Ejemplos reales de listados de participantes y de sorteo, para ajustar las plantillas.
- [ ] Dirección de la plataforma oficial de vídeo y de la página de reservas de alojamiento.
- [ ] Texto de consentimiento de imagen en la inscripción.
