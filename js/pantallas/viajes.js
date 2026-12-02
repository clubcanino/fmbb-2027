// Viajes y cómo llegar (#/viajes): autobuses, taxis, trenes, aeropuertos y Ayuntamiento de San Fernando (datos/viajes.json).
import { t } from "../i18n.js";
import { el, montar, titulo } from "../ui.js";

let cache = null;
async function cargar() {
  if (cache) return cache;
  try { const r = await fetch("datos/viajes.json", { cache: "no-cache" }); cache = r.ok ? await r.json() : null; } catch { cache = null; }
  return cache;
}

const boton = (href, texto, clase = "secundario") => el("a", { class: `boton ${clase}`, href, target: href.startsWith("tel:") ? null : "_blank", rel: "noopener", style: { minHeight: "40px", padding: "0 0.8rem", fontSize: "0.9rem" } }, texto);
const tel = (n) => `tel:${String(n).replace(/\s/g, "").startsWith("+") ? String(n).replace(/\s/g, "") : "+34" + String(n).replace(/\s/g, "")}`;

function lista(titulo_, icono, entradas) {
  return [
    el("h3", {}, icono, " ", titulo_),
    el("div", { class: "tarjeta" }, entradas.length === 0 ? el("p", { class: "vacio" }, t("viajes.pendiente")) : entradas.map((e) => el("div", { class: "fila" }, el("div", { style: { flex: 1 } },
      el("div", { class: "guia" }, e.nombre, e.codigo ? ` (${e.codigo})` : ""),
      e.nota ? el("div", { class: "secundario-texto" }, e.nota) : null,
      el("div", { style: { display: "flex", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.4rem" } },
        e.url ? boton(e.url, "🌐 " + t("viajes.webOficial")) : null,
        e.comoLlegar ? boton(e.comoLlegar, "🧭 " + t("viajes.comoLlegar"), "amarillo") : null,
        e.telefono ? boton(tel(e.telefono), "📞 " + e.telefono) : null,
      ))))),
  ];
}

export function pantallaViajes(raiz, ctx) {
  const repintar = () => { raiz.replaceChildren(); pantallaViajes(raiz, ctx); };
  if (!cache) { montar(raiz, el("p", { class: "cargando" }, t("comun.cargando"))); cargar().then(() => { if (location.hash.startsWith("#/viajes")) repintar(); }); return; }
  const v = cache;
  const ay = v.ayuntamiento || {};
  montar(raiz,
    titulo(t("viajes.titulo"), "#/mas"),
    el("p", { class: "secundario-texto" }, t("viajes.ayuda", { fecha: v.comprobado || "—" })),
    lista(t("viajes.autobuses"), "🚌", v.autobuses || []),
    lista(t("viajes.taxis"), "🚕", v.taxis || []),
    lista(t("viajes.trenes"), "🚆", v.trenes || []),
    lista(t("viajes.aeropuertos"), "✈️", v.aeropuertos || []),
    el("h3", {}, "🏛️ ", t("viajes.ayuntamiento")),
    el("div", { class: "tarjeta" }, el("div", { style: { display: "flex", gap: "0.4rem", flexWrap: "wrap" } },
      ay.web ? boton(ay.web, "🌐 " + t("viajes.webOficial")) : null,
      ay.turismo ? boton(ay.turismo, "🧳 " + t("viajes.turismo"), "amarillo") : null,
      ay.deportes ? boton(ay.deportes, "🏅 " + t("viajes.deportes"), "amarillo") : null,
      ay.comoLlegarTurismo ? boton(ay.comoLlegarTurismo, "🧭 " + t("viajes.comoLlegar")) : null,
      ay.ciudadDeportiva ? boton(ay.ciudadDeportiva, "🏟️ Ciudad Deportiva Bahía Sur") : null,
      ay.telefonoDeportes ? boton(tel(ay.telefonoDeportes), "📞 " + ay.telefonoDeportes) : null,
    ), ay.nota ? el("div", { class: "secundario-texto", style: { marginTop: "0.5rem" } }, ay.nota) : null, !ay.web && !ay.turismo && !ay.deportes ? el("p", { class: "vacio" }, t("viajes.pendiente")) : null),
  );
}
