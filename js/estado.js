// Qué pasa en cada campo: en pista, siguiente y retraso. Funciones puras, sin DOM.
// Las horas previstas del sorteo son hora de España; se interpretan en Europe/Madrid.
export const ZONA = "Europe/Madrid";
const SIN_OPERADOR_MIN = 20;

const fmtZona = new Intl.DateTimeFormat("en-US", {
  timeZone: ZONA, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

function desfaseMinutos(fecha) {
  const p = Object.fromEntries(fmtZona.formatToParts(fecha).filter((x) => x.type !== "literal").map((x) => [x.type, Number(x.value)]));
  const enZona = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((enZona - fecha.getTime()) / 60000);
}

/** Fecha (instante) de un día «AAAA-MM-DD» y una hora «HH:MM» en hora de España. */
export function fechaEnEspana(dia, hhmm) {
  const [a, m, d] = dia.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  const aproximada = new Date(Date.UTC(a, m - 1, d, h, mi));
  return new Date(aproximada.getTime() - desfaseMinutos(aproximada) * 60000);
}

/** Día «AAAA-MM-DD» en hora de España de un instante. */
export function diaEnEspana(fecha) {
  const p = Object.fromEntries(fmtZona.formatToParts(fecha).filter((x) => x.type !== "literal").map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

export function minutosEntre(horaPrevista, dia, fecha) {
  return Math.round((fecha.getTime() - fechaEnEspana(dia, horaPrevista).getTime()) / 60000);
}

export function horaRealEstimada(salida, retrasoMin, estado = null) {
  const h = new Date(fechaEnEspana(salida.dia, salida.horaPrevista).getTime() + retrasoMin * 60000);
  // Durante una pausa nadie sale: lo pendiente no se estima antes de que acabe
  if (estado?.pausaHasta && salida.estado === "pendiente") {
    const fin = Date.parse(estado.pausaHasta);
    if (h.getTime() < fin) return new Date(fin);
  }
  return h;
}

/** Retraso declarado por el operador y pausa vigente para ese campo y día. */
function estadoDeclarado(campoId, dia, d, ahora) {
  const e = (d.estadosCampo || []).find((x) => x.campoId === campoId && x.dia === dia);
  if (!e) return { retrasoDeclarado: 0, pausaHasta: null };
  const pausaHasta = e.pausaHasta && Date.parse(e.pausaHasta) > ahora.getTime() ? e.pausaHasta : null;
  return { retrasoDeclarado: Number(e.retrasoMin) || 0, pausaHasta };
}

function conBinomio(d) {
  const binomios = new Map(d.binomios.map((b) => [b.id, b]));
  return (s) => ({ ...s, binomio: binomios.get(s.binomioId) || null });
}

export function ordenDelDia(disciplinaId, dia, d) {
  return d.salidas
    .filter((s) => s.disciplinaId === disciplinaId && s.dia === dia)
    .sort((a, b) => a.orden - b.orden)
    .map(conBinomio(d));
}

export function estadoCampo(campoId, d, ahora, diaElegido = null) {
  const dia = diaElegido || diaEnEspana(ahora);
  const hoy = d.salidas.filter((s) => s.campoId === campoId && s.dia === dia).sort((a, b) => a.orden - b.orden).map(conBinomio(d));
  const { retrasoDeclarado, pausaHasta } = estadoDeclarado(campoId, dia, d, ahora);
  const vacio = { enPista: null, siguiente: null, pendientes: 0, retrasoMin: 0, estimado: true, sinActividad: true, dia, pausaHasta };
  if (hoy.length === 0) return vacio;

  const enPistaTodas = hoy.filter((s) => s.estado === "enPista" && s.horaEntrada);
  const enPista = enPistaTodas.sort((a, b) => b.horaEntrada.localeCompare(a.horaEntrada))[0] || null;
  const pendientesLista = hoy.filter((s) => s.estado === "pendiente");
  const siguiente = pendientesLista[0] || null;

  const conAccion = hoy.filter((s) => s.horaEntrada && (s.estado === "enPista" || s.estado === "terminado"));
  const ultima = conAccion.sort((a, b) => b.horaEntrada.localeCompare(a.horaEntrada))[0] || null;
  let retrasoMin = 0;
  let estimado = true;
  if (ultima) {
    retrasoMin = Math.max(0, minutosEntre(ultima.horaPrevista, ultima.dia, new Date(ultima.horaEntrada)));
    const desdeUltima = (ahora.getTime() - new Date(ultima.horaEntrada).getTime()) / 60000;
    estimado = !enPista && desdeUltima > SIN_OPERADOR_MIN;
  }
  retrasoMin = Math.max(0, retrasoMin + retrasoDeclarado);
  return { enPista, siguiente, pendientes: pendientesLista.length, retrasoMin, estimado, sinActividad: false, dia, pausaHasta };
}
