// Directo para el público: vuelve a pedir el campeonato cada pocos segundos mientras la pestaña está visible y hay red.
// Si nada cambió (mismo «generado»), no se repinta. Al volver a primer plano, refresca al instante.
/** Lo que de verdad cambia en directo (sin «generado», que cambia en cada consulta). */
export function huella(datos) {
  return JSON.stringify([
    (datos.salidas || []).map((s) => [s.id, s.estado, s.horaEntrada, s.horaSalida, s.orden, s.campoId, s.dia]),
    (datos.calificaciones || []).map((c) => [c.salidaId, c.total]),
    datos.estadosCampo || [],
    (datos.avisos || []).map((a) => a.id),
    (datos.binomios || []).length,
  ]);
}

export function iniciarRefresco({ cargar, alCambiar, cadaMs = 10000, puedeRepintar = () => true }) {
  let ultimo = null;
  let temporizador = null;
  let enCurso = false;
  async function tic() {
    if (enCurso || document.visibilityState !== "visible" || !navigator.onLine) return;
    enCurso = true;
    try {
      const datos = await cargar();
      const marca = huella(datos);
      if (marca !== ultimo && puedeRepintar()) { ultimo = marca; await alCambiar(datos); }
    } catch (e) { console.warn("Sin refresco:", e.message); }
    enCurso = false;
  }
  function arrancar() { parar(); temporizador = setInterval(tic, cadaMs); }
  function parar() { if (temporizador) clearInterval(temporizador); temporizador = null; }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { tic(); arrancar(); } else parar(); });
  window.addEventListener("online", tic);
  arrancar();
  return { tic, parar, marcar: (datos) => { ultimo = huella(datos); } };
}
