import { t } from "../i18n.js";
import { el, bandera, nombrePais, fichaBinomio, titulo, montar } from "../ui.js";
import { botonSeguir } from "./agenda.js";

function listaPaises(datos) {
  const cuenta = new Map();
  for (const b of datos.binomios) cuenta.set(b.pais, (cuenta.get(b.pais) || 0) + 1);
  return [...cuenta.entries()].map(([pais, n]) => ({ pais, n, nombre: nombrePais(pais) })).sort((a, b) => a.nombre.localeCompare(b.nombre));
}

export function pantallaEquipos(raiz, ctx) {
  const { datos, params } = ctx;
  const repintar = () => { raiz.replaceChildren(); pantallaEquipos(raiz, ctx); };
  if (params[0] === "pais" && params[1]) {
    const pais = params[1].toUpperCase();
    const bs = datos.binomios.filter((b) => b.pais === pais);
    montar(raiz, titulo(`${bandera(pais)} ${nombrePais(pais)}`, "#/equipos"), el("p", {}, botonSeguir("paises", pais, repintar, t("agenda.seguirPais", { pais: nombrePais(pais) }))));
    for (const d of datos.disciplinas) {
      const lista = bs.filter((b) => b.disciplinaId === d.id).sort((a, b) => a.dorsal - b.dorsal);
      if (!lista.length) continue;
      montar(raiz, el("h3", {}, d.nombre), el("div", { class: "tarjeta" }, lista.map((b) => el("a", { class: "fila", href: `#/participante/${b.id}`, style: { textDecoration: "none", color: "inherit" } }, el("div", { style: { flex: 1 } }, fichaBinomio(b, { categoria: true, foto: true })), "›"))));
    }
    return;
  }
  const b = params[0] && datos.binomios.find((x) => x.id === params[0]);
  if (b) { location.replace(`#/participante/${b.id}`); return; }
  montar(raiz, 
    el("h2", {}, t("equipos.titulo")),
    el("div", { class: "secundario-texto" }, t("equipos.porPais")),
    datos.binomios.length === 0 ? el("p", { class: "vacio" }, t("equipos.sinEquipos")) : null,
    el("div", { class: "tarjeta" }, listaPaises(datos).map((p) => el("a", { class: "fila", href: `#/equipos/pais/${p.pais}`, style: { textDecoration: "none", color: "inherit" } },
      el("span", { class: "bandera" }, bandera(p.pais)),
      el("div", { style: { flex: 1 } }, el("div", { class: "guia" }, p.nombre), el("div", { class: "secundario-texto" }, p.n === 1 ? t("equipos.binomio") : t("equipos.binomios", { n: p.n }))),
      "›"))),
  );
}
