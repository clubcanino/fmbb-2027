import { cargarIdioma, detectarIdioma, idiomaGuardado, aplicarTraducciones, t } from "./i18n.js";
import { cargarDatos, validarDatos } from "./datos.js";
import { iniciarRouter } from "./router.js";
import { pantallaAhora } from "./pantallas/ahora.js";

const DATOS_URL = "datos/ejemplo/nacionales-2027.json";

function pendiente(nombre) {
  return (raiz) => raiz.append(Object.assign(document.createElement("p"), { className: "vacio", textContent: `${t(`nav.${nombre}`)} · ${t("comun.proximamente")}` }));
}

async function arrancar() {
  await cargarIdioma(detectarIdioma(navigator.language, idiomaGuardado()));
  aplicarTraducciones(document);
  const datos = await cargarDatos(DATOS_URL);
  const errores = validarDatos(datos);
  if (errores.length) console.warn("Datos con errores:", errores);
  document.getElementById("titulo-cabecera").textContent = datos.campeonato.nombre;
  // Mientras los datos son de ejemplo, «ahora» es el instante de demostración que traen.
  const ahora = datos.demoAhora ? () => new Date(datos.demoAhora) : () => new Date();
  const ctx = { datos, ahora, repintar: () => pintar() };
  const pintar = iniciarRouter({
    ahora: pantallaAhora,
    horarios: pendiente("horarios"),
    equipos: pendiente("equipos"),
    resultados: pendiente("resultados"),
    mas: pendiente("mas"),
  }, document.getElementById("pantalla"), ctx);
}

arrancar().catch((e) => {
  console.error(e);
  document.getElementById("pantalla").innerHTML = `<p class="vacio">${e.message}</p>`;
});
