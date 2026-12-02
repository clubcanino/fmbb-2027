// Patrocinadores (#/patrocinadores) por niveles, con logo y enlace (datos/patrocinadores.json). También la franja institucional.
import { t } from "../i18n.js";
import { el, montar, titulo } from "../ui.js";

let cache = null;
async function cargar() { if (cache) return cache; try { const r = await fetch("datos/patrocinadores.json", { cache: "no-cache" }); cache = r.ok ? await r.json() : { niveles: [] }; } catch { cache = { niveles: [] }; } return cache; }

export function tarjetaPatrocinador(s, ctx, grande = false) {
  const dentro = [
    s.logo ? el("img", { src: s.logo, alt: s.nombre, loading: "lazy", style: { width: grande ? "220px" : "140px", height: grande ? "110px" : "70px", objectFit: "contain" } })
           : el("span", { class: "nombre", style: { fontSize: grande ? "1.4rem" : "1.05rem" } }, s.nombre),
    s.logo ? el("span", { class: "nombre" }, s.nombre) : el("span", { class: "secundario-texto" }, t("patrocinadores.sinLogo")),
  ];
  return s.web ? el("a", { class: "expositor patrocinador", href: s.web, target: "_blank", rel: "noopener" }, ...dentro) : el("div", { class: "expositor patrocinador" }, ...dentro);
}

/** Patrocinadores de una disciplina (para su directo y sus resultados). */
export async function patrocinadoresDe(disciplinaId) {
  const p = await cargar();
  return p.niveles.flatMap((n) => n.patrocinadores).filter((s) => (s.disciplinas || []).includes(disciplinaId));
}

export function pantallaPatrocinadores(raiz, ctx) {
  const repintar = () => { raiz.replaceChildren(); pantallaPatrocinadores(raiz, ctx); };
  if (!cache) { montar(raiz, el("p", { class: "cargando" }, t("comun.cargando"))); cargar().then(() => { if (location.hash.startsWith("#/patrocinadores")) repintar(); }); return; }
  montar(raiz,
    titulo(t("patrocinadores.titulo"), "#/mas"),
    el("p", { class: "secundario-texto" }, t("patrocinadores.ayuda")),
    cache.niveles.filter((n) => n.patrocinadores.length).map((n) => [
      el("h3", {}, n.nombre),
      el("div", { class: "expositores" }, n.patrocinadores.map((s) => tarjetaPatrocinador(s, ctx, n.id === "principal"))),
    ]),
    el("h3", {}, t("patrocinadores.organizan")),
    el("div", { class: "franja" }, el("img", { src: cache.institucionales || "marca/logos/franja_institucional-peq.png", alt: "CEPPB · FMBB · FCI · RSCE · San Fernando" })),
  );
}
