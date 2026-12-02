// Seguir binomios, países y disciplinas (sin registro: se guarda en el móvil) y «Mi agenda».
import { horaRealEstimada, estadoCampo } from "./estado.js";

const CLAVE = "fmbb.seguidos";
const TIPOS = ["binomios", "paises", "disciplinas"];
const vacio = () => ({ binomios: [], paises: [], disciplinas: [] });

/** crearSeguimiento(almacen = localStorage) → { seguidos, sigue, alternar }. Sin almacén, no se guarda nada y no falla. */
export function crearSeguimiento(almacen = (() => { try { return globalThis.localStorage; } catch { return null; } })()) {
  function leer() {
    try {
      const v = almacen?.getItem(CLAVE);
      const o = v ? JSON.parse(v) : null;
      return o && TIPOS.every((t) => Array.isArray(o[t])) ? o : vacio();
    } catch { return vacio(); }
  }
  function guardar(o) { try { almacen?.setItem(CLAVE, JSON.stringify(o)); return true; } catch { return false; } }
  return {
    seguidos: leer,
    disponible: () => !!almacen,
    sigue: (tipo, id) => leer()[tipo]?.includes(id) || false,
    alternar(tipo, id) {
      if (!almacen || !TIPOS.includes(tipo)) return false;
      const o = leer();
      const i = o[tipo].indexOf(id);
      if (i >= 0) o[tipo].splice(i, 1); else o[tipo].push(id);
      guardar(o);
      return o[tipo].includes(id);
    },
  };
}

const ORDEN_ESTADO = { enPista: 0, pendiente: 1 };

/**
 * agenda(datos, seguidos, ahora) → [{salida, binomio, campo, disciplina, horaEstimada, pendientesDelante, porQue}]
 * Solo salidas en pista o pendientes de lo seguido, ordenadas por hora real estimada (retraso y pausa del campo incluidos).
 */
export function agenda(datos, seguidos, ahora) {
  const binomios = new Map(datos.binomios.map((b) => [b.id, b]));
  const campos = new Map(datos.campos.map((c) => [c.id, c]));
  const disciplinas = new Map(datos.disciplinas.map((d) => [d.id, d]));
  const estados = new Map();
  const estadoDe = (s) => { const k = `${s.campoId}#${s.dia}`; if (!estados.has(k)) estados.set(k, estadoCampo(s.campoId, datos, ahora, s.dia)); return estados.get(k); };
  const entradas = [];
  for (const s of datos.salidas) {
    if (!(s.estado in ORDEN_ESTADO)) continue;
    const b = binomios.get(s.binomioId);
    if (!b) continue;
    const porQue = [];
    if (seguidos.binomios?.includes(b.id)) porQue.push("binomio");
    if (seguidos.paises?.includes(b.pais)) porQue.push("pais");
    if (seguidos.disciplinas?.includes(s.disciplinaId)) porQue.push("disciplina");
    if (!porQue.length) continue;
    const e = estadoDe(s);
    const pendientesDelante = s.estado === "enPista" ? 0 : datos.salidas.filter((x) => x.campoId === s.campoId && x.dia === s.dia && x.estado === "pendiente" && x.orden < s.orden).length;
    const horaEstimada = s.estado === "enPista" ? new Date(s.horaEntrada || ahora) : horaRealEstimada(s, e.retrasoMin, e);
    entradas.push({ salida: s, binomio: b, campo: campos.get(s.campoId) || null, disciplina: disciplinas.get(s.disciplinaId) || null, horaEstimada, pendientesDelante, porQue, estimado: e.estimado });
  }
  return entradas.sort((a, b) => (ORDEN_ESTADO[a.salida.estado] - ORDEN_ESTADO[b.salida.estado]) || (a.horaEstimada - b.horaEstimada) || (a.salida.orden - b.salida.orden));
}
