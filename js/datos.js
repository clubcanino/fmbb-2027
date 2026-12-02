// Carga y validación de los datos de un campeonato (mismo formato que servirá el servidor).
export async function cargadorFetch(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(`No se pudieron cargar los datos (${r.status})`);
  return r.json();
}

const LISTAS = ["disciplinas", "campos", "binomios", "salidas", "calificaciones", "actividades", "puntos", "enlaces", "avisos", "estadosCampo"];

/** Rellena las listas que falten: una tabla vacía en el servidor es lo normal al principio. */
export function normalizarDatos(d) {
  const n = { ...d };
  for (const k of LISTAS) if (!Array.isArray(n[k])) n[k] = [];
  n.disciplinas = n.disciplinas.map((x) => ({ ...x, categorias: Array.isArray(x.categorias) ? x.categorias : [] }));
  n.campeonato = n.campeonato || { id: "", nombre: "", sede: "", desde: "", hasta: "" };
  n.oficina = n.oficina || { visitante: {}, participante: {} };
  return n;
}

export async function cargarDatos(url, cargador = cargadorFetch) {
  return normalizarDatos(await cargador(url));
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const ESTADOS = ["pendiente", "enPista", "terminado", "saltado", "noPresentado", "retirado", "descalificado"];

export function validarDatos(d) {
  const errores = [];
  const campos = new Set((d.campos || []).map((c) => c.id));
  const disciplinas = new Set((d.disciplinas || []).map((x) => x.id));
  const binomios = new Map((d.binomios || []).map((b) => [b.id, b]));

  const dorsales = new Set();
  for (const b of d.binomios || []) {
    if (!disciplinas.has(b.disciplinaId)) errores.push(`Binomio ${b.id}: disciplina «${b.disciplinaId}» desconocida`);
    const clave = `${b.disciplinaId}#${b.dorsal}`;
    if (dorsales.has(clave)) errores.push(`Binomio ${b.id}: dorsal ${b.dorsal} repetido en ${b.disciplinaId}`);
    dorsales.add(clave);
  }
  for (const s of d.salidas || []) {
    const b = binomios.get(s.binomioId);
    if (!b) errores.push(`Salida ${s.id}: el binomio «${s.binomioId}» no existe`);
    else if (b.disciplinaId !== s.disciplinaId) errores.push(`Salida ${s.id}: la disciplina no coincide con la del binomio`);
    if (!campos.has(s.campoId)) errores.push(`Salida ${s.id}: el campo «${s.campoId}» no existe`);
    if (!HORA.test(s.horaPrevista)) errores.push(`Salida ${s.id}: hora «${s.horaPrevista}» no es HH:MM`);
    if (d.campeonato && (s.dia < d.campeonato.desde || s.dia > d.campeonato.hasta)) errores.push(`Salida ${s.id}: el día ${s.dia} está fuera del campeonato`);
    if (!ESTADOS.includes(s.estado)) errores.push(`Salida ${s.id}: estado «${s.estado}» desconocido`);
  }
  const salidas = new Set((d.salidas || []).map((s) => s.id));
  for (const c of d.calificaciones || []) {
    if (!salidas.has(c.salidaId)) errores.push(`Calificación de la salida «${c.salidaId}»: la salida no existe`);
  }
  return errores;
}

/** Índices cómodos para las pantallas. */
export function indexar(d) {
  const porId = (lista) => new Map(lista.map((x) => [x.id, x]));
  return {
    disciplinas: porId(d.disciplinas),
    campos: porId(d.campos),
    binomios: porId(d.binomios),
    calificaciones: new Map(d.calificaciones.map((c) => [c.salidaId, c])),
  };
}
