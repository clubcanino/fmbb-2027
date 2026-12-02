import { t } from "../i18n.js";
import { el, bandera, montar } from "../ui.js";
import { clasificar } from "../clasificacion.js";
import { botonSeguir } from "./agenda.js";

export function pantallaResultados(raiz, ctx) {
  const { datos, params } = ctx;
  const repintar = () => { raiz.replaceChildren(); pantallaResultados(raiz, ctx); };
  const disc = datos.disciplinas.find((d) => d.id === params[0]) || datos.disciplinas[0];
  const categoria = disc.categorias.includes(params[1]) ? params[1] : null;
  const enlace = (d, c) => `#/resultados/${d}${c ? "/" + encodeURIComponent(c) : ""}`;
  const filas = clasificar(disc.id, categoria, datos);
  montar(raiz, 
    el("h2", {}, t("resultados.titulo")),
    el("div", { class: "chips" }, datos.disciplinas.map((d) => el("a", { class: `chip${d.id === disc.id ? " activo" : ""}`, href: enlace(d.id, null) }, d.nombre))),
    disc.categorias.length > 1 ? el("div", { class: "chips" },
      el("a", { class: `chip${categoria ? "" : " activo"}`, href: enlace(disc.id, null) }, t("resultados.todasCategorias")),
      disc.categorias.map((c) => el("a", { class: `chip${c === categoria ? " activo" : ""}`, href: enlace(disc.id, c) }, c)),
    ) : null,
    el("p", {}, botonSeguir("disciplinas", disc.id, repintar, t("agenda.seguirDisciplina", { disciplina: disc.nombre }))),
    el("div", { class: "provisional" }, t("resultados.provisional")),
    filas.length === 0 ? el("p", { class: "vacio" }, t("resultados.sinResultados")) :
    el("table", { class: "clasificacion" },
      el("thead", {}, el("tr", {}, el("th", {}, "#"), el("th", {}, t("equipos.dorsal")), el("th", {}, t("equipos.guia")), el("th", { class: "num" }, t("resultados.total")))),
      el("tbody", {}, filas.map((f) => el("tr", {},
        el("td", {}, el("span", { class: "puesto" }, f.puesto)),
        el("td", {}, el("span", { class: "dorsal" }, f.binomio.dorsal)),
        el("td", {}, el("a", { href: `#/equipos/${f.binomio.id}`, style: { textDecoration: "none", color: "inherit" } }, el("div", { class: "guia" }, bandera(f.binomio.pais), " ", f.binomio.guia), el("div", { class: "secundario-texto" }, f.binomio.perro, categoria ? "" : f.binomio.categoria ? ` · ${f.binomio.categoria}` : ""))),
        el("td", { class: "num" }, f.total),
      ))),
    ),
  );
}
