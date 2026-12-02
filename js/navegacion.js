// Enlaces para que las aplicaciones de navegación lleven al usuario a un sitio.
import { t } from "./i18n.js";
import { el } from "./ui.js";
import { texto } from "./texto.js";

export function enlacesNavegacion(lat, lng, nombre = "") {
  const q = `${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=driving`,
    apple: `https://maps.apple.com/?daddr=${q}&q=${encodeURIComponent(nombre || q)}`,
    waze: `https://waze.com/ul?ll=${q}&navigate=yes`,
  };
}

let lugares = null;
export async function cargarLugares() {
  if (lugares) return lugares;
  try { const r = await fetch("datos/lugares.json", { cache: "no-cache" }); lugares = r.ok ? (await r.json()).lugares : []; } catch { lugares = []; }
  return lugares;
}
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
/** Lugar conocido por nombre o alias (para actividades cuyo «lugar» es texto). */
export function lugarPorNombre(nombreLugar) {
  if (!lugares) return null;
  const n = norm(nombreLugar);
  return lugares.find((l) => norm(texto(l.nombre, "es")) === n || (l.alias || []).some((a) => norm(a) === n || n.includes(norm(a)))) || null;
}

export function botonesNavegacion(lat, lng, nombre) {
  const e = enlacesNavegacion(lat, lng, nombre);
  const b = (href, rotulo) => el("a", { class: "boton secundario", href, target: "_blank", rel: "noopener", style: { minHeight: "40px", padding: "0 0.8rem", fontSize: "0.9rem" } }, rotulo);
  return el("div", { style: { display: "flex", gap: "0.4rem", flexWrap: "wrap" } }, b(e.google, "🗺 Google Maps"), b(e.apple, "🍎 " + t("navegacion.apple")), b(e.waze, "🚗 Waze"));
}
