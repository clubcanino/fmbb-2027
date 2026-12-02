// Cola de acciones del operador sin cobertura. Cada acción lleva su id (lo genera el móvil): reenviar no duplica.
// El almacén por defecto es IndexedDB; en pruebas se inyecta uno en memoria con la misma interfaz.

const BD = "fmbb-cola", ALMACEN = "acciones";

function abrirBD() {
  return new Promise((ok, mal) => {
    const req = indexedDB.open(BD, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(ALMACEN, { keyPath: "id" });
    req.onsuccess = () => ok(req.result);
    req.onerror = () => mal(req.error);
  });
}

function peticion(req) { return new Promise((ok, mal) => { req.onsuccess = () => ok(req.result); req.onerror = () => mal(req.error); }); }

export function almacenIndexedDB() {
  return {
    async guardar(a) { const db = await abrirBD(); await peticion(db.transaction(ALMACEN, "readwrite").objectStore(ALMACEN).put(a)); },
    async borrar(id) { const db = await abrirBD(); await peticion(db.transaction(ALMACEN, "readwrite").objectStore(ALMACEN).delete(id)); },
    async todas() { const db = await abrirBD(); const lista = await peticion(db.transaction(ALMACEN, "readonly").objectStore(ALMACEN).getAll()); return lista.sort((x, y) => x.creadaEn - y.creadaEn); },
  };
}

/**
 * crearCola(almacen) → { encolar, pendientes, enviarPendientes(enviar, {alRechazar}) }
 * `enviar(accion)` devuelve la respuesta del servidor; si lanza un error con `.rechazada = true`
 * (permiso, datos inválidos) la acción sale de la cola y se avisa; cualquier otro error (red) la deja para después.
 */
export function crearCola(almacen = almacenIndexedDB()) {
  let envioEnCurso = Promise.resolve();
  return {
    async encolar(accion) {
      await almacen.guardar({ ...accion, creadaEn: accion.creadaEn ?? Date.now() });
    },
    pendientes() { return almacen.todas(); },
    enviarPendientes(enviar, { alRechazar } = {}) {
      const turno = envioEnCurso.then(async () => {
        const resultado = { enviadas: 0, rechazadas: 0, pendientes: 0 };
        for (const a of await almacen.todas()) {
          try {
            await enviar(a); // {ok} o {repetida: true}: en ambos casos el servidor ya la tiene
            await almacen.borrar(a.id);
            resultado.enviadas++;
          } catch (e) {
            if (e && e.rechazada) { await almacen.borrar(a.id); resultado.rechazadas++; alRechazar?.(a, e); continue; }
            break; // sin red: se para aquí y se reintenta más tarde, en orden
          }
        }
        resultado.pendientes = (await almacen.todas()).length;
        return resultado;
      });
      envioEnCurso = turno.catch(() => {});
      return turno;
    },
  };
}
