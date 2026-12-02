import { t } from "../i18n.js";
import { el, montar, titulo } from "../ui.js";
import { leerParticipantes, leerSorteo, hojaDesdeLibro } from "../importar/leer.js";
import { revisar, aplicarPlan } from "../importar/revisar.js";

const estado = { participantes: null, sorteo: null, plan: null, pestana: "errores" };
let XLSX = null;
let nombresPais = null;

/** Los nombres de país en español (idiomas/es.json) son los que aceptan las plantillas. */
async function cargarNombresPais() {
  if (nombresPais) return nombresPais;
  const r = await fetch("idiomas/es.json");
  nombresPais = (await r.json()).pais;
  return nombresPais;
}

async function cargarXlsx() {
  if (XLSX) return XLSX;
  await import("../../vendor/xlsx.full.min.js");
  XLSX = globalThis.XLSX;
  return XLSX;
}

async function leerArchivo(archivo, tipo, ctx) {
  const X = await cargarXlsx();
  const libro = X.read(await archivo.arrayBuffer(), { type: "array" });
  const hoja = hojaDesdeLibro(libro, tipo === "participantes" ? "Participantes" : "Sorteo", X);
  if (!hoja.length) throw new Error(t("admin.vacio"));
  const r = tipo === "participantes" ? leerParticipantes(hoja, await cargarNombresPais()) : leerSorteo(hoja);
  return { nombre: archivo.name, ...r };
}

function selectorArchivo(tipo, ctx, repintar) {
  const input = el("input", { type: "file", accept: ".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const nombre = el("div", { class: "nombre" }, estado[tipo]?.nombre || "");
  input.addEventListener("change", async () => {
    const archivo = input.files[0];
    if (!archivo) return;
    nombre.textContent = t("admin.leyendo");
    try {
      estado[tipo] = await leerArchivo(archivo, tipo, ctx);
    } catch (e) {
      console.warn(e);
      estado[tipo] = null;
      nombre.textContent = `${t("admin.noExcel")} (${archivo.name})`;
      return;
    }
    recalcular(ctx);
    repintar();
  });
  return el("div", { class: "admin-archivo" },
    el("div", { class: "guia" }, t(`admin.${tipo}`)),
    el("label", { class: "boton secundario", style: { alignSelf: "flex-start" } }, "📄 ", t("admin.elegir"), input),
    nombre,
  );
}

function recalcular(ctx) {
  const p = estado.participantes;
  const s = estado.sorteo;
  if (!p && !s) { estado.plan = null; return; }
  const excel = {
    participantes: p ? p.filas : [],
    sorteo: s ? s.filas : [],
    erroresLectura: { participantes: p ? p.errores : [], sorteo: s ? s.errores : [] },
  };
  // Sin plantilla de participantes, las salidas de dorsales ya existentes se revisan igual.
  estado.plan = revisar(excel, ctx.datos);
  if (estado.plan.errores.length === 0 && estado.pestana === "errores") estado.pestana = "crear";
}

function describe(item, tipo) {
  const d = item.despues || item.antes;
  if (tipo === "binomios") return `${d.disciplinaId} · ${d.dorsal} · ${d.guia} · ${d.perro} (${d.pais})`;
  return `${d.disciplinaId} · ${t("equipos.dorsal")} ${d.dorsal ?? ""} · ${d.fase || ""} · ${d.dia} ${d.horaPrevista} · ${d.campoId} · #${d.orden}`;
}

function tablaPlan(plan) {
  const pest = estado.pestana;
  if (pest === "errores") {
    return el("table", { class: "revision" },
      el("thead", {}, el("tr", {}, el("th", {}, t("admin.fila")), el("th", {}, t("admin.errores")))),
      el("tbody", {}, plan.errores.length === 0 ? el("tr", {}, el("td", { colspan: 2, class: "vacio" }, "—")) :
        plan.errores.map((e) => el("tr", {}, el("td", {}, `${t(`admin.${e.origen}`)} · ${e.fila}`), el("td", {}, e.mensaje)))),
    );
  }
  const filas = [];
  for (const tipo of ["binomios", "salidas"]) {
    for (const item of plan[tipo][pest]) {
      filas.push(el("tr", {},
        el("td", {}, t(`admin.${tipo}`)),
        el("td", {}, String(item.fila)),
        el("td", {}, item.campos ? el("span", { class: "antes" }, item.campos.map((c) => `${c}: ${item.antes[c] ?? "—"}`).join(" · ")) : null, describe(item, tipo)),
      ));
    }
  }
  return el("table", { class: "revision" },
    el("thead", {}, el("tr", {}, el("th", {}, ""), el("th", {}, t("admin.fila")), el("th", {}, t(`admin.${pest}`)))),
    el("tbody", {}, filas.length ? filas : el("tr", {}, el("td", { colspan: 3, class: "vacio" }, "—"))),
  );
}

function descargarJson(ctx) {
  const datos = aplicarPlan(estado.plan, ctx.datos);
  const blob = new Blob([JSON.stringify(datos, null, 1)], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: `${ctx.datos.campeonato.id || "campeonato"}.json` });
  document.body.append(a); a.click(); a.remove();
}

export function pantallaAdmin(raiz, ctx) {
  const repintar = () => { raiz.replaceChildren(); pantallaAdmin(raiz, ctx); };
  const plan = estado.plan;
  montar(raiz,
    titulo(t("admin.importar"), "#/mas"),
    el("p", { class: "secundario-texto" }, t("admin.ayuda")),
    el("div", { class: "tarjeta" }, selectorArchivo("participantes", ctx, repintar), selectorArchivo("sorteo", ctx, repintar)),
    plan ? [
      el("h3", {}, t("admin.revision")),
      el("div", { class: "resumen" }, ["crear", "cambiar", "igual", "errores"].map((k) => el("button", { class: `cifra ${k}${estado.pestana === k ? " activo" : ""}`, style: { border: estado.pestana === k ? "2px solid var(--oscuro)" : "2px solid transparent", minHeight: "0", borderRadius: "var(--radio)", padding: "0.6rem 0.4rem", background: "var(--blanco)", color: "inherit", fontWeight: "normal" }, onclick: () => { estado.pestana = k; repintar(); } }, el("b", {}, String(plan.resumen[k])), t(`admin.${k}`)))),
      tablaPlan(plan),
      el("div", { class: "acciones" },
        el("button", { disabled: true, title: t("comun.proximamente") }, t("admin.publicar")),
        el("button", { class: "secundario", onclick: () => descargarJson(ctx), disabled: plan.errores.length > 0 && plan.resumen.crear + plan.resumen.cambiar === 0 }, t("admin.descargar")),
      ),
      el("p", { class: "secundario-texto" }, t("comun.proximamente")),
    ] : null,
  );
}
