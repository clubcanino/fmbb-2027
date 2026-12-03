// Ficha pública de un participante (#/participante/<id>): foto, datos, sus horarios (con hora de presentación en los campos
// fuera del recinto, como el rastro de IGP), sus resultados, los puntos de encuentro y las ubicaciones de interés.
import { t, idiomaActual } from "../i18n.js";
import { el, montar, titulo, bandera, nombrePais, etiquetaEstado, formatoDia } from "../ui.js";
import { botonSeguir } from "./agenda.js";
import { clasificar, clasificarEquipos } from "../clasificacion.js";
import { botonesNavegacion, cargarLugares, lugarPorNombre, enlacesNavegacion } from "../navegacion.js";
import { texto } from "../texto.js";
import { estadoCampo, horaRealEstimada } from "../estado.js";
import { ICONO_SERVICIO } from "./ahora.js";
import { sesionActual, rpc } from "../sesion.js";
import { subirFoto } from "../foto.js";
import { SUPABASE_URL } from "../config.js";

const horaDe = (fecha) => new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" }).format(fecha);

export function avatar(b, tam = 84) {
  const base = { width: `${tam}px`, height: `${tam}px`, borderRadius: "50%", flex: "none", background: "var(--gris-claro)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: `${Math.round(tam / 2.4)}px`, overflow: "hidden" };
  if (b?.fotoUrl) return el("img", { src: b.fotoUrl, alt: b.guia, loading: "lazy", style: { ...base, objectFit: "cover" } });
  return el("div", { style: base }, "🐕");
}

/** Hora a la que el binomio debe presentarse (campos con antelación, p. ej. el rastro de IGP). */
export function horaPresentacion(salida, campo, retrasoMin = 0) {
  const min = Number(campo?.antelacionMin) || 0;
  if (!min) return null;
  return new Date(horaRealEstimada(salida, retrasoMin).getTime() - min * 60000);
}

const permisos = new Map(); // binomioId → true/false (quién puede cambiar la foto), para no preguntar en cada repintado
async function puedoEditar(binomioId) {
  if (!SUPABASE_URL) return false;
  if (permisos.has(binomioId)) return permisos.get(binomioId);
  const sesion = await sesionActual().catch(() => null);
  const puede = sesion ? await rpc("puede_editar_binomio", { p_binomio: binomioId }).catch(() => false) : false;
  permisos.set(binomioId, !!puede);
  return !!puede;
}
export function olvidarPermisos() { permisos.clear(); }

export function botonFoto(b, ctx, repintar) {
  const input = el("input", { type: "file", accept: "image/*", capture: "environment", style: { display: "none" } });
  const aviso = el("span", { class: "secundario-texto" });
  input.addEventListener("change", async () => {
    const archivo = input.files[0];
    if (!archivo) return;
    aviso.textContent = t("mi.subiendo");
    try { await subirFoto(b.id, archivo); aviso.textContent = t("mi.fotoSubida"); await ctx.recargarDatos?.(); repintar?.(); }
    catch (e) { aviso.textContent = `${t("comun.error")} (${e.message})`; }
  });
  return el("span", { style: { display: "inline-flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" } }, el("label", { class: "boton secundario", style: { minHeight: "40px", padding: "0 0.8rem", fontSize: "0.9rem" } }, "📷 ", t("mi.cambiarFoto"), input), aviso);
}

function seccionHorarios(b, datos, ctx, idioma) {
  const campos = new Map(datos.campos.map((c) => [c.id, c]));
  const salidas = datos.salidas.filter((s) => s.binomioId === b.id && s.estado !== "anulada").sort((x, y) => (x.dia + x.horaPrevista).localeCompare(y.dia + y.horaPrevista));
  const calif = new Map(datos.calificaciones.map((c) => [c.salidaId, c]));
  if (!salidas.length) return el("div", { class: "tarjeta" }, el("p", { class: "vacio" }, t("participante.sinSalidas")));
  return salidas.map((s) => {
    const campo = campos.get(s.campoId);
    const e = estadoCampo(s.campoId, datos, ctx.ahora(), s.dia);
    const presentarse = horaPresentacion(s, campo, e.retrasoMin);
    const estimada = s.estado === "pendiente" && e.retrasoMin ? horaDe(horaRealEstimada(s, e.retrasoMin, e)) : null;
    return el("div", { class: "tarjeta", style: presentarse ? { borderLeft: "6px solid var(--amarillo)" } : {} },
      el("div", { class: "fila" },
        el("span", { class: "hora" }, s.horaPrevista),
        el("div", { style: { flex: 1 } },
          el("div", { class: "guia" }, formatoDia(s.dia, idioma), " · ", t("participante.fase"), " ", s.fase, estimada ? ` · ${t("participante.estimada")} ${estimada}` : ""),
          el("div", { class: "secundario-texto" }, campo?.fuera ? "📍 " : "", el("a", { href: campo?.fuera ? null : `#/ahora/${s.campoId}` }, campo?.nombre || s.campoId), s.orden ? ` · #${s.orden}` : ""),
        ),
        calif.has(s.id) ? el("span", { class: "etiqueta verde" }, calif.get(s.id).total) : etiquetaEstado(s.estado),
      ),
      presentarse ? el("div", { style: { marginTop: "0.4rem" } },
        el("div", { class: "guia" }, "⏰ ", t("participante.presentarse", { hora: horaDe(presentarse), minutos: campo.antelacionMin })),
        campo.direccion ? el("div", { class: "secundario-texto" }, texto(campo.direccion)) : null,
        campo.lat != null ? el("div", { style: { marginTop: "0.3rem" } }, botonesNavegacion(campo.lat, campo.lng, campo.nombre)) : el("div", { class: "secundario-texto" }, t("participante.ubicacionPendiente")),
      ) : null,
    );
  });
}

function seccionResultados(b, datos) {
  const disc = datos.disciplinas.find((d) => d.id === b.disciplinaId);
  const individual = clasificar(b.disciplinaId, null, datos);
  const mia = individual.find((f) => f.binomio.id === b.id);
  const porCategoria = b.categoria ? clasificar(b.disciplinaId, b.categoria, datos).find((f) => f.binomio.id === b.id) : null;
  const equipos = clasificarEquipos(b.disciplinaId, null, datos);
  const miEquipo = equipos.find((e) => e.pais === b.pais);
  if (!mia) return el("div", { class: "tarjeta" }, el("p", { class: "vacio" }, t("equipos.sinResultado")));
  const fila = (k, v) => el("div", { class: "fila" }, el("span", { class: "secundario-texto", style: { flex: 1 } }, k), el("b", {}, v));
  return el("div", { class: "tarjeta" },
    Object.entries(mia.detalle).map(([fase, total]) => fila(`${t("participante.fase")} ${fase}`, total)),
    fila(t("resultados.total"), mia.total),
    fila(t("participante.puestoGeneral", { n: individual.length }), `${mia.puesto}.º`),
    porCategoria ? fila(`${t("resultados.puesto")} · ${b.categoria}`, `${porCategoria.puesto}.º`) : null,
    miEquipo ? fila(t("participante.puestoEquipo", { pais: nombrePais(b.pais) }), `${miEquipo.puesto}.º${miEquipo.completo ? "" : " · " + t("resultados.equipoIncompleto")}`) : null,
    el("div", { style: { marginTop: "0.5rem" } }, el("a", { class: "boton secundario", href: `#/resultados/${b.disciplinaId}`, style: { minHeight: "40px", padding: "0 0.8rem", fontSize: "0.9rem" } }, "🏆 ", disc?.nombre || "", " · ", t("premiaciones.verCompleta"))),
  );
}

function seccionEncuentros(datos, idioma) {
  const acts = [...(datos.actividades || [])].sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora));
  if (!acts.length) return el("div", { class: "tarjeta" }, el("p", { class: "vacio" }, "—"));
  return el("div", { class: "tarjeta" }, acts.map((a) => {
    const l = lugarPorNombre(a.lugar);
    return el("div", { class: "fila" }, el("span", { class: "hora" }, a.hora), el("div", { style: { flex: 1 } }, el("div", { class: "guia" }, a.nombre), el("div", { class: "secundario-texto" }, formatoDia(a.dia, idioma), " · ", a.lugar), l ? el("div", { style: { marginTop: "0.3rem" } }, botonesNavegacion(l.lat, l.lng, texto(l.nombre))) : null));
  }));
}

function seccionUbicaciones(b, datos) {
  const disc = datos.disciplinas.find((d) => d.id === b.disciplinaId);
  const miCampo = datos.campos.find((c) => c.id === disc?.campoId);
  const items = [];
  if (miCampo) items.push({ icono: "🏟️", nombre: `${miCampo.nombre}${disc && disc.nombre !== miCampo.nombre ? " · " + disc.nombre : ""}`, href: `#/ahora/${miCampo.id}`, lat: miCampo.lat, lng: miCampo.lng });
  for (const c of datos.campos.filter((c) => c.fuera)) items.push({ icono: "📍", nombre: c.nombre, lat: c.lat, lng: c.lng, direccion: c.direccion });
  const interes = { village: "#/oficina", premiaciones: "#/premiaciones", hotel: "#/alojamiento", apartamentos: "#/alojamiento", aparcamiento: null, caravanas: null, feria: "#/mas/feria", canicross: null, arco: null };
  for (const p of datos.puntos || []) if (p.tipo in interes) items.push({ icono: ICONO_SERVICIO[p.tipo] || "•", nombre: p.tipo === "village" ? t("oficina.titulo") : t(`servicio.${p.tipo}`), href: interes[p.tipo], lat: p.lat, lng: p.lng });
  return el("div", { class: "tarjeta" }, items.map((i) => el("div", { class: "fila" },
    el("span", { class: "servicio" }, i.icono),
    el("div", { style: { flex: 1 } }, i.href ? el("a", { class: "guia", href: i.href }, i.nombre) : el("div", { class: "guia" }, i.nombre), i.direccion ? el("div", { class: "secundario-texto" }, texto(i.direccion)) : null),
    i.lat != null ? el("a", { class: "boton secundario", href: enlacesNavegacion(i.lat, i.lng, i.nombre).google, target: "_blank", rel: "noopener", style: { minHeight: "36px", padding: "0 0.7rem", fontSize: "0.85rem" } }, "🗺 ", t("salud.mapa")) : null,
  )));
}

let lugaresListos = false;
export function pantallaParticipante(raiz, ctx) {
  const { datos, params } = ctx;
  const repintar = () => { raiz.replaceChildren(); pantallaParticipante(raiz, ctx); };
  const b = datos.binomios.find((x) => x.id === params[0]);
  if (!b) { montar(raiz, titulo(t("participante.titulo"), "#/equipos"), el("p", { class: "vacio" }, t("participante.noExiste"))); return; }
  if (!lugaresListos) cargarLugares().then(() => { lugaresListos = true; if (location.hash.startsWith("#/participante")) repintar(); });
  const idioma = idiomaActual();
  const disc = datos.disciplinas.find((d) => d.id === b.disciplinaId);
  const dato = (clave, valor) => el("div", { class: "fila" }, el("span", { class: "secundario-texto", style: { minWidth: "7rem" } }, t(clave)), el("span", { style: { fontWeight: 600 } }, valor));
  const zonaFoto = el("div", { style: { marginTop: "0.5rem" } });
  puedoEditar(b.id).then((puede) => { if (puede) zonaFoto.append(botonFoto(b, ctx, repintar)); });
  montar(raiz,
    titulo(t("participante.titulo"), `#/equipos/pais/${b.pais}`),
    el("div", { class: "tarjeta" },
      el("div", { style: { display: "flex", gap: "1rem", alignItems: "center" } },
        avatar(b, 96),
        el("div", {}, el("h3", {}, bandera(b.pais), " ", b.guia), el("div", { class: "secundario-texto" }, b.perro), el("div", { class: "secundario-texto" }, el("span", { class: "dorsal" }, b.dorsal), " ", disc?.nombre || "")),
      ),
      dato("equipos.pais", nombrePais(b.pais)),
      dato("equipos.disciplina", `${disc?.nombre || ""}${b.categoria ? " · " + b.categoria : ""}`),
      dato("equipos.variedad", b.variedad || "—"),
      el("div", { style: { marginTop: "0.75rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" } }, botonSeguir("binomios", b.id, repintar), botonSeguir("paises", b.pais, repintar, t("agenda.seguirPais", { pais: nombrePais(b.pais) }))),
      zonaFoto,
    ),
    el("h3", {}, "📅 ", t("participante.horarios")),
    seccionHorarios(b, datos, ctx, idioma),
    el("h3", {}, "🏆 ", t("participante.resultados")),
    seccionResultados(b, datos),
    el("h3", {}, "🤝 ", t("participante.encuentros")),
    seccionEncuentros(datos, idioma),
    el("h3", {}, "📍 ", t("participante.ubicaciones")),
    seccionUbicaciones(b, datos),
    el("p", { class: "secundario-texto", style: { marginTop: "1rem" } }, b.conCuenta ? t("participante.esTuyo") : t("participante.sinCuenta"), " ", el("a", { href: "#/mi" }, t("mi.titulo"), " ›")),
  );
}
