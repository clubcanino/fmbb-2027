import { t, idiomaActual } from "../i18n.js";
import { el, fichaBinomio, etiquetaEstado, titulo, horaCorta, montar } from "../ui.js";
import { estadoCampo, ordenDelDia, horaRealEstimada } from "../estado.js";
import { botonPosicion } from "../posicion.js";
import { enlaceGoogleMaps } from "../geo.js";
import { avisoAgenda } from "./agenda.js";
import { hacerAmpliable } from "../zoom.js";
import { tarjetaCeremonia } from "./ceremonia.js";
import { botonesNavegacion } from "../navegacion.js";
import { texto } from "../texto.js";

function textoRetraso(e) {
  if (e.sinActividad) return t("ahora.sinActividad");
  if (!e.enPista && !e.siguiente) return t("ahora.terminadoHoy");
  return e.retrasoMin > 0 ? t("ahora.retraso", { n: e.retrasoMin }) : t("ahora.sinRetraso");
}

function disciplinaDeCampo(campo, datos, e) {
  const salida = e.enPista || e.siguiente;
  const id = salida ? salida.disciplinaId : datos.disciplinas.find((d) => d.campoId === campo.id)?.id;
  return datos.disciplinas.find((d) => d.id === id) || null;
}

// Las coordenadas de los campos están en % del plano deportivo (60 % izquierdo); sobre el plano completo se multiplican por 0,6
export const FACTOR_DEPORTIVO = 0.6;

export function marcoPlano(dibujo) {
  const marco = el("div", { class: "plano-marco" }, dibujo);
  hacerAmpliable(marco, dibujo, { textos: { ampliar: t("ahora.zoomAmpliar"), reducir: t("ahora.zoomReducir"), entero: t("ahora.zoomEntero") } });
  return marco;
}

const ICONO_DISCIPLINA = { IGP: "🛡️", Mondioring: "🦺", Agility: "🐕", Belleza: "🎀", Obediencia: "🎯", Canicross: "🏃" };
export const ICONO_SERVICIO = { secretaria: "📋", oficina: "🪪", veterinario: "🩺", aparcamiento: "🅿️", paseo: "🐾", aseos: "🚻", restauracion: "🍽️", feria: "🎪", encuentro: "📍", canicross: "🏃", hotel: "🏨", apartamentos: "🏢", village: "🪪", premiaciones: "🏆", caravanas: "🚐", arco: "🏁" };

/** Campos fuera del recinto (p. ej. el rastro de la fase A de IGP): sin burbuja en el plano; ubicación y aviso de presentación. */
function tarjetaFuera(campos) {
  return el("div", { class: "tarjeta", style: { borderLeft: "6px solid var(--amarillo)" } },
    el("h3", {}, "📍 ", t("ahora.fueraRecinto")),
    campos.map((c) => el("div", { style: { marginTop: "0.4rem" } },
      el("div", { class: "guia" }, c.nombre, c.antelacionMin ? ` · ${t("ahora.antelacion", { minutos: c.antelacionMin })}` : ""),
      c.direccion ? el("div", { class: "secundario-texto" }, texto(c.direccion)) : null,
      c.lat != null ? el("div", { style: { marginTop: "0.3rem" } }, botonesNavegacion(c.lat, c.lng, c.nombre)) : el("div", { class: "secundario-texto" }, t("participante.ubicacionPendiente")),
      el("a", { href: `#/ahora/${c.id}`, class: "secundario-texto" }, t("ahora.ordenSalida"), " ›"),
    )),
  );
}

export function plano(datos, estados, campoActivo) {
  return el("div", { class: "plano" },
    el("img", { src: "assets/plano.jpg", alt: datos.campeonato.sede, width: 1600, height: 828 }),
    datos.campos.filter((c) => !c.fuera).map((c) => {
      const e = estados.get(c.id);
      const disc = disciplinaDeCampo(c, datos, e);
      const destino = c.id === "estructura" ? "#/premiaciones" : `#/ahora/${c.id}`;
      const icono = c.id === "estructura" ? "🏆" : (disc && ICONO_DISCIPLINA[disc.tipo]) || "📍";
      return el("a", { class: `burbuja${c.id === campoActivo ? " activa" : ""}${e.enPista ? " enpista" : ""}`, href: destino, style: { left: `${c.x * FACTOR_DEPORTIVO}%`, top: `${c.y}%` }, title: c.nombre },
        el("span", { class: "servicio" }, icono, e.enPista ? el("span", { class: "insignia" }, e.enPista.binomio?.dorsal ?? "") : null),
        el("span", { class: "burbuja-nombre" }, disc ? disc.nombre : c.nombre),
      );
    }),
    (datos.puntos || []).filter((p) => p.tipo !== "premiaciones").map((p) => {
      const esVillage = p.tipo === "village";
      const href = esVillage ? "#/oficina" : p.tipo === "canicross" ? "#/resultados/canicross" : p.lat != null ? enlaceGoogleMaps(p.lat, p.lng) : "#/mas";
      const externo = !href.startsWith("#");
      return el("a", { class: "burbuja", href, target: externo ? "_blank" : null, rel: externo ? "noopener" : null, style: { left: `${p.x}%`, top: `${p.y}%` }, title: p.nombre },
        el("span", { class: "servicio" }, ICONO_SERVICIO[p.tipo] || "•"),
        el("span", { class: "burbuja-nombre" }, esVillage ? t("oficina.titulo") : t(`servicio.${p.tipo}`)));
    }),
  );
}

function tarjetaCampo(c, e, datos) {
  const disc = disciplinaDeCampo(c, datos, e);
  const idioma = idiomaActual();
  return el("div", { class: "tarjeta" },
    el("div", { class: "cabecera" },
      el("h3", {}, c.nombre, disc && disc.nombre !== c.nombre ? ` · ${disc.nombre}` : ""),
      el("span", { class: `etiqueta ${e.retrasoMin > 0 ? "naranja" : "verde"}${e.sinActividad ? " gris" : ""}` }, textoRetraso(e)),
    ),
    e.estimado && !e.sinActividad ? el("div", { class: "secundario-texto" }, t("ahora.estimado")) : null,
    e.enPista ? el("div", {}, el("div", { class: "secundario-texto" }, t("ahora.enPista")), fichaBinomio(e.enPista.binomio)) : null,
    e.siguiente ? el("div", {},
      el("div", { class: "secundario-texto" }, t("ahora.siguiente"), " · ", t("ahora.previsto", { hora: horaCorta(horaRealEstimada(e.siguiente, e.retrasoMin), idioma) })),
      fichaBinomio(e.siguiente.binomio),
    ) : null,
    el("div", { style: { display: "flex", gap: "0.5rem", marginTop: "0.6rem", flexWrap: "wrap" } },
      el("a", { class: "boton secundario", href: `#/ahora/${c.id}` }, t("ahora.ordenSalida")),
      disc ? el("a", { class: "boton amarillo", href: `#/resultados/${disc.id}` }, "🏆 ", t("campo.clasificacion")) : null,
      c.videoUrl ? el("a", { class: "boton", href: c.videoUrl, target: "_blank", rel: "noopener" }, "▶ ", t("ahora.verDirecto")) : null,
      c.lat != null ? el("a", { class: "boton secundario", href: enlaceGoogleMaps(c.lat, c.lng), target: "_blank", rel: "noopener" }, "🗺 ", t("geo.verMapa")) : null,
    ),
  );
}

function ordenSalida(campo, e, datos) {
  const disc = disciplinaDeCampo(campo, datos, e);
  const lista = disc ? ordenDelDia(disc.id, e.dia, datos).filter((s) => s.campoId === campo.id) : [];
  const idioma = idiomaActual();
  return el("div", {},
    titulo(`${campo.nombre}${disc && disc.nombre !== campo.nombre ? " · " + disc.nombre : ""}`, campo.id === "estructura" ? "#/premiaciones" : "#/ahora"),
    el("div", { class: "secundario-texto" }, textoRetraso(e), e.estimado && !e.sinActividad ? ` · ${t("ahora.estimado")}` : ""),
    el("div", { class: "tarjeta" },
      el("div", { class: "secundario-texto" }, t("campo.enPistaAhora")),
      e.enPista ? fichaBinomio(e.enPista.binomio, { categoria: true }) : el("p", { class: "vacio", style: { padding: "0.4rem 0" } }, t("campo.nadie")),
      e.siguiente ? el("div", { class: "secundario-texto", style: { marginTop: "0.4rem" } }, t("ahora.siguiente"), ": ", e.siguiente.binomio?.dorsal, " · ", e.siguiente.binomio?.guia, " · ", t("ahora.previsto", { hora: horaCorta(horaRealEstimada(e.siguiente, e.retrasoMin, e), idioma) })) : null,
    ),
    el("p", { style: { display: "flex", gap: "0.5rem", flexWrap: "wrap" } },
      disc ? el("a", { class: "boton amarillo", href: `#/resultados/${disc.id}` }, "🏆 ", t("campo.clasificacion")) : null,
      disc ? el("a", { class: "boton secundario", href: `#/horarios/${e.dia}/${disc.id}` }, "📅 ", t("campo.horario")) : null,
      campo.videoUrl ? el("a", { class: "boton", href: campo.videoUrl, target: "_blank", rel: "noopener" }, "▶ ", t("ahora.verDirecto")) : null,
      campo.lat != null ? el("a", { class: "boton secundario", href: enlaceGoogleMaps(campo.lat, campo.lng), target: "_blank", rel: "noopener" }, "🗺 ", t("geo.verMapa")) : null,
    ),
    lista.length === 0 ? el("p", { class: "vacio" }, t("ahora.sinActividad")) :
    el("div", { class: "tarjeta" }, lista.map((s) => el("div", { class: "fila" },
      el("span", { class: "hora" }, s.estado === "pendiente" ? horaCorta(horaRealEstimada(s, e.retrasoMin), idioma) : s.horaPrevista),
      el("div", { style: { flex: 1 } }, fichaBinomio(s.binomio, { categoria: true })),
      etiquetaEstado(s.estado),
    ))),
  );
}

export function pantallaAhora(raiz, ctx) {
  const { datos } = ctx;
  const ahora = ctx.ahora();
  const estados = new Map(datos.campos.map((c) => [c.id, estadoCampo(c.id, datos, ahora)]));
  const campoId = ctx.params[0];
  const campo = datos.campos.find((c) => c.id === campoId);
  if (campo) {
    montar(raiz, marcoPlano(plano(datos, estados, campo.id)), ordenSalida(campo, estados.get(campo.id), datos));
    return;
  }
  const dibujo = plano(datos, estados, null);
  const ultimoAviso = (datos.avisos || []).filter((a) => { const d = Date.now() - Date.parse(a.fecha); return d >= 0 && d < 24 * 3600 * 1000; })[0];
  montar(raiz,
    el("h2", {}, t("ahora.titulo")),
    ultimoAviso ? el("a", { class: "provisional", href: "#/mas/avisos", style: { display: "block", textDecoration: "none" } }, "📣 ", el("b", {}, t("ahora.ultimoAviso"), ": "), ultimoAviso.texto) : null,
    avisoAgenda(ctx),
    tarjetaCeremonia(ctx),
    marcoPlano(dibujo),
    datos.geo ? botonPosicion(dibujo, datos.geo, 1) : null,
    ...datos.campos.filter((c) => !c.fuera).map((c) => tarjetaCampo(c, estados.get(c.id), datos)),
    datos.campos.some((c) => c.fuera) ? tarjetaFuera(datos.campos.filter((c) => c.fuera)) : null,
  );
}
