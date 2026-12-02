# Cuentas de participantes, perfil, fotos y clasificación por equipos · diseño (02-12-2026)

Pedido por Santi la noche del 02-12-2026. Decisiones tomadas por Claude donde él no dijo nada; las marca «(Claude)».

## Qué se quiere
- Cuentas de participantes que se **activan solas** cuando el guía entra con el correo que dio en la inscripción (sin aprobación).
- Un **Excel con todos los participantes por disciplina** (la plantilla de siempre) con una columna nueva **«Correo»** (opcional).
- Cada participante tiene **perfil público** (`#/participante/<id>`) con foto, horarios por disciplina, resultados (individual y de su equipo), puntos de encuentro y ubicaciones de interés.
- El participante **sube su foto**; el **jefe de equipo** de su país y el administrador también pueden.
- **Clasificación por equipos** en todas las disciplinas (suma de los mejores N resultados individuales por país; N configurable por disciplina, 3 por defecto (Claude): Santi dirá la regla real de cada disciplina).
- La **fase A de IGP se hace en campos de rastro** fuera del recinto: al participante se le da ubicación y hora y debe presentarse **una hora antes**.

## Cómo
- `binomio.correo` (nunca sale en los datos públicos; `conCuenta` sí). `importar` lo guarda en minúsculas y no lo borra si el Excel no trae la columna.
- Sin tabla nueva de cuentas: `puede_editar_binomio(id)` = mismo correo confirmado, o jefe de equipo del país, o admin. `mis_binomios()` devuelve los propios y los del equipo. `poner_foto(id, url)` cambia la foto (sin aprobación; queda en `accion`).
- Fotos en Supabase Storage, cubo público `fotos`, ruta fija `binomios/<id>.jpg` (subir otra sustituye), 1 MB máx.; el móvil la reduce a 640 px antes de subir (`js/foto.js`). Políticas de Storage con `puede_editar_binomio(binomio_de_foto(name))`.
- `#/mi`: entrada por correo (enlace o código), lista de mis binomios y, si soy jefe, mi equipo; botón «Cambiar foto» también en la ficha pública para quien tenga permiso.
- `disciplina.equipo_cuentan` → `clasificarEquipos()` (`js/clasificacion.js`); pestaña «Por equipos» en Resultados y podio por equipos en Premiaciones; equipos con menos de N resultados van detrás («incompleto»).
- Campos fuera del recinto: `campo.fuera`, `campo.antelacion_min`, `campo.direccion` (multilingüe). No salen en el plano; en «Ahora» hay una tarjeta «Fuera del recinto» y en la ficha del participante cada salida en uno de esos campos lleva «Preséntate a las HH:MM» (hora real estimada − antelación) y navegación. Ejemplo: `rastro-1` (ubicación pendiente de que Santi la dé).

## Pendiente de Santi
- Regla real de la clasificación por equipos en cada disciplina (cuántos cuentan; si hay otra regla, se configura).
- Ubicación (y si hay varios) de los campos de rastro.
- Listado real de participantes con correos.
