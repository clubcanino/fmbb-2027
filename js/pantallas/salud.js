// Salud y urgencias (#/salud): personas (112, hospital, centro de salud, policía, farmacias) y perros (clínicas veterinarias).
import { t } from "../i18n.js";
import { el, montar, titulo } from "../ui.js";
import { texto } from "../texto.js";

let cache = null;
async function cargar() { if (cache) return cache; try { const r = await fetch("datos/salud.json", { cache: "no-cache" }); cache = r.ok ? await r.json() : { urgencias: [], veterinarias: [] }; } catch { cache = { urgencias: [], veterinarias: [] }; } return cache; }
const limpio = (n) => String(n).replace(/[\s-]/g, "");
const tel = (n) => `tel:${limpio(n).startsWith("+") ? limpio(n) : limpio(n).length <= 4 ? limpio(n) : "+34" + limpio(n)}`;
const boton = (href, rotulo, clase = "secundario") => el("a", { class: `boton ${clase}`, href, target: /^https?:/.test(href) ? "_blank" : null, rel: "noopener", style: { minHeight: "40px", padding: "0 0.8rem", fontSize: "0.9rem" } }, rotulo);
const ICONO = { emergencias: "🚨", hospital: "🏥", centroSalud: "🩺", policia: "👮", guardiaCivil: "👮", proteccionCivil: "🦺", cruzRoja: "➕", farmacia: "💊" };

function tarjeta(u, esVet) {
  const maps = u.direccion ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(texto(u.nombre, "es") + ", " + texto(u.direccion, "es"))}` : null;
  return el("div", { class: "tarjeta" },
    el("div", { class: "cabecera" }, el("div", { class: "guia" }, esVet ? "🐾 " : (ICONO[u.tipo] || "•") + " ", texto(u.nombre)), u.urgencias24h ? el("span", { class: "etiqueta verde" }, t("salud.urgencias24")) : u.sinVerificar ? el("span", { class: "etiqueta gris" }, t("salud.porConfirmar")) : null),
    el("div", { class: "secundario-texto" }, [texto(u.direccion), texto(u.horario), u.distanciaKm != null ? t("salud.distancia", { km: u.distanciaKm }) : null].filter(Boolean).join(" · ")),
    u.nota ? el("div", { class: "secundario-texto", style: { marginTop: "0.3rem" } }, texto(u.nota)) : null,
    el("div", { style: { display: "flex", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.5rem" } },
      u.telefono ? boton(tel(u.telefono), "📞 " + u.telefono + (u.telefonoEtiqueta === "urgencias" ? " · " + t("salud.urgencias") : ""), u.tipo === "emergencias" || u.urgencias24h ? "" : "secundario") : null,
      u.telefono2 ? boton(tel(u.telefono2), "📞 " + u.telefono2) : null,
      maps ? boton(maps, "🗺 " + t("salud.mapa")) : null,
      u.web ? boton(u.web, "🌐 " + t("salud.web")) : null,
    ),
  );
}

export function pantallaSalud(raiz, ctx) {
  const repintar = () => { raiz.replaceChildren(); pantallaSalud(raiz, ctx); };
  if (!cache) { montar(raiz, el("p", { class: "cargando" }, t("comun.cargando"))); cargar().then(() => { if (location.hash.startsWith("#/salud")) repintar(); }); return; }
  const s = cache;
  const vets = [...(s.veterinarias || [])].sort((a, b) => (b.urgencias24h === true) - (a.urgencias24h === true) || (a.distanciaKm ?? 99) - (b.distanciaKm ?? 99));
  montar(raiz,
    titulo(t("salud.titulo"), "#/mas"),
    el("p", { class: "provisional" }, "🚨 ", t("salud.aviso")),
    el("p", { class: "secundario-texto" }, t("salud.ayuda", { fecha: s.comprobado || "—" })),
    el("h3", {}, "🧑‍⚕️ ", t("salud.personas")),
    (s.urgencias || []).map((u) => tarjeta(u, false)),
    el("h3", {}, "🐕 ", t("salud.perros")),
    vets.length ? vets.map((v) => tarjeta(v, true)) : el("p", { class: "vacio" }, t("salud.pendiente")),
  );
}
