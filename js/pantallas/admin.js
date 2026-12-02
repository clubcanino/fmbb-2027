import { t } from "../i18n.js";
import { el, montar, titulo } from "../ui.js";
import { leerParticipantes, leerSorteo, hojaDesdeLibro } from "../importar/leer.js";
import { revisar, aplicarPlan, planAJson } from "../importar/revisar.js";
import { sesionActual, enviarEnlace, entrarConCodigo, salir, miPerfil, rpc, escucharSesion } from "../sesion.js";
import { seccionDesdeHash } from "../router.js";
import { CAMPEONATO_ACTUAL, SUPABASE_URL } from "../config.js";
import { pantallaCuentas } from "./admin-cuentas.js";
import { pantallaAvisos } from "./admin-avisos.js";

const estado = { participantes: null, sorteo: null, plan: null, pestana: "errores", fallo: {}, sesion: undefined, perfil: null, mensaje: "", publicando: false, correoEnlace: "" };
let escuchando = false;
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
  let libro;
  try { libro = X.read(await archivo.arrayBuffer(), { type: "array" }); } catch { throw new Error(t("admin.noExcel")); }
  const hoja = hojaDesdeLibro(libro, tipo === "participantes" ? "Participantes" : "Sorteo", X);
  if (!hoja.length) throw new Error(t("admin.vacio"));
  const r = tipo === "participantes" ? leerParticipantes(hoja, await cargarNombresPais()) : leerSorteo(hoja);
  return { nombre: archivo.name, ...r };
}

function selectorArchivo(tipo, ctx, repintar) {
  const input = el("input", { type: "file", accept: ".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const nombre = el("div", { class: "nombre" }, estado.fallo[tipo] || estado[tipo]?.nombre || "");
  input.addEventListener("change", async () => {
    const archivo = input.files[0];
    if (!archivo) return;
    nombre.textContent = t("admin.leyendo");
    try {
      estado[tipo] = await leerArchivo(archivo, tipo, ctx);
      delete estado.fallo[tipo];
    } catch (e) {
      console.warn(e);
      estado[tipo] = null; // el archivo anterior ya no vale: la revisión se rehace sin él
      estado.fallo[tipo] = `${e.message} (${archivo.name})`;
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

function describe(item, tipo, ctx) {
  const d = item.despues || item.antes;
  if (tipo === "binomios") return `${d.disciplinaId} · ${d.dorsal} · ${d.guia} · ${d.perro} (${d.pais})`;
  const campo = ctx.datos.campos.find((c) => c.id === d.campoId)?.nombre || d.campoId;
  const dorsal = d.dorsal ?? ctx.datos.binomios.find((b) => b.id === d.binomioId)?.dorsal ?? "";
  return `${d.disciplinaId} · ${t("equipos.dorsal")} ${dorsal} · ${d.fase || ""} · ${d.dia} ${d.horaPrevista} · ${campo} · #${d.orden}`;
}

function tablaPlan(plan, ctx) {
  const pest = estado.pestana;
  if (pest === "errores" || pest === "avisos") {
    const lista = plan[pest];
    return el("table", { class: "revision" },
      el("thead", {}, el("tr", {}, el("th", {}, t("admin.fila")), el("th", {}, t(`admin.${pest}`)))),
      el("tbody", {}, lista.length === 0 ? el("tr", {}, el("td", { colspan: 2, class: "vacio" }, "—")) :
        lista.map((e) => el("tr", {}, el("td", {}, `${t(`admin.${e.origen}`)} · ${e.fila}`), el("td", {}, e.mensaje)))),
    );
  }
  const filas = [];
  for (const tipo of ["binomios", "salidas"]) {
    for (const item of plan[tipo][pest]) {
      filas.push(el("tr", {},
        el("td", {}, t(`admin.${tipo}`)),
        el("td", {}, item.fila != null ? String(item.fila) : "—"),
        el("td", {}, item.campos ? el("span", { class: "antes" }, item.campos.map((c) => `${c}: ${item.antes[c] ?? "—"}`).join(" · ")) : null, describe(item, tipo, ctx),
          pest === "ausentes" && tipo === "salidas" && item.antes.estado !== "anulada" && estado.perfil?.rol === "admin"
            ? el("button", { class: "secundario", style: { minHeight: "36px", marginLeft: "0.5rem" }, onclick: () => anularSalida(ctx, repintar, item.antes) }, t("admin.anular")) : null),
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

async function publicar(ctx, repintar) {
  if (estado.publicando) return;
  estado.publicando = true;
  estado.mensaje = t("admin.publicando");
  repintar();
  let hecho = false;
  try {
    const r = await rpc("importar", { p_campeonato: CAMPEONATO_ACTUAL, p_json: planAJson(estado.plan) });
    estado.mensaje = t("admin.publicado", { creados: r.creados, cambiados: r.cambiados, iguales: r.iguales });
    estado.participantes = null; estado.sorteo = null; estado.plan = null;
    hecho = true;
  } catch (e) {
    estado.mensaje = t("admin.errorPublicar", { error: e.message });
  }
  estado.publicando = false;
  repintar();
  if (hecho) { try { await ctx.recargarDatos?.(); } catch (e) { console.warn("Publicado, pero no se pudieron recargar los datos:", e.message); } }
}

async function anularSalida(ctx, repintar, salida) {
  try { await rpc("admin_anula_salida", { p_salida: salida.id }); await ctx.recargarDatos?.(); recalcular(ctx); }
  catch (e) { estado.mensaje = t("admin.errorPublicar", { error: e.message }); }
  repintar();
}

function pantallaEntrada(raiz, repintar) {
  const estilo = { font: "inherit", minHeight: "44px", padding: "0 0.8rem", borderRadius: "10px", border: "1px solid var(--gris-claro)", width: "100%" };
  const correo = el("input", { type: "email", placeholder: t("admin.correo"), autocomplete: "email", value: estado.correoEnlace, style: estilo });
  const codigo = el("input", { type: "text", inputmode: "numeric", pattern: "[0-9]*", autocomplete: "one-time-code", placeholder: t("admin.codigo"), maxlength: 8, style: { ...estilo, letterSpacing: "0.2em", fontSize: "1.3rem" } });
  const aviso = el("p", { class: "secundario-texto" }, estado.mensaje || "");
  montar(raiz,
    titulo(t("admin.entrar"), "#/mas"),
    el("div", { class: "tarjeta" },
      el("form", { onsubmit: async (ev) => {
        ev.preventDefault();
        try { await enviarEnlace(correo.value.trim()); estado.correoEnlace = correo.value.trim(); estado.mensaje = t("admin.enlaceEnviado", { correo: estado.correoEnlace }); }
        catch (e) { estado.mensaje = `${t("comun.error")} (${e.message})`; }
        repintar();
      } }, correo, el("p", {}, el("button", { type: "submit" }, t("admin.enviarEnlace")))),
      aviso,
      estado.correoEnlace ? el("form", { onsubmit: async (ev) => {
        ev.preventDefault();
        try { await entrarConCodigo(estado.correoEnlace, codigo.value.trim()); estado.mensaje = ""; await cargarSesion(); location.hash = "#/admin"; }
        catch (e) { estado.mensaje = `${t("admin.codigoMal")} (${e.message})`; }
        repintar();
      } }, el("p", { class: "secundario-texto" }, t("admin.codigoAyuda")), codigo, el("p", {}, el("button", { type: "submit", class: "amarillo" }, t("admin.entrarConCodigo")))) : null,
    ),
  );
}

async function cargarSesion() {
  if (!SUPABASE_URL) { estado.sesion = null; return; }
  try {
    estado.sesion = await sesionActual();
    estado.perfil = estado.sesion ? await miPerfil().catch(() => null) : null;
  } catch (e) {
    console.error(e);
    estado.sesion = null;
    estado.mensaje = `${t("comun.error")} (${e.message})`;
  }
}

export function pantallaAdmin(raiz, ctx) {
  const repintar = () => { raiz.replaceChildren(); pantallaAdmin(raiz, ctx); };
  if (!escuchando) {
    escuchando = true;
    // Al cambiar la sesión (entrada, salida, token renovado) se actualiza el estado; solo se repinta si seguimos en administración
    escucharSesion(async () => { await cargarSesion(); if (seccionDesdeHash(location.hash) === "admin") ctx.repintar(); });
    const m = location.hash.match(/[#&]error_description=([^&]*)/);
    if (m) estado.mensaje = decodeURIComponent(m[1].replace(/\+/g, " "));
  }
  if (estado.sesion === undefined) {
    montar(raiz, el("p", { class: "cargando" }, t("comun.cargando")));
    cargarSesion().then(repintar);
    return;
  }
  if (!estado.sesion) return pantallaEntrada(raiz, repintar);
  if (ctx.params[0] === "cuentas") return pantallaCuentas(raiz, Object.assign(Object.create(ctx), { perfil: estado.perfil }));
  if (ctx.params[0] === "avisos") return pantallaAvisos(raiz, Object.assign(Object.create(ctx), { perfil: estado.perfil }));
  const plan = estado.plan;
  montar(raiz,
    titulo(t("admin.menu"), "#/mas"),
    el("div", { class: "chips" },
      el("a", { class: "chip activo", href: "#/admin/importar" }, t("admin.importar")),
      estado.perfil?.rol === "admin" ? el("a", { class: "chip", href: "#/admin/cuentas" }, t("admin.cuentas")) : null,
      estado.perfil && ["admin", "operador"].includes(estado.perfil.rol) ? el("a", { class: "chip", href: "#/pista" }, t("admin.pista")) : null,
      estado.perfil && ["admin", "comunicacion"].includes(estado.perfil.rol) ? el("a", { class: "chip", href: "#/admin/avisos" }, "📣 ", t("mas.avisos")) : null,
    ),
    el("div", { class: "secundario-texto", style: { display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" } },
      t("admin.sesion", { correo: estado.sesion.user.email, rol: estado.perfil?.rol || "—" }),
      el("button", { class: "secundario", style: { minHeight: "36px" }, onclick: async () => { await salir(); estado.sesion = null; estado.perfil = null; repintar(); } }, t("admin.salir")),
    ),
    !estado.perfil ? el("p", { class: "provisional" }, t("admin.pendiente", { correo: estado.sesion.user.email })) : null,
    el("p", { class: "secundario-texto" }, t("admin.ayuda")),
    el("div", { class: "tarjeta" }, selectorArchivo("participantes", ctx, repintar), selectorArchivo("sorteo", ctx, repintar)),
    plan ? [
      el("h3", {}, t("admin.revision")),
      plan.resumen.crear + plan.resumen.cambiar + plan.resumen.igual + plan.resumen.errores === 0 ? el("p", { class: "vacio" }, t("admin.nadaQueHacer")) : null,
      el("div", { class: "resumen" }, ["crear", "cambiar", "igual", "errores", "avisos", "ausentes"].map((k) => el("button", { class: `cifra ${k}${estado.pestana === k ? " activo" : ""}`, style: { border: estado.pestana === k ? "2px solid var(--oscuro)" : "2px solid transparent", minHeight: "0", borderRadius: "var(--radio)", padding: "0.6rem 0.4rem", background: "var(--blanco)", color: "inherit", fontWeight: "normal" }, onclick: () => { estado.pestana = k; repintar(); } }, el("b", {}, String(plan.resumen[k])), t(`admin.${k}`)))),
      estado.pestana === "ausentes" ? el("p", { class: "secundario-texto" }, t("admin.ausentesAyuda")) : null,
      tablaPlan(plan, ctx),
      el("div", { class: "acciones" },
        el("button", { disabled: estado.publicando || !(estado.perfil?.rol === "admin") || plan.resumen.crear + plan.resumen.cambiar === 0, title: estado.perfil?.rol === "admin" ? "" : t("admin.soloAdmin"), onclick: () => publicar(ctx, repintar) }, t("admin.publicar")),
        el("button", { class: "secundario", onclick: () => descargarJson(ctx), disabled: plan.resumen.crear + plan.resumen.cambiar === 0 }, t("admin.descargar")),
      ),
      plan.errores.length ? el("p", { class: "secundario-texto" }, t("admin.conErrores")) : null,
      estado.mensaje ? el("p", { class: "provisional" }, estado.mensaje) : null,
    ] : null,
  );
}
