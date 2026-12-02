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
