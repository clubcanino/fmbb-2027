import { t, idiomaActual } from "../i18n.js";
import { el, titulo, formatoDia, montar } from "../ui.js";
import { cargarLugares, lugarPorNombre, botonesNavegacion } from "../navegacion.js";

function dias(datos) {
  const lista = new Set(datos.salidas.map((s) => s.dia).concat(datos.actividades.map((a) => a.dia)));
  return [...lista].sort();
}

function bloques(datos, dia, disciplinaId) {
  const porClave = new Map();
  for (const s of datos.salidas) {
    if (s.dia !== dia || (disciplinaId && s.disciplinaId !== disciplinaId)) continue;
    const clave = `${s.disciplinaId}|${s.campoId}|${s.fase}`;
    const b = porClave.get(clave) || { tipo: "salidas", disciplinaId: s.disciplinaId, campoId: s.campoId, fase: s.fase, inicio: s.horaPrevista, fin: s.horaPrevista, n: 0 };
    b.inicio = s.horaPrevista < b.inicio ? s.horaPrevista : b.inicio;
    b.fin = s.horaPrevista > b.fin ? s.horaPrevista : b.fin;
    b.n += 1;
    porClave.set(clave, b);
  }
  const lista = [...porClave.values()];
  if (!disciplinaId) for (const a of datos.actividades) if (a.dia === dia) lista.push({ tipo: "actividad", inicio: a.hora, fin: a.hora, actividad: a });
  return lista.sort((a, b) => a.inicio.localeCompare(b.inicio));
}

let lugaresListos = false;
export function pantallaHorarios(raiz, ctx) {
  const { datos } = ctx;
  if (!lugaresListos) cargarLugares().then(() => { lugaresListos = true; if (location.hash.startsWith("#/horarios")) ctx.repintar(); });
  const idioma = idiomaActual();
  const listaDias = dias(datos);
  const hoy = ctx.ahora().toISOString().slice(0, 10);
  const dia = listaDias.includes(ctx.params[0]) ? ctx.params[0] : (listaDias.includes(hoy) ? hoy : listaDias[0]);
  const disciplinaId = datos.disciplinas.some((d) => d.id === ctx.params[1]) ? ctx.params[1] : null;
  const campos = new Map(datos.campos.map((c) => [c.id, c]));
  const disciplinas = new Map(datos.disciplinas.map((d) => [d.id, d]));
  const enlace = (d, disc) => `#/horarios/${d}${disc ? "/" + disc : ""}`;

  montar(raiz, 
    el("h2", {}, t("horarios.titulo")),
    el("div", { class: "chips" }, listaDias.map((d) => el("a", { class: `chip${d === dia ? " activo" : ""}`, href: enlace(d, disciplinaId) }, formatoDia(d, idioma)))),
    el("div", { class: "chips" },
      el("a", { class: `chip${disciplinaId ? "" : " activo"}`, href: enlace(dia, null) }, t("horarios.todas")),
      datos.disciplinas.map((d) => el("a", { class: `chip${d.id === disciplinaId ? " activo" : ""}`, href: enlace(dia, d.id) }, d.nombre)),
    ),
    el("div", { class: "tarjeta" }, bloques(datos, dia, disciplinaId).map((b) => b.tipo === "actividad"
      ? el("div", { class: "fila" }, el("span", { class: "hora" }, b.inicio), el("div", { style: { flex: 1 } }, el("div", { class: "guia" }, b.actividad.nombre), el("div", { class: "secundario-texto" }, b.actividad.lugar), (() => { const l = lugarPorNombre(b.actividad.lugar); return l ? el("div", { style: { marginTop: "0.3rem" } }, botonesNavegacion(l.lat, l.lng, typeof l.nombre === "object" ? (l.nombre[idioma] || l.nombre.es) : l.nombre)) : null; })()), el("span", { class: "etiqueta amarilla" }, t("horarios.actividades")))
      : el("a", { class: "fila", href: `#/ahora/${b.campoId}`, style: { textDecoration: "none", color: "inherit" } },
          el("span", { class: "hora" }, b.inicio),
          el("div", { style: { flex: 1 } },
            el("div", { class: "guia" }, disciplinas.get(b.disciplinaId)?.nombre, " · ", b.fase),
            el("div", { class: "secundario-texto" }, campos.get(b.campoId)?.nombre, " · ", t("horarios.de", { inicio: b.inicio, fin: b.fin }), " · ", t("horarios.salidas", { n: b.n })),
          ),
        ))),
  );
}
