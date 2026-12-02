// Clasificación provisional por disciplina (y categoría). En la entrega 4 los criterios
// de orden por disciplina vendrán de config/disciplinas.json; aquí: suma de todas las fases, descendente.
// Tipos en los que gana el total más bajo (penalización o tiempo).
const MENOR_GANA = new Set(["Agility", "Canicross"]);

export function clasificar(disciplinaId, categoria, d) {
  const tipo = d.disciplinas.find((x) => x.id === disciplinaId)?.tipo;
  const signo = MENOR_GANA.has(tipo) ? -1 : 1;
  const binomios = new Map(d.binomios.map((b) => [b.id, b]));
  const salidas = new Map(d.salidas.map((s) => [s.id, s]));
  const porBinomio = new Map();
  for (const c of d.calificaciones) {
    const s = salidas.get(c.salidaId);
    const b = s && binomios.get(s.binomioId);
    if (!b || s.disciplinaId !== disciplinaId) continue;
    if (categoria && b.categoria !== categoria) continue;
    const fila = porBinomio.get(b.id) || { binomio: b, total: 0, detalle: {} };
    fila.total += c.total;
    fila.detalle[s.fase || c.salidaId] = c.total;
    porBinomio.set(b.id, fila);
  }
  const filas = [...porBinomio.values()];
  filas.sort((a, b) => signo * (b.total - a.total) || a.binomio.dorsal - b.binomio.dorsal);
  let puesto = 0;
  return filas.map((f, i) => {
    if (i === 0 || f.total !== filas[i - 1].total) puesto = i + 1;
    return { puesto, ...f };
  });
}

/**
 * Clasificación por equipos (países): suma de los mejores N totales individuales de cada país
 * (N = disciplina.equipoCuentan, 3 por defecto). Un país con menos de N resultados es «incompleto» y va detrás.
 */
export function clasificarEquipos(disciplinaId, categoria, d) {
  const disc = d.disciplinas.find((x) => x.id === disciplinaId);
  const cuentan = Number(disc?.equipoCuentan) > 0 ? Number(disc.equipoCuentan) : 3;
  const signo = MENOR_GANA.has(disc?.tipo) ? -1 : 1;
  const porPais = new Map();
  for (const f of clasificar(disciplinaId, categoria, d)) {
    const lista = porPais.get(f.binomio.pais) || [];
    lista.push(f);
    porPais.set(f.binomio.pais, lista);
  }
  const equipos = [...porPais.entries()].map(([pais, filas]) => {
    const mejores = [...filas].sort((a, b) => signo * (b.total - a.total)).slice(0, cuentan);
    return { pais, cuentan: mejores, total: mejores.reduce((s, f) => s + f.total, 0), completo: mejores.length >= cuentan, participantes: filas.length };
  });
  equipos.sort((a, b) => (b.completo - a.completo) || signo * (b.total - a.total) || a.pais.localeCompare(b.pais));
  let puesto = 0;
  return equipos.map((e, i) => {
    if (i === 0 || e.total !== equipos[i - 1].total || e.completo !== equipos[i - 1].completo) puesto = i + 1;
    return { puesto, ...e };
  });
}
