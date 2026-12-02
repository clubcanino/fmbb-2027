// Cuentas de la organización (#/admin/cuentas). Solo el administrador. Todo pasa por admin_perfil() en la base de datos.
import { t } from "../i18n.js";
import { el, montar, titulo, bandera, nombrePais } from "../ui.js";
import { rpc } from "../sesion.js";
import { cliente } from "../supabase.js";
import { CAMPEONATO_ACTUAL } from "../config.js";
import { seccionDesdeHash } from "../router.js";

const ROLES = ["admin", "operador", "comunicacion", "jefe_equipo"];
const etiquetaRol = (r) => t({ admin: "admin.rolAdmin", operador: "admin.rolOperador", comunicacion: "admin.rolComunicacion", jefe_equipo: "admin.rolJefe" }[r] || "admin.rol");
const estilo = { font: "inherit", minHeight: "44px", padding: "0 0.8rem", borderRadius: "10px", border: "1px solid var(--gris-claro)", width: "100%", background: "var(--blanco)" };

async function listar() {
  const sb = await cliente();
  const { data, error } = await sb.from("perfil").select("id, correo, nombre, rol, pais, disciplinas, aceptado, user_id, campeonato_id").order("rol").order("correo");
  if (error) throw new Error(error.message);
  return data;
}

function formulario(ctx, repintar, estado) {
  const correo = el("input", { type: "email", placeholder: t("admin.correo"), autocomplete: "off", style: estilo });
  const rol = el("select", { style: estilo }, ROLES.map((r) => el("option", { value: r }, etiquetaRol(r))));
  const pais = el("input", { type: "text", placeholder: "ES, FR, DE…", maxlength: 2, style: { ...estilo, textTransform: "uppercase" } });
  const disciplinas = el("div", { style: { display: "flex", gap: "0.5rem", flexWrap: "wrap" } }, ctx.datos.disciplinas.map((d) => el("label", { class: "chip" }, el("input", { type: "checkbox", value: d.id }), " ", d.nombre)));
  return el("form", { class: "tarjeta", onsubmit: async (ev) => {
    ev.preventDefault();
    const elegidas = [...disciplinas.querySelectorAll("input:checked")].map((i) => i.value);
    try {
      await rpc("admin_perfil", { p_correo: correo.value.trim(), p_rol: rol.value, p_pais: rol.value === "jefe_equipo" ? pais.value.trim().toUpperCase() : null, p_disciplinas: elegidas, p_aceptado: true, p_campeonato: rol.value === "admin" ? null : CAMPEONATO_ACTUAL });
      estado.mensaje = t("admin.guardada", { correo: correo.value.trim() });
    } catch (e) { estado.mensaje = `${t("comun.error")} (${e.message})`; }
    repintar();
  } },
    el("h3", {}, t("admin.nuevaCuenta")),
    el("p", { class: "secundario-texto" }, t("admin.ayudaCuentas")),
    el("p", {}, correo),
    el("p", {}, el("div", { class: "secundario-texto" }, t("admin.rol")), rol),
    el("p", {}, el("div", { class: "secundario-texto" }, t("admin.pais")), pais),
    el("p", {}, el("div", { class: "secundario-texto" }, t("admin.disciplinas")), disciplinas),
    el("p", {}, el("button", { type: "submit" }, t("admin.guardar"))),
  );
}

function fila(p, repintar, estado, ctx) {
  const esMia = ctx.perfil?.correo === p.correo;
  const clave = `aceptada:${p.id}`;
  const cambiarAceptada = async (aceptado) => {
    if (!aceptado && estado.confirmando !== clave) { estado.confirmando = clave; repintar(); return; }
    estado.confirmando = null;
    try { await rpc("admin_perfil", { p_correo: p.correo, p_rol: p.rol, p_pais: p.pais, p_disciplinas: p.disciplinas, p_aceptado: aceptado, p_campeonato: p.campeonato_id }); }
    catch (e) { estado.mensaje = `${t("comun.error")} (${e.message})`; }
    repintar();
  };
  return el("div", { class: "fila" },
    el("div", { style: { flex: 1 } },
      el("div", { class: "guia" }, p.correo, p.user_id ? "" : el("span", { class: "etiqueta gris", style: { marginLeft: "0.4rem" } }, t("admin.sinEntrar"))),
      el("div", { class: "secundario-texto" }, etiquetaRol(p.rol), p.pais ? ` · ${bandera(p.pais)} ${nombrePais(p.pais)}` : "", p.disciplinas?.length ? ` · ${p.disciplinas.join(", ")}` : ""),
    ),
    esMia ? el("span", { class: "etiqueta gris" }, t("admin.tuCuenta")) :
    p.aceptado ? el("button", { class: `secundario${estado.confirmando === clave ? " confirmando" : ""}`, style: { minHeight: "36px", ...(estado.confirmando === clave ? { background: "var(--naranja)", color: "var(--blanco)" } : {}) }, onclick: () => cambiarAceptada(false) }, estado.confirmando === clave ? t("pista.confirmar") : t("admin.rechazar"))
               : el("button", { class: "amarillo", style: { minHeight: "36px" }, onclick: () => cambiarAceptada(true) }, t("admin.aceptar")),
  );
}

const estado = { mensaje: "", lista: null, confirmando: null };

export function pantallaCuentas(raiz, ctx) {
  const repintar = () => { estado.lista = null; raiz.replaceChildren(); pantallaCuentas(raiz, ctx); };
  const sigueAqui = () => seccionDesdeHash(location.hash) === "admin" && location.hash.includes("cuentas");
  if (ctx.perfil?.rol !== "admin") { montar(raiz, titulo(t("admin.cuentasTitulo"), "#/admin"), el("p", { class: "vacio" }, t("admin.soloAdmin"))); return; }
  if (!estado.lista) {
    montar(raiz, el("p", { class: "cargando" }, t("comun.cargando")));
    listar().then((l) => { estado.lista = l; if (!sigueAqui()) return; raiz.replaceChildren(); pantallaCuentas(raiz, ctx); })
      .catch((e) => { if (!sigueAqui()) return; raiz.replaceChildren(); montar(raiz, el("p", { class: "vacio" }, `${t("comun.error")} (${e.message})`)); });
    return;
  }
  const mensaje = estado.mensaje; estado.mensaje = "";
  const pendientes = estado.lista.filter((p) => !p.aceptado);
  const aceptadas = estado.lista.filter((p) => p.aceptado);
  montar(raiz,
    titulo(t("admin.cuentasTitulo"), "#/admin"),
    mensaje ? el("p", { class: "provisional" }, mensaje) : null,
    formulario(ctx, repintar, estado),
    pendientes.length ? [el("h3", {}, t("admin.pendientes")), el("div", { class: "tarjeta" }, pendientes.map((p) => fila(p, repintar, estado, ctx)))] : null,
    el("h3", {}, t("admin.cuentas")),
    el("div", { class: "tarjeta" }, aceptadas.length ? aceptadas.map((p) => fila(p, repintar, estado, ctx)) : el("p", { class: "vacio" }, t("admin.sinCuentas"))),
  );
}
