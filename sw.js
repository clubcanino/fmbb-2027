// Service worker: la app funciona sin cobertura. Caché primero para la app; red primero para los datos.
const VERSION = "e1-926686d1";
const CACHE = `fmbb-${VERSION}`;
const PRECACHE = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/estilos.css",
  "css/plano.css",
  "css/admin.css",
  "css/pista.css",
  "css/agenda.css",
  "js/app.js",
  "js/i18n.js",
  "js/datos.js",
  "js/estado.js",
  "js/router.js",
  "js/ui.js",
  "js/clasificacion.js",
  "js/cola.js",
  "js/refresco.js",
  "js/config.js",
  "js/supabase.js",
  "js/sesion.js",
  "js/geo.js",
  "js/posicion.js",
  "js/pantallas/ahora.js",
  "js/pantallas/horarios.js",
  "js/pantallas/equipos.js",
  "js/pantallas/resultados.js",
  "js/pantallas/mas.js",
  "js/pantallas/admin.js",
  "js/pantallas/admin-cuentas.js",
  "js/pantallas/admin-avisos.js",
  "js/pantallas/pista.js",
  "js/pantallas/agenda.js",
  "js/pantallas/oficina.js",
  "js/pantallas/premiaciones.js",
  "js/pantallas/viajes.js",
  "js/pantallas/ayuntamiento.js",
  "js/pantallas/alojamiento.js",
  "js/pantallas/salud.js",
  "js/pantallas/patrocinadores.js",
  "js/pantallas/ceremonia.js",
  "js/pantallas/participante.js",
  "js/pantallas/mi.js",
  "js/pantallas/entrada.js",
  "js/foto.js",
  "js/navegacion.js",
  "js/texto.js",
  "js/seguimiento.js",
  "js/feria.js",
  "js/zoom.js",
  "datos/feria.json",
  "datos/restauracion.json",
  "datos/viajes.json",
  "datos/alojamiento.json",
  "datos/salud.json",
  "datos/patrocinadores.json",
  "datos/lugares.json",
  "js/importar/leer.js",
  "js/importar/revisar.js",
  "idiomas/es.json",
  "idiomas/en.json",
  "idiomas/fr.json",
  "idiomas/de.json",
  "assets/plano.jpg",
  "assets/fuentes/oswald-latin.woff2",
  "assets/fuentes/inter-latin.woff2",
  "assets/iconos/icono-192.png",
  "assets/iconos/icono-512.png",
  "marca/logos/campeonato_spain_2027-peq.png",
  "marca/logos/franja_institucional-peq.png",
  "marca/logos/san_fernando-peq.png",
  "datos/ejemplo/nacionales-2027.json",
];
// Los datos/*.json versionados van en el precache con el código (si no, en una actualización se mezclan datos nuevos con código viejo).
const RED_PRIMERO = /\/datos\/ejemplo\/|\/rest\/v1\/rpc\/datos_campeonato/;

self.addEventListener("install", (e) => {
  // cache: "reload" salta la caché HTTP del navegador: así una versión nueva nunca guarda archivos de la anterior.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((claves) => Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const esSupabase = url.hostname.endsWith(".supabase.co");
  if (e.request.method !== "GET" || (url.origin !== self.location.origin && !esSupabase)) return;
  if (esSupabase && !RED_PRIMERO.test(url.pathname)) return;
  if (RED_PRIMERO.test(url.pathname)) {
    e.respondWith(fetch(e.request).then(async (r) => {
      if (!r.ok) return (await caches.match(e.request)) || r;
      const copia = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copia));
      return r;
    }).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((resp) => {
    if (resp.ok) { const copia = resp.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
    return resp;
  })));
});
