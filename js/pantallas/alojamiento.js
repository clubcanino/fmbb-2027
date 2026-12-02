// Alojamiento (#/alojamiento): hoteles y apartamentos con acuerdo directo (datos/alojamiento.json).
import { t } from "../i18n.js";
import { el, montar, titulo } from "../ui.js";
import { enlaceWhatsApp } from "../feria.js";
import { botonesNavegacion } from "../navegacion.js";
import { texto } from "../texto.js";

let cache = null;
async function cargar() { if (cache) return cache; try { const r = await fetch("datos/alojamiento.json", { cache: "no-cache" }); cache = r.ok ? await r.json() : { alojamientos: [] }; } catch { cache = { alojamientos: [] }; } return cache; }
const boton = (href, rotulo, clase = "secundario") => el("a", { class: `boton ${clase}`, href, target: /^https?:/.test(href) ? "_blank" : null, rel: "noopener", style: { minHeight: "40px", padding: "0 0.8rem", fontSize: "0.9rem" } }, rotulo);

function tarjeta(a) {
  const sinContacto = !a.telefono && !a.whatsapp && !a.email && !a.web && !a.reserva;
  return el("div", { class: "tarjeta" },
    el("div", { class: "guia" }, a.nombre),
    el("div", { class: "secundario-texto" }, texto(a.tipo), a.direccion ? ` · ${texto(a.direccion)}` : ""),
    a.nota ? el("div", { class: "secundario-texto", style: { marginTop: "0.3rem" } }, texto(a.nota)) : null,
    el("div", { style: { display: "flex", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.5rem" } },
      a.reserva ? boton(a.reserva, "📅 " + t("alojamiento.reservar"), "amarillo") : null,
      a.whatsapp ? boton(enlaceWhatsApp(a.whatsapp, "Hola, quiero reservar para el campeonato FMBB 2027 / CEPPB en Bahía Sur."), "💬 WhatsApp") : null,
      a.telefono ? boton(`tel:+34${a.telefono}`, "📞 " + t("alojamiento.llamar")) : null,
      a.email ? boton(`mailto:${a.email}?subject=Reserva%20FMBB%202027%20%2F%20CEPPB`, "✉️ " + t("alojamiento.correo")) : null,
      a.web ? boton(a.web, "🌐 " + t("alojamiento.web")) : null,
      sinContacto ? el("span", { class: "etiqueta gris" }, t("alojamiento.pendiente")) : null,
    ),
    a.lat != null ? el("div", { style: { marginTop: "0.4rem" } }, botonesNavegacion(a.lat, a.lng, a.nombre)) : null,
  );
}

export function pantallaAlojamiento(raiz, ctx) {
  const repintar = () => { raiz.replaceChildren(); pantallaAlojamiento(raiz, ctx); };
  if (!cache) { montar(raiz, el("p", { class: "cargando" }, t("comun.cargando"))); cargar().then(() => { if (location.hash.startsWith("#/alojamiento")) repintar(); }); return; }
  const dentro = cache.alojamientos.filter((a) => a.zona === "bahiaSur");
  const fuera = cache.alojamientos.filter((a) => a.zona !== "bahiaSur");
  montar(raiz,
    titulo(t("alojamiento.titulo"), "#/mas"),
    el("p", { class: "secundario-texto" }, t("alojamiento.ayuda")),
    el("h3", {}, "🏨 ", t("alojamiento.enBahiaSur")),
    dentro.length ? dentro.map(tarjeta) : el("p", { class: "vacio" }, t("alojamiento.pendiente")),
    el("h3", {}, "🚗 ", t("alojamiento.fuera")),
    fuera.length ? fuera.map(tarjeta) : el("p", { class: "vacio" }, t("alojamiento.pendiente")),
  );
}
