// Clasificación provisional por disciplina (y categoría). En la entrega 4 los criterios
// de orden por disciplina vendrán de config/disciplinas.json; aquí: total descendente.
export function clasificar(disciplinaId, categoria, d) {
  const binomios = new Map(d.binomios.map((b) => [b.id, b]));
  const salidas = new Map(d.salidas.map((s) => [s.id, s]));
  const filas = [];
  for (const c of d.calificaciones) {
    const s = salidas.get(c.salidaId);
    const b = s && binomios.get(s.binomioId);
    if (!b || s.disciplinaId !== disciplinaId) continue;
    if (categoria && b.categoria !== categoria) continue;
    filas.push({ binomio: b, total: c.total, detalle: c.detalle || {} });
  }
  filas.sort((a, b) => b.total - a.total || a.binomio.dorsal - b.binomio.dorsal);
  let puesto = 0;
  return filas.map((f, i) => {
    if (i === 0 || f.total !== filas[i - 1].total) puesto = i + 1;
    return { puesto, ...f };
  });
}
