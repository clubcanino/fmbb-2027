import { t } from "../i18n.js";
import { el, bandera, nombrePais, fichaBinomio, titulo, etiquetaEstado, montar } from "../ui.js";
import { botonSeguir } from "./agenda.js";

function listaPaises(datos) {
  const cuenta = new Map();
  for (const b of datos.binomios) cuenta.set(b.pais, (cuenta.get(b.pais) || 0) + 1);
  return [...cuenta.entries()].map(([pais, n]) => ({ pais, n, nombre: nombrePais(pais) })).sort((a, b) => a.nombre.localeCompare(b.nombre));
}

function fichaCompleta(b, datos, raiz, repintar) {
  const disc = datos.disciplinas.find((d) => d.id === b.disciplinaId);
  const campos = new Map(datos.campos.map((c) => [c.id, c]));
  const salidas = datos.salidas.filter((s) => s.binomioId === b.id).sort((x, y) => (x.dia + x.horaPrevista).localeCompare(y.dia + y.horaPrevista));
  const calif = new Map(datos.calificaciones.map((c) => [c.salidaId, c]));
  const dato = (clave, valor) => el("div", { class: "fila" }, el("span", { class: "secundario-texto", style: { minWidth: "7rem" } }, t(clave)), el("span", { style: { fontWeight: 600 } }, valor));
  montar(raiz, 
    titulo(t("equipos.ficha"), `#/equipos/pais/${b.pais}`),
    el("div", { class: "tarjeta" },
      el("div", { style: { display: "flex", gap: "1rem", alignItems: "center" } },
        el("div", { style: { width: "84px", height: "84px", borderRadius: "50%", background: "var(--gris-claro)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2.2rem" } }, "🐕"),
        el("div", {}, el("h3", {}, bandera(b.pais), " ", b.guia), el("div", { class: "secundario-texto" }, b.perro)),
      ),
      dato("equipos.pais", nombrePais(b.pais)),
      dato("equipos.disciplina", `${disc?.nombre || ""}${b.categoria ? " · " + b.categoria : ""}`),
      dato("equipos.dorsal", String(b.dorsal)),
      dato("equipos.variedad", b.variedad || "—"),
      el("div", { style: { marginTop: "0.75rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" } }, botonSeguir("binomios", b.id, repintar), botonSeguir("paises", b.pais, repintar, t("agenda.seguirPais", { pais: nombrePais(b.pais) }))),
    ),
    el("h3", {}, t("equipos.salida")),
    el("div", { class: "tarjeta" }, salidas.length === 0 ? el("p", { class: "vacio" }, "—") : salidas.map((s) => el("div", { class: "fila" },
      el("span", { class: "hora" }, s.horaPrevista),
      el("div", { style: { flex: 1 } }, el("div", { class: "guia" }, s.dia, " · ", s.fase), el("div", { class: "secundario-texto" }, campos.get(s.campoId)?.nombre)),
      calif.has(s.id) ? el("span", { class: "etiqueta verde" }, t("equipos.resultado"), ": ", calif.get(s.id).total) : etiquetaEstado(s.estado),
    ))),
  );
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
      montar(raiz, el("h3", {}, d.nombre), el("div", { class: "tarjeta" }, lista.map((b) => el("a", { class: "fila", href: `#/equipos/${b.id}`, style: { textDecoration: "none", color: "inherit" } }, el("div", { style: { flex: 1 } }, fichaBinomio(b, { categoria: true })), "›"))));
    }
    return;
  }
  const b = params[0] && datos.binomios.find((x) => x.id === params[0]);
  if (b) return fichaCompleta(b, datos, raiz, repintar);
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
