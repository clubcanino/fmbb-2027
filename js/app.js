import { cargarIdioma, detectarIdioma, idiomaGuardado, guardarIdioma, idiomaActual, aplicarTraducciones, t } from "./i18n.js";
import { cargarDatos, validarDatos } from "./datos.js";
import { urlDatos, esEjemplo, cargadorDatos } from "./supabase.js";
import { iniciarRefresco } from "./refresco.js";
import { iniciarRouter, seccionDesdeHash } from "./router.js";
import { pantallaAhora } from "./pantallas/ahora.js";
import { pantallaHorarios } from "./pantallas/horarios.js";
import { pantallaEquipos } from "./pantallas/equipos.js";
import { pantallaResultados } from "./pantallas/resultados.js";
import { pantallaMas } from "./pantallas/mas.js";
import { pantallaAdmin } from "./pantallas/admin.js";
import { pantallaPista } from "./pantallas/pista.js";
import { pantallaAgenda } from "./pantallas/agenda.js";
import { pantallaOficina } from "./pantallas/oficina.js";
import { pantallaPremiaciones } from "./pantallas/premiaciones.js";
import { pantallaViajes } from "./pantallas/viajes.js";
import { pantallaAyuntamiento } from "./pantallas/ayuntamiento.js";
import { pantallaAlojamiento } from "./pantallas/alojamiento.js";
import { pantallaSalud } from "./pantallas/salud.js";
import { pantallaPatrocinadores } from "./pantallas/patrocinadores.js";
import { pantallaParticipante } from "./pantallas/participante.js";
import { pantallaMi } from "./pantallas/mi.js";

const DATOS_URL = urlDatos();
const DATOS_EJEMPLO = "datos/ejemplo/nacionales-2027.json";

let avisoRedListo = false;
function avisoRed() {
  const aviso = document.getElementById("aviso-red");
  const pintar = () => { aviso.hidden = navigator.onLine; aviso.textContent = t("comun.sinConexion"); };
  if (!avisoRedListo) { window.addEventListener("online", pintar); window.addEventListener("offline", pintar); avisoRedListo = true; }
  pintar();
}

// Vuelta del enlace mágico: Supabase deja #access_token=… en la dirección; se guarda la sesión y se va a administración.
async function recogerSesionDelEnlace() {
  if (!/[#&](access_token|error|error_description)=/.test(location.hash)) return;
  const { cliente } = await import("./supabase.js");
  const sb = await cliente();
  await new Promise((ok) => { let hecho = false; const fin = () => { if (!hecho) { hecho = true; ok(); } }; sb.auth.onAuthStateChange(fin); setTimeout(fin, 4000); });
  location.hash = "#/admin";
}

async function arrancar() {
  await recogerSesionDelEnlace();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch((e) => console.warn("Sin service worker:", e.message));
    // Cuando entra una versión nueva de la app, se recarga una vez para no seguir con la copia vieja.
    let recargando = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (recargando || !navigator.serviceWorker.controller) return;
      recargando = true;
      location.reload();
    });
  }
  await cargarIdioma(detectarIdioma(navigator.language, idiomaGuardado()));
  aplicarTraducciones(document);
  avisoRed();
  let datos;
  let origen = DATOS_URL;
  try {
    datos = await cargarDatos(DATOS_URL, cargadorDatos);
  } catch (e) {
    // Sin red y sin copia en caché del servidor: se enseñan los datos de ejemplo, avisando
    console.warn("Datos del servidor no disponibles, se usan los de ejemplo:", e.message);
    datos = await cargarDatos(DATOS_EJEMPLO, cargadorDatos);
    origen = DATOS_EJEMPLO;
  }
  const errores = validarDatos(datos);
  if (errores.length) console.warn("Datos con errores:", errores);
  const h1 = document.getElementById("titulo-cabecera");
  h1.textContent = datos.campeonato.nombre;
  h1.removeAttribute("data-t"); // el nombre viene de los datos; no se retraduce al cambiar de idioma
  // Solo los datos de ejemplo pueden fijar «ahora» (demoAhora); con datos reales se ignora.
  const ahora = esEjemplo(origen) && datos.demoAhora ? () => new Date(datos.demoAhora) : () => new Date();
  if (esEjemplo(origen) && DATOS_URL !== DATOS_EJEMPLO) {
    const aviso = document.getElementById("aviso-red");
    aviso.hidden = false;
    aviso.textContent = t("comun.datosEjemplo");
  }
  const ctx = { datos, ahora, repintar: () => pintar(), textoError: () => t("comun.error") };
  let refresco = null;
  ctx.recargarDatos = async () => { ctx.datos = await cargarDatos(DATOS_URL, cargadorDatos); refresco?.marcar(ctx.datos); pintar(); };
  // Directo: con datos del servidor, se consulta cada 10 s mientras la pestaña está a la vista
  if (!esEjemplo(origen)) {
    // Repinta las pantallas públicas y el panel de pista (así dos operadores se ven); administración no, tiene formularios
    const publica = () => seccionDesdeHash(location.hash) !== "admin";
    refresco = iniciarRefresco({ cargar: () => cargarDatos(DATOS_URL, cargadorDatos), alCambiar: (nuevos) => { ctx.datos = nuevos; pintar(); }, puedeRepintar: publica });
    refresco.marcar(datos);
  }
  // Selector de idioma de la cabecera: cambia y repinta sin recargar
  const selector = document.getElementById("selector-idioma");
  selector.value = idiomaActual();
  selector.addEventListener("change", async () => {
    guardarIdioma(selector.value);
    await cargarIdioma(selector.value);
    aplicarTraducciones(document);
    avisoRed();
    pintar();
  });
  const pintar = iniciarRouter({
    ahora: pantallaAhora,
    horarios: pantallaHorarios,
    equipos: pantallaEquipos,
    resultados: pantallaResultados,
    mas: pantallaMas,
    admin: pantallaAdmin,
    pista: pantallaPista,
    agenda: pantallaAgenda,
    oficina: pantallaOficina,
    premiaciones: pantallaPremiaciones,
    viajes: pantallaViajes,
    ayuntamiento: pantallaAyuntamiento,
    alojamiento: pantallaAlojamiento,
    salud: pantallaSalud,
    patrocinadores: pantallaPatrocinadores,
    participante: pantallaParticipante,
    mi: pantallaMi,
  }, document.getElementById("pantalla"), ctx);
}

arrancar().catch((e) => {
  console.error(e);
  const p = document.createElement("p");
  p.className = "vacio";
  p.textContent = `${t("comun.error")} (${e.message})`;
  document.getElementById("pantalla").replaceChildren(p);
});
