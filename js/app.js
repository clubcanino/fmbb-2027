import { cargarIdioma, detectarIdioma, idiomaGuardado, aplicarTraducciones, t } from "./i18n.js";
import { cargarDatos, validarDatos } from "./datos.js";
import { iniciarRouter } from "./router.js";
import { pantallaAhora } from "./pantallas/ahora.js";
import { pantallaHorarios } from "./pantallas/horarios.js";
import { pantallaEquipos } from "./pantallas/equipos.js";
import { pantallaResultados } from "./pantallas/resultados.js";
import { pantallaMas } from "./pantallas/mas.js";

const DATOS_URL = "datos/ejemplo/nacionales-2027.json";

function avisoRed() {
  const aviso = document.getElementById("aviso-red");
  const pintar = () => { aviso.hidden = navigator.onLine; aviso.textContent = t("comun.sinConexion"); };
  window.addEventListener("online", pintar);
  window.addEventListener("offline", pintar);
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
  document.getElementById("titulo-cabecera").textContent = datos.campeonato.nombre;
  // Mientras los datos son de ejemplo, «ahora» es el instante de demostración que traen.
  const ahora = datos.demoAhora ? () => new Date(datos.demoAhora) : () => new Date();
  const ctx = { datos, ahora, repintar: () => pintar() };
  const pintar = iniciarRouter({
    ahora: pantallaAhora,
    horarios: pantallaHorarios,
    equipos: pantallaEquipos,
    resultados: pantallaResultados,
    mas: pantallaMas,
  }, document.getElementById("pantalla"), ctx);
}

arrancar().catch((e) => {
  console.error(e);
  document.getElementById("pantalla").innerHTML = `<p class="vacio">${e.message}</p>`;
});
