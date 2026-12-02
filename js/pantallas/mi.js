// «Mi perfil» (#/mi): el participante entra con el correo que dio la organización y ve sus binomios (foto, ficha);
// un jefe de equipo ve además los de su país; el administrador, cualquiera desde la ficha. Nadie aprueba nada: entrar con el correo activa la cuenta.
import { t } from "../i18n.js";
import { el, montar, titulo, bandera, nombrePais } from "../ui.js";
import { sesionActual, salir, rpc, escucharSesion } from "../sesion.js";
import { seccionDesdeHash } from "../router.js";
import { SUPABASE_URL } from "../config.js";
import { formularioEntrada } from "./entrada.js";
import { avatar, botonFoto, olvidarPermisos } from "./participante.js";

const estado = { sesion: undefined, mios: null, mensaje: "", correoEnlace: "" };
let escuchando = false;

async function cargar() {
  if (!SUPABASE_URL) { estado.sesion = null; return; }
  try {
    estado.sesion = await sesionActual();
    estado.mios = estado.sesion ? await rpc("mis_binomios") : null;
  } catch (e) { console.error(e); estado.sesion = null; estado.mensaje = `${t("comun.error")} (${e.message})`; }
}

function tarjetaBinomio(b, ctx, repintar) {
  const disc = ctx.datos.disciplinas.find((d) => d.id === b.disciplinaId);
  return el("div", { class: "tarjeta" },
    el("div", { style: { display: "flex", gap: "1rem", alignItems: "center" } },
      avatar(b, 72),
      el("div", { style: { flex: 1 } },
        el("div", { class: "guia" }, bandera(b.pais), " ", b.guia),
        el("div", { class: "secundario-texto" }, b.perro, " · ", el("span", { class: "dorsal" }, b.dorsal), " ", disc?.nombre || b.disciplinaId, b.campeonatoId !== ctx.datos.campeonato?.id ? ` · ${b.campeonatoId}` : ""),
        el("div", { style: { marginTop: "0.4rem", display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" } },
          botonFoto(b, ctx, async () => { await cargar(); repintar(); }),
          el("a", { class: "boton secundario", href: `#/participante/${b.id}`, style: { minHeight: "40px", padding: "0 0.8rem", fontSize: "0.9rem" } }, t("participante.verFicha"), " ›"),
        ),
      ),
    ),
  );
}

export function pantallaMi(raiz, ctx) {
  const repintar = () => { raiz.replaceChildren(); pantallaMi(raiz, ctx); };
  if (!escuchando) {
    escuchando = true;
    escucharSesion(async () => { olvidarPermisos(); await cargar(); if (seccionDesdeHash(location.hash) === "mi") ctx.repintar(); });
  }
  if (estado.sesion === undefined) { montar(raiz, el("p", { class: "cargando" }, t("comun.cargando"))); cargar().then(repintar); return; }
  if (!estado.sesion) return formularioEntrada(raiz, { estado, repintar, encabezado: t("mi.titulo"), ayuda: t("mi.ayudaEntrar"), alEntrar: async () => { olvidarPermisos(); await cargar(); } });
  const m = estado.mios || { propios: [], equipo: [] };
  montar(raiz,
    titulo(t("mi.titulo"), "#/mas"),
    el("div", { class: "secundario-texto", style: { display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" } },
      estado.sesion.user.email, m.rol ? el("span", { class: "etiqueta gris" }, t(`admin.rol${{ admin: "Admin", operador: "Operador", comunicacion: "Comunicacion", jefe_equipo: "Jefe" }[m.rol] || "Operador"}`)) : null,
      el("button", { class: "secundario", style: { minHeight: "36px" }, onclick: async () => { await salir(); olvidarPermisos(); estado.sesion = null; estado.mios = null; repintar(); } }, t("admin.salir")),
    ),
    estado.mensaje ? el("p", { class: "provisional" }, estado.mensaje) : null,
    el("h3", {}, "🐕 ", t("mi.misBinomios")),
    m.propios.length ? m.propios.map((b) => tarjetaBinomio(b, ctx, repintar)) : el("div", { class: "tarjeta" }, el("p", { class: "vacio" }, t("mi.sinBinomios"))),
    m.rol === "jefe_equipo" ? [el("h3", {}, bandera(m.pais), " ", t("mi.miEquipo", { pais: nombrePais(m.pais) })), m.equipo.length ? m.equipo.map((b) => tarjetaBinomio(b, ctx, repintar)) : el("div", { class: "tarjeta" }, el("p", { class: "vacio" }, t("equipos.sinEquipos")))] : null,
    m.rol === "admin" ? el("p", { class: "secundario-texto" }, t("mi.adminAyuda"), " ", el("a", { href: "#/equipos" }, t("equipos.titulo"), " ›")) : null,
    m.rol ? el("p", {}, el("a", { class: "boton secundario", href: "#/admin" }, "🔑 ", t("mas.administracion"))) : null,
  );
}
