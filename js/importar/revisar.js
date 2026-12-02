// Plan de cambios: compara lo leído del Excel con los datos actuales de la app.
// No publica nada; devuelve qué se crearía, cambiaría o quedaría igual, y los errores por fila.
import { normalizarCabecera } from "./leer.js";

const CAMPOS_BINOMIO = ["pais", "categoria", "guia", "perro", "variedad"];
const CAMPOS_SALIDA = ["campoId", "orden", "horaPrevista", "categoria"];

const claveBinomio = (b) => `${b.disciplinaId}#${b.dorsal}`;
const claveSalida = (s) => `${s.disciplinaId}#${s.dorsal}#${normalizarCabecera(s.fase)}#${s.dia}`;

/** Convierte los datos actuales al formato que da la lectura del Excel (para pruebas y para «volver a cargar»). */
export function excelDesdeDatos(d) {
  const campos = new Map(d.campos.map((c) => [c.id, c.nombre]));
  const binomios = new Map(d.binomios.map((b) => [b.id, b]));
  return {
    participantes: d.binomios.map((b, i) => ({ fila: i + 2, pais: b.pais, disciplinaId: b.disciplinaId, categoria: b.categoria ?? null, guia: b.guia, perro: b.perro, variedad: b.variedad ?? null, dorsal: b.dorsal })),
    sorteo: d.salidas.map((s, i) => ({ fila: i + 2, disciplinaId: s.disciplinaId, categoria: binomios.get(s.binomioId)?.categoria ?? null, fase: s.fase, dia: s.dia, campo: campos.get(s.campoId), orden: s.orden, horaPrevista: s.horaPrevista, dorsal: binomios.get(s.binomioId)?.dorsal })),
    erroresLectura: { participantes: [], sorteo: [] },
  };
}

function diferencias(antes, despues, campos) {
  return campos.filter((c) => (antes[c] ?? null) !== (despues[c] ?? null));
}

export function revisar(excel, d) {
  const errores = [];
  for (const origen of ["participantes", "sorteo"]) {
    for (const e of excel.erroresLectura?.[origen] || []) errores.push({ origen, fila: e.fila, mensaje: e.mensaje });
  }
  const binomiosActuales = new Map(d.binomios.map((b) => [claveBinomio(b), b]));
  const campoPorNombre = new Map(d.campos.map((c) => [normalizarCabecera(c.nombre), c.id]));

  // Binomios
  const binomios = { crear: [], cambiar: [], igual: [] };
  const vistos = new Map();
  for (const p of excel.participantes) {
    const clave = claveBinomio(p);
    if (vistos.has(clave)) { errores.push({ origen: "participantes", fila: p.fila, mensaje: `dorsal ${p.dorsal} repetido en ${p.disciplinaId} (ya está en la fila ${vistos.get(clave)})` }); continue; }
    vistos.set(clave, p.fila);
    const actual = binomiosActuales.get(clave);
    const despues = { disciplinaId: p.disciplinaId, dorsal: p.dorsal, pais: p.pais, categoria: p.categoria ?? null, guia: p.guia, perro: p.perro, variedad: p.variedad ?? null };
    if (!actual) { binomios.crear.push({ fila: p.fila, despues }); continue; }
    const campos = diferencias(actual, despues, CAMPOS_BINOMIO);
    if (campos.length) binomios.cambiar.push({ fila: p.fila, antes: actual, despues: { ...actual, ...despues }, campos });
    else binomios.igual.push({ fila: p.fila, antes: actual });
  }

  // Salidas
  const salidasActuales = new Map();
  const binomiosPorId = new Map(d.binomios.map((b) => [b.id, b]));
  for (const s of d.salidas) {
    const b = binomiosPorId.get(s.binomioId);
    if (b) salidasActuales.set(claveSalida({ ...s, dorsal: b.dorsal }), s);
  }
  const salidas = { crear: [], cambiar: [], igual: [] };
  const vistasSalidas = new Map();
  for (const s of excel.sorteo) {
    const claveB = claveBinomio(s);
    if (!vistos.has(claveB) && !binomiosActuales.has(claveB)) { errores.push({ origen: "sorteo", fila: s.fila, mensaje: `el dorsal ${s.dorsal} de ${s.disciplinaId} no está en participantes` }); continue; }
    const campoId = campoPorNombre.get(normalizarCabecera(s.campo));
    if (!campoId) { errores.push({ origen: "sorteo", fila: s.fila, mensaje: `el campo «${s.campo}» no existe en el plano (${d.campos.map((c) => c.nombre).join(", ")})` }); continue; }
    const clave = claveSalida(s);
    if (vistasSalidas.has(clave)) { errores.push({ origen: "sorteo", fila: s.fila, mensaje: `salida repetida (dorsal ${s.dorsal}, ${s.fase}, ${s.dia}); ya está en la fila ${vistasSalidas.get(clave)}` }); continue; }
    vistasSalidas.set(clave, s.fila);
    const despues = { disciplinaId: s.disciplinaId, dorsal: s.dorsal, fase: s.fase, dia: s.dia, campoId, orden: s.orden, horaPrevista: s.horaPrevista, categoria: s.categoria ?? null };
    const actual = salidasActuales.get(clave);
    if (!actual) { salidas.crear.push({ fila: s.fila, despues }); continue; }
    const actualComparable = { ...actual, categoria: binomiosPorId.get(actual.binomioId)?.categoria ?? null };
    const campos = diferencias(actualComparable, despues, CAMPOS_SALIDA);
    if (campos.length) salidas.cambiar.push({ fila: s.fila, antes: actual, despues: { ...actual, ...despues }, campos });
    else salidas.igual.push({ fila: s.fila, antes: actual });
  }

  errores.sort((a, b) => (a.origen === b.origen ? a.fila - b.fila : a.origen < b.origen ? -1 : 1));
  const resumen = {
    crear: binomios.crear.length + salidas.crear.length,
    cambiar: binomios.cambiar.length + salidas.cambiar.length,
    igual: binomios.igual.length + salidas.igual.length,
    errores: errores.length,
  };
  return { binomios, salidas, errores, resumen };
}

/** Datos resultantes de aplicar el plan (para descargar un JSON y probar la app con datos reales antes de Supabase). */
export function aplicarPlan(plan, d) {
  const binomios = d.binomios.map((b) => ({ ...b }));
  const porClave = new Map(binomios.map((b) => [claveBinomio(b), b]));
  let n = binomios.length;
  for (const c of plan.binomios.cambiar) Object.assign(porClave.get(claveBinomio(c.antes)), c.despues);
  for (const c of plan.binomios.crear) { const b = { id: `b${String(++n).padStart(3, "0")}`, ...c.despues }; binomios.push(b); porClave.set(claveBinomio(b), b); }
  const salidas = d.salidas.map((s) => ({ ...s }));
  const salidaPorId = new Map(salidas.map((s) => [s.id, s]));
  let m = salidas.length;
  for (const c of plan.salidas.cambiar) { const s = salidaPorId.get(c.antes.id); Object.assign(s, { campoId: c.despues.campoId, orden: c.despues.orden, horaPrevista: c.despues.horaPrevista }); }
  for (const c of plan.salidas.crear) {
    const b = porClave.get(claveBinomio(c.despues));
    salidas.push({ id: `s${String(++m).padStart(3, "0")}`, disciplinaId: c.despues.disciplinaId, binomioId: b.id, fase: c.despues.fase, dia: c.despues.dia, campoId: c.despues.campoId, orden: c.despues.orden, horaPrevista: c.despues.horaPrevista, estado: "pendiente", horaEntrada: null, horaSalida: null });
  }
  return { ...d, binomios, salidas };
}
