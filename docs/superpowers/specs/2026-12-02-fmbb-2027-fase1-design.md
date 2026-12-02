# App del Mundial FMBB 2027 · Diseño de la fase 1 (piloto de febrero)

Fecha: 2026-12-02. Dueño: Santi (presidente del CEPPB). Fuente del alcance: `ENCARGO.md`.
Este documento recoge las decisiones de construcción; lo que el encargo ya dice no se repite.

## Intención

Que el público y los participantes de los Campeonatos Nacionales CEPPB (19-21 feb 2027, Bahía Sur)
abran la app por QR y en dos toques sepan qué pasa ahora en cada pista, sigan a un binomio, un
país o una disciplina con cuenta atrás, y vean resultados provisionales al instante. Que varios
operadores de pista, con el móvil a pleno sol y mala cobertura, lleven el directo sin pisarse.
Febrero es el ensayo real del Mundial (26 abr - 2 may 2027).

## Objetivos, no objetivos, anti-objetivos

- Objetivos (fase 1): «Ahora» con plano, Horarios, Equipos con ficha básica, Resultados en vivo de
  IGP, Mondioring, Agility y Belleza, panel de operador y de administrador, importación por Excel,
  seguimiento con «Mi agenda» y avisos, cuatro idiomas, enlaces y marca. Ensayo con operadores en enero.
- No objetivos (fase 3, no se adelantan salvo coste cero): enlaces de delegado de país y fotos,
  Obediencia y Canicross, clasificación por países, modo pantalla grande, QR por campo,
  patrocinadores administrables, Feria del Perro, archivo histórico.
- Anti-objetivos: una app que pida registro al público; un panel que exija dos manos o varios
  pasos por acción; perder o duplicar una acción de operador por falta de cobertura; publicar un
  resultado como oficial (siempre «provisional; el acta en papel manda»).

## Restricciones

- Santi no es programador: todo lo que él tenga que hacer (pegar SQL, crear el proyecto de
  Supabase, activar Pages) se le da paso a paso. Nada se despliega ni se publica sin su OK.
- Sin secretos ni datos personales en el repositorio (es público, como `clubcanino/ceppb`).
- Las reglas viven en la base de datos (RLS, triggers), no en el navegador.
- Datos de ejemplo claramente ficticios y borrables de una vez (`datos/ejemplo/` + función `borrar_ejemplo()`).
- Texto visible solo en `idiomas/{es,en,fr,de}.json`. Logotipos solo en `marca/logos/`.
- Formularios de calificación por configuración (`config/disciplinas.json`), no a mano en el código.

## Enfoques considerados

1. **Misma pila que Mi CEPPB** (HTML + CSS + JS sin compilar, GitHub Pages, Supabase con RLS),
   **y solo con recursos del CEPPB**: cuenta de GitHub `clubcanino` y organización CEPPB de Supabase.
   Nada de AmigoMío (orden de Santi, 02-12-2026). Elegida: Santi ya mantiene Mi CEPPB así; cero coste
   de web; el futuro mantenedor (otra sesión de Claude) encuentra lo mismo.
   Contra: sin framework, la interfaz grande exige disciplina de módulos.
2. Vite + React/Preact + Supabase en Cloudflare Pages. Mejor ergonomía de desarrollo, pero añade un
   paso de compilación y una cuenta nueva (Cloudflare) que Santi no tiene ni conoce. Descartada.
3. Firebase (Firestore + Hosting + FCM). Tiempo real y push muy cómodos, pero cambia de proveedor
   respecto a sus otras apps y el coste por lectura es difícil de prever con 10.000 visitantes. Descartada.

## Cómo se construye

**Dónde vive.** Carpeta `~/fmbb-2027`, repositorio público `clubcanino/fmbb-2027`, publicado con
GitHub Pages desde `main` en `https://clubcanino.github.io/fmbb-2027/` (dominio propio después).
Supabase: proyecto nuevo `fmbb-2027` en la organización CEPPB (no se toca `ceppb-libro-de-cria`).

**Modelo de datos (Postgres).** `campeonato` (nacionales 2027, mundial 2027) → `disciplina`
(tipo, categorías/grados, campo por defecto, formulario de calificación) → `campo` (nombre,
posición x/y sobre el plano, enlace de vídeo) → `binomio` (país, guía, perro, variedad, dorsal,
categoría; único por disciplina+dorsal) → `salida` (fase/manga, día, campo, orden, hora prevista,
estado: pendiente / en pista / terminado / saltado / no presentado / retirado / descalificado;
hora real de entrada y salida) → `calificacion` (JSON con los campos del formulario, total y
orden de clasificación calculados en SQL, provisional). Además `actividad` (ceremonias, puntos de
encuentro), `punto_plano`, `enlace`, `aviso`, `incidencia`, `usuario_org` (perfil y disciplinas
asignadas) y `accion` (el registro de cambios).

**Acciones de operador como registro (lo que da deshacer, auditoría y dos operadores).** El
operador nunca edita filas: envía una `accion` {id generado en el móvil (UUID), tipo, salida,
datos, autor, hora del móvil}. Un RPC `aplicar_accion(json)` en Postgres la inserta (la clave
primaria rechaza duplicados: reenviar tras perder cobertura no duplica), aplica el cambio y guarda
el valor anterior. `deshacer` es otra acción que revierte la última de ese operador en esa
disciplina. Si dos operadores actúan sobre la misma pista, el orden lo fija el servidor y ambos
ven el estado resultante en segundos.

**Sin cobertura.** El panel guarda las acciones pendientes en IndexedDB y las reenvía en orden
al recuperar la red; muestra cuántas hay sin enviar. Horarios, equipos, plano e idiomas quedan en
caché del service worker tras la primera visita; `estado.json` se sirve de la caché si falla la red,
marcado «última actualización hace X».

**Cómo llega el directo al público sin tumbar la base de datos.** Cada cambio en `salida` o
`calificacion` dispara (trigger → `pg_net` → Edge Function `instantanea`) la regeneración de un
`estado/<campeonato>.json` pequeño (qué pasa en cada campo, siguientes, retrasos, últimos
resultados) en un bucket público de Storage con caché de 5 s en el CDN. El público lo consulta cada
5-10 s: miles de móviles leen un archivo, no Postgres. Clasificaciones y fichas completas se leen por
REST con RLS de solo lectura. Los operadores sí usan Realtime (canal por disciplina) para verse entre sí.
Si `pg_net` diera problemas, alternativa: la Edge Function regenera el JSON al recibir cada acción.

**Retraso.** `retraso_min = (hora real de la última entrada en pista) − (hora prevista de esa
salida) + retraso declarado + pausas`. Si una pista no tiene operador activo (sin acción en 20 min),
se estima por horario con el último retraso declarado y se marca «estimado».

**Cuentas de la organización** (Santi, 02-12-2026). Supabase Auth con enlace mágico por correo
(como Mi CEPPB); PIN de 6 cifras como alternativa en fase 3 si hace falta.
- **Santi es el administrador** (cuenta pres.ceppb@gmail.com). Solo él da de alta y acepta a
  **colaboradores y comisarios** (operadores de pista, comunicación) y les asigna disciplinas; ellos
  pasan la información sobre el terreno.
- **Jefes de equipo: uno por país.** El administrador crea la cuenta y la ata a su país. Un jefe de
  equipo solo ve y edita los datos de los binomios de **su** país (fotos, correcciones de ficha,
  retiradas); RLS lo impide para cualquier otro país, no solo la interfaz. Esto se adelanta de la
  fase 3 a la entrega 2b porque Santi quiere las cuentas listas con Supabase.
- RLS: `aplicar_accion` comprueba perfil y disciplina; nadie se asciende; el país de un jefe de
  equipo solo lo cambia el administrador.

**Seguimiento y «Mi agenda».** Lo seguido se guarda en el móvil (localStorage). «Mi agenda» se
calcula en el móvil a partir de `estado.json` + sorteo en caché: hora real estimada = hora prevista +
retraso del campo; binomios por delante = salidas pendientes anteriores en ese campo.

**Avisos al móvil.** Web Push estándar (VAPID) desde la Edge Function `avisar`; las suscripciones
se guardan con lo que siguen y qué avisos quieren. En iPhone solo con la app en la pantalla de
inicio: la app lo explica. Es lo primero que se retrasa si la fase 1 va justa.

**Importación de Excel.** Lectura en el navegador (SheetJS desde `vendor/`), pantalla de revisión
(crear / cambiar / igual / error por fila) y un RPC `importar(json)` que hace el alta en una
transacción sin tocar fotos, resultados ni seguidores. Dorsal + disciplina es la clave.

**Calificaciones por configuración.** `config/disciplinas.json` define por tipo los campos
(nombre, tipo, rango), el total y el criterio de orden. Valores iniciales según reglamentos
(IGP: A, B, C 0-100 y calificación; Mondioring: puntos por grado; Agility: faltas, rehúses, tiempo
por manga y categoría de altura; Belleza: calificación y puesto por variedad, sexo y clase).
**Santi confirma campos y desempates antes de la entrega 4**; hasta entonces son propuesta.

**Idiomas.** `idiomas/es.json` es la fuente; en, fr y de se generan con traducción automática y se
revisan. Avisos e incidencias: se escriben en español y la Edge Function `avisar` los traduce (DeepL
API gratuita) marcándolos como traducción automática.

**Marca y plano.** Colores y tipografías de `marca/MARCA.md` (Oswald para titulares, Inter para
texto, cargadas localmente). El plano público es `plano/plano_bahia_sur_ilustrado.jpg` (aportado
por Santi el 02-12-2026) con los campos como puntos posicionados en porcentaje (editables desde
administración); la imagen se sirve en dos tamaños.

**Pruebas.** `npm test` (`node --test`) para el cálculo de retrasos, la agenda, la validación de
Excel y la configuración de formularios; pruebas SQL de `aplicar_accion` (duplicado, deshacer,
dos operadores) en `pruebas/sql/`. Antes de cada entrega: probar sin conexión, con dos móviles de
operador y en pantalla de móvil.

## Entregas de la fase 1 (cada una se enseña en el móvil)

1. Esqueleto instalable: marca, cuatro idiomas, cinco secciones con datos ficticios, plano con campos.
2. Supabase: esquema, RLS, importación de las dos plantillas con revisión; Equipos y Horarios reales.
3. Panel de operador con acciones, cola sin cobertura, dos operadores; «Ahora» con retraso real.
4. Calificaciones por configuración y Resultados provisionales (IGP, Mondioring, Agility, Belleza).
5. Seguimiento, «Mi agenda» con cuenta atrás; avisos push al final.
6. Ensayo con operadores con un sorteo de prueba (enero de 2027); correcciones.

## Lo que queda para el constructor

Estructura exacta de módulos JS, estilo del plano (puntos, etiquetas), textos de la interfaz,
diseño de la pantalla de revisión de Excel, detalles de caché del service worker.

## Lo que decide Santi más adelante (no bloquea)

Reparto de campos de febrero (mientras: Estadio IGP, Campo 1 Mondioring, Campo 2 Agility,
Pabellón Belleza), campos y desempates de cada formulario, operadores, dominio, vídeo, consentimiento.
