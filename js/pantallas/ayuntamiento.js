// Ayuntamiento de San Fernando (#/ayuntamiento): web oficial, Turismo, Deportes y Ciudad Deportiva Bahía Sur (datos/viajes.json → ayuntamiento).
import { t } from "../i18n.js";
import { el, montar, titulo } from "../ui.js";
import { texto } from "../texto.js";

let cache = null;
async function cargar() {
  if (cache) return cache;
  try { const r = await fetch("datos/viajes.json", { cache: "no-cache" }); cache = r.ok ? (await r.json()).ayuntamiento || {} : {}; } catch { cache = {}; }
  return cache;
}
const boton = (href, rotulo, clase = "secundario") => el("a", { class: `boton ${clase}`, href, target: href.startsWith("tel:") ? null : "_blank", rel: "noopener", style: { minHeight: "48px" } }, rotulo);
const tel = (n) => `tel:+34${String(n).replace(/\D/g, "")}`;

export function pantallaAyuntamiento(raiz, ctx) {
  const repintar = () => { raiz.replaceChildren(); pantallaAyuntamiento(raiz, ctx); };
  if (!cache) { montar(raiz, el("p", { class: "cargando" }, t("comun.cargando"))); cargar().then(() => { if (location.hash.startsWith("#/ayuntamiento")) repintar(); }); return; }
  const ay = cache;
  montar(raiz,
    titulo(t("ayuntamiento.titulo"), "#/mas"),
    el("div", { class: "tarjeta", style: { display: "flex", gap: "1rem", alignItems: "center" } },
      el("img", { src: "marca/logos/san_fernando-peq.png", alt: "Ayuntamiento de San Fernando", style: { width: "90px", height: "90px", objectFit: "contain" } }),
      el("div", {}, el("h3", {}, t("ayuntamiento.titulo")), el("div", { class: "secundario-texto" }, t("ayuntamiento.ayuda"))),
    ),
    el("div", { class: "tarjeta", style: { display: "flex", flexDirection: "column", gap: "0.5rem" } },
      ay.web ? boton(ay.web, "🌐 " + t("viajes.webOficial")) : null,
      ay.turismo ? boton(ay.turismo, "🧳 " + t("viajes.turismo"), "amarillo") : null,
      ay.comoLlegarTurismo ? boton(ay.comoLlegarTurismo, "🧭 " + t("ayuntamiento.comoLlegar")) : null,
      ay.deportes ? boton(ay.deportes, "🏅 " + t("viajes.deportes"), "amarillo") : null,
      ay.ciudadDeportiva ? boton(ay.ciudadDeportiva, "🏟️ " + t("ayuntamiento.ciudadDeportiva")) : null,
      ay.telefonoDeportes ? boton(tel(ay.telefonoDeportes), "📞 " + t("viajes.deportes") + " · " + ay.telefonoDeportes) : null,
    ),
    ay.nota ? el("p", { class: "secundario-texto" }, texto(ay.nota)) : null,
  );
}
