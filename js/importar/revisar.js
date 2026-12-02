// Plan de cambios: compara lo leído del Excel con los datos actuales de la app.
// No publica nada; devuelve qué se crearía, cambiaría o quedaría igual, y los errores por fila.
import { normalizarCabecera } from "./leer.js";

const CAMPOS_BINOMIO = ["pais", "categoria", "guia", "perro", "variedad"];
// El correo no sale en los datos públicos (solo «conCuenta»): un correo del Excel cuenta como cambio si el binomio no tenía cuenta
// o si el correo conocido es otro; si ya tenía cuenta, se manda igualmente y la base de datos decide.
const CAMPOS_SALIDA = ["campoId", "orden", "horaPrevista", "dia"];

const claveBinomio = (b) => `${b.disciplinaId}#${b.dorsal}`;
// Una salida es «la fase X del dorsal N en su disciplina»: cambiar de día es un cambio, no otra salida.
const claveSalida = (s) => `${s.disciplinaId}#${s.dorsal}#${normalizarCabecera(s.fase)}`;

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
  const avisos = [];
  for (const origen of ["participantes", "sorteo"]) {
    for (const e of excel.erroresLectura?.[origen] || []) errores.push({ origen, fila: e.fila, mensaje: e.mensaje });
  }
  const binomiosActuales = new Map(d.binomios.map((b) => [claveBinomio(b), b]));
  const campoPorNombre = new Map(d.campos.map((c) => [normalizarCabecera(c.nombre), c.id]));

  // Binomios
  const binomios = { crear: [], cambiar: [], igual: [], ausentes: [] };
  const vistos = new Map();
  const categoriaExcel = new Map();
  for (const p of excel.participantes) {
    const clave = claveBinomio(p);
    if (vistos.has(clave)) { errores.push({ origen: "participantes", fila: p.fila, mensaje: `dorsal ${p.dorsal} repetido en ${p.disciplinaId} (ya está en la fila ${vistos.get(clave)})` }); continue; }
    vistos.set(clave, p.fila);
    categoriaExcel.set(clave, p.categoria ?? null);
    const actual = binomiosActuales.get(clave);
    const despues = { disciplinaId: p.disciplinaId, dorsal: p.dorsal, pais: p.pais, categoria: p.categoria ?? null, guia: p.guia, perro: p.perro, variedad: p.variedad ?? null, correo: p.correo ?? null };
    if (!actual) { binomios.crear.push({ fila: p.fila, despues }); continue; }
    const campos = diferencias(actual, despues, CAMPOS_BINOMIO);
    if (p.correo && !actual.conCuenta && actual.correo !== p.correo) campos.push("correo");
    if (campos.length) binomios.cambiar.push({ fila: p.fila, antes: actual, despues: { ...actual, ...despues }, campos });
    else binomios.igual.push({ fila: p.fila, antes: actual, correo: p.correo ?? null });
  }

  // Salidas
  const salidasActuales = new Map();
  const binomiosPorId = new Map(d.binomios.map((b) => [b.id, b]));
  for (const s of d.salidas) {
    const b = binomiosPorId.get(s.binomioId);
    if (b) salidasActuales.set(claveSalida({ ...s, dorsal: b.dorsal }), s);
  }
  if (excel.participantes.length) {
    for (const [clave, b] of binomiosActuales) if (!vistos.has(clave)) binomios.ausentes.push({ antes: b });
  }
  const salidas = { crear: [], cambiar: [], igual: [], ausentes: [] };
  const vistasSalidas = new Map();
  const desde = d.campeonato?.desde, hasta = d.campeonato?.hasta;
  for (const s of excel.sorteo) {
    const claveB = claveBinomio(s);
    if (!vistos.has(claveB) && !binomiosActuales.has(claveB)) { errores.push({ origen: "sorteo", fila: s.fila, mensaje: `el dorsal ${s.dorsal} de ${s.disciplinaId} no está en participantes` }); continue; }
    if (desde && hasta && (s.dia < desde || s.dia > hasta)) { errores.push({ origen: "sorteo", fila: s.fila, mensaje: `el día ${s.dia} está fuera del campeonato (${desde} a ${hasta})` }); continue; }
    const categoriaBinomio = categoriaExcel.has(claveB) ? categoriaExcel.get(claveB) : (binomiosActuales.get(claveB)?.categoria ?? null);
    if ((s.categoria ?? null) !== null && normalizarCabecera(s.categoria) !== normalizarCabecera(categoriaBinomio ?? "")) {
      avisos.push({ origen: "sorteo", fila: s.fila, mensaje: `la categoría «${s.categoria}» no coincide con la del binomio («${categoriaBinomio ?? "—"}»); se usa la de participantes` });
    }
    const campoId = campoPorNombre.get(normalizarCabecera(s.campo));
    if (!campoId) { errores.push({ origen: "sorteo", fila: s.fila, mensaje: `el campo «${s.campo}» no existe en el plano (${d.campos.map((c) => c.nombre).join(", ")})` }); continue; }
    const clave = claveSalida(s);
    if (vistasSalidas.has(clave)) { errores.push({ origen: "sorteo", fila: s.fila, mensaje: `salida repetida (dorsal ${s.dorsal}, ${s.fase}, ${s.dia}); ya está en la fila ${vistasSalidas.get(clave)}` }); continue; }
    vistasSalidas.set(clave, s.fila);
    const despues = { disciplinaId: s.disciplinaId, dorsal: s.dorsal, fase: s.fase, dia: s.dia, campoId, orden: s.orden, horaPrevista: s.horaPrevista };
    const actual = salidasActuales.get(clave);
    if (!actual) { salidas.crear.push({ fila: s.fila, despues }); continue; }
    const campos = diferencias(actual, despues, CAMPOS_SALIDA);
    if (campos.length) salidas.cambiar.push({ fila: s.fila, antes: actual, despues: { ...actual, ...despues }, campos });
    else salidas.igual.push({ fila: s.fila, antes: actual });
  }

  if (excel.sorteo.length) {
    for (const [clave, s] of salidasActuales) if (!vistasSalidas.has(clave)) salidas.ausentes.push({ antes: s });
  }
  errores.sort((a, b) => (a.origen === b.origen ? a.fila - b.fila : a.origen < b.origen ? -1 : 1));
  const resumen = {
    crear: binomios.crear.length + salidas.crear.length,
    cambiar: binomios.cambiar.length + salidas.cambiar.length,
    igual: binomios.igual.length + salidas.igual.length,
    errores: errores.length,
    avisos: avisos.length,
    ausentes: binomios.ausentes.length + salidas.ausentes.length,
  };
  return { binomios, salidas, errores, avisos, resumen };
}

/** Datos resultantes de aplicar el plan (para descargar un JSON y probar la app con datos reales antes de Supabase). */
export function aplicarPlan(plan, d) {
  const binomios = d.binomios.map((b) => ({ ...b }));
  const porClave = new Map(binomios.map((b) => [claveBinomio(b), b]));
  const idLibre = (prefijo, lista) => { let n = lista.length; const usados = new Set(lista.map((x) => x.id)); let id; do { id = `${prefijo}${String(++n).padStart(3, "0")}`; } while (usados.has(id)); return id; };
  for (const c of plan.binomios.cambiar) Object.assign(porClave.get(claveBinomio(c.antes)), c.despues);
  for (const c of plan.binomios.crear) { const b = { id: idLibre("b", binomios), ...c.despues }; binomios.push(b); porClave.set(claveBinomio(b), b); }
  const salidas = d.salidas.map((s) => ({ ...s }));
  const salidaPorId = new Map(salidas.map((s) => [s.id, s]));
  for (const c of plan.salidas.cambiar) { const s = salidaPorId.get(c.antes.id); Object.assign(s, { campoId: c.despues.campoId, orden: c.despues.orden, horaPrevista: c.despues.horaPrevista, dia: c.despues.dia }); }
  for (const c of plan.salidas.crear) {
    const b = porClave.get(claveBinomio(c.despues));
    salidas.push({ id: idLibre("s", salidas), disciplinaId: c.despues.disciplinaId, binomioId: b.id, fase: c.despues.fase, dia: c.despues.dia, campoId: c.despues.campoId, orden: c.despues.orden, horaPrevista: c.despues.horaPrevista, estado: "pendiente", horaEntrada: null, horaSalida: null });
  }
  return { ...d, binomios, salidas };
}

/** Lo que se manda a Supabase (función importar): solo binomios y salidas que se crean o cambian. */
export function planAJson(plan) {
  const binomio = (x) => ({ disciplinaId: x.disciplinaId, dorsal: x.dorsal, pais: x.pais, guia: x.guia, perro: x.perro, variedad: x.variedad ?? null, categoria: x.categoria ?? null, correo: x.correo ?? null });
  const salida = (x) => ({ disciplinaId: x.disciplinaId, dorsal: x.dorsal, fase: x.fase, dia: x.dia, campoId: x.campoId, orden: x.orden, horaPrevista: x.horaPrevista });
  return {
    binomios: [...plan.binomios.crear, ...plan.binomios.cambiar].map((c) => binomio(c.despues))
      // Iguales con correo en el Excel: se mandan para que la base de datos actualice el correo si fuera otro
      .concat(plan.binomios.igual.filter((c) => c.correo).map((c) => binomio({ ...c.antes, correo: c.correo }))),
    salidas: [...plan.salidas.crear, ...plan.salidas.cambiar].map((c) => salida({ ...c.despues, dorsal: c.despues.dorsal })),
  };
}
