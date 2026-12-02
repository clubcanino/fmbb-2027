import { cargarIdioma, detectarIdioma, idiomaGuardado, guardarIdioma, idiomaActual, aplicarTraducciones, t } from "./i18n.js";
import { cargarDatos, validarDatos } from "./datos.js";
import { iniciarRouter } from "./router.js";
import { pantallaAhora } from "./pantallas/ahora.js";
import { pantallaHorarios } from "./pantallas/horarios.js";
import { pantallaEquipos } from "./pantallas/equipos.js";
import { pantallaResultados } from "./pantallas/resultados.js";
import { pantallaMas } from "./pantallas/mas.js";
import { pantallaAdmin } from "./pantallas/admin.js";

const DATOS_URL = "datos/ejemplo/nacionales-2027.json";

let avisoRedListo = false;
function avisoRed() {
  const aviso = document.getElementById("aviso-red");
  const pintar = () => { aviso.hidden = navigator.onLine; aviso.textContent = t("comun.sinConexion"); };
  if (!avisoRedListo) { window.addEventListener("online", pintar); window.addEventListener("offline", pintar); avisoRedListo = true; }
  pintar();
}

async function arrancar() {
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
  const datos = await cargarDatos(DATOS_URL);
  const errores = validarDatos(datos);
  if (errores.length) console.warn("Datos con errores:", errores);
  const h1 = document.getElementById("titulo-cabecera");
  h1.textContent = datos.campeonato.nombre;
  h1.removeAttribute("data-t"); // el nombre viene de los datos; no se retraduce al cambiar de idioma
  // Solo los datos de ejemplo pueden fijar «ahora» (demoAhora); con datos reales se ignora.
  const esEjemplo = DATOS_URL.includes("datos/ejemplo/");
  const ahora = esEjemplo && datos.demoAhora ? () => new Date(datos.demoAhora) : () => new Date();
  const ctx = { datos, ahora, repintar: () => pintar(), textoError: () => t("comun.error") };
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
  }, document.getElementById("pantalla"), ctx);
}

arrancar().catch((e) => {
  console.error(e);
  const p = document.createElement("p");
  p.className = "vacio";
  p.textContent = `${t("comun.error")} (${e.message})`;
  document.getElementById("pantalla").replaceChildren(p);
});
