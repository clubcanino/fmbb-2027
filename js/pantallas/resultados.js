import { t } from "../i18n.js";
import { el, bandera, montar, nombrePais } from "../ui.js";
import { clasificar, clasificarEquipos } from "../clasificacion.js";
import { botonSeguir } from "./agenda.js";

export function pantallaResultados(raiz, ctx) {
  const { datos, params } = ctx;
  const repintar = () => { raiz.replaceChildren(); pantallaResultados(raiz, ctx); };
  const disc = datos.disciplinas.find((d) => d.id === params[0]) || datos.disciplinas[0];
  const porEquipos = params[1] === "equipos" || params[2] === "equipos";
  const categoria = disc.categorias.includes(params[1]) ? params[1] : null;
  const enlace = (d, c, eq = porEquipos) => `#/resultados/${d}${c ? "/" + encodeURIComponent(c) : ""}${eq ? "/equipos" : ""}`;
  const filas = clasificar(disc.id, categoria, datos);
  const equipos = porEquipos ? clasificarEquipos(disc.id, categoria, datos) : [];
  montar(raiz, 
    el("h2", {}, t("resultados.titulo")),
    el("div", { class: "chips" }, datos.disciplinas.map((d) => el("a", { class: `chip${d.id === disc.id ? " activo" : ""}`, href: enlace(d.id, null) }, d.nombre))),
    disc.categorias.length > 1 ? el("div", { class: "chips" },
      el("a", { class: `chip${categoria ? "" : " activo"}`, href: enlace(disc.id, null) }, t("resultados.todasCategorias")),
      disc.categorias.map((c) => el("a", { class: `chip${c === categoria ? " activo" : ""}`, href: enlace(disc.id, c) }, c)),
    ) : null,
    el("div", { class: "chips" },
      el("a", { class: `chip${porEquipos ? "" : " activo"}`, href: enlace(disc.id, categoria, false) }, t("resultados.individual")),
      el("a", { class: `chip${porEquipos ? " activo" : ""}`, href: enlace(disc.id, categoria, true) }, t("resultados.porEquipos")),
    ),
    el("p", {}, botonSeguir("disciplinas", disc.id, repintar, t("agenda.seguirDisciplina", { disciplina: disc.nombre }))),
    el("div", { class: "provisional" }, t("resultados.provisional")),
    porEquipos ? [
      el("p", { class: "secundario-texto" }, t("resultados.equiposAyuda", { n: Number(disc.equipoCuentan) || 3 })),
      equipos.length === 0 ? el("p", { class: "vacio" }, t("resultados.sinResultados")) :
      el("table", { class: "clasificacion" },
        el("thead", {}, el("tr", {}, el("th", {}, "#"), el("th", {}, t("equipos.pais")), el("th", {}, t("resultados.cuentan")), el("th", { class: "num" }, t("resultados.total")))),
        el("tbody", {}, equipos.map((e) => el("tr", {},
          el("td", {}, el("span", { class: "puesto" }, e.puesto)),
          el("td", {}, el("a", { href: `#/equipos/pais/${e.pais}`, style: { textDecoration: "none", color: "inherit" } }, el("div", { class: "guia" }, bandera(e.pais), " ", nombrePais(e.pais)), !e.completo ? el("div", { class: "secundario-texto" }, t("resultados.equipoIncompleto")) : null)),
          el("td", {}, e.cuentan.map((f) => el("div", { class: "secundario-texto" }, el("span", { class: "dorsal" }, f.binomio.dorsal), " ", f.binomio.guia, " · ", f.total))),
          el("td", { class: "num" }, e.total),
        ))),
      ),
    ] :
    filas.length === 0 ? el("p", { class: "vacio" }, t("resultados.sinResultados")) :
    el("table", { class: "clasificacion" },
      el("thead", {}, el("tr", {}, el("th", {}, "#"), el("th", {}, t("equipos.dorsal")), el("th", {}, t("equipos.guia")), el("th", { class: "num" }, t("resultados.total")))),
      el("tbody", {}, filas.map((f) => el("tr", {},
        el("td", {}, el("span", { class: "puesto" }, f.puesto)),
        el("td", {}, el("span", { class: "dorsal" }, f.binomio.dorsal)),
        el("td", {}, el("a", { href: `#/participante/${f.binomio.id}`, style: { textDecoration: "none", color: "inherit" } }, el("div", { class: "guia" }, bandera(f.binomio.pais), " ", f.binomio.guia), el("div", { class: "secundario-texto" }, f.binomio.perro, categoria ? "" : f.binomio.categoria ? ` · ${f.binomio.categoria}` : ""))),
        el("td", { class: "num" }, f.total),
      ))),
    ),
  );
}
