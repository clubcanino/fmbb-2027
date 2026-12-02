// Service worker: la app funciona sin cobertura. Caché primero para la app; red primero para los datos.
const VERSION = "e1-2026-12-02d";
const CACHE = `fmbb-${VERSION}`;
const PRECACHE = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/estilos.css",
  "css/plano.css",
  "js/app.js",
  "js/i18n.js",
  "js/datos.js",
  "js/estado.js",
  "js/router.js",
  "js/ui.js",
  "js/clasificacion.js",
  "js/pantallas/ahora.js",
  "js/pantallas/horarios.js",
  "js/pantallas/equipos.js",
  "js/pantallas/resultados.js",
  "js/pantallas/mas.js",
  "idiomas/es.json",
  "idiomas/en.json",
  "idiomas/fr.json",
  "idiomas/de.json",
  "assets/plano.jpg",
  "assets/plano-deportivo.jpg",
  "assets/fuentes/oswald-latin.woff2",
  "assets/fuentes/inter-latin.woff2",
  "assets/iconos/icono-192.png",
  "assets/iconos/icono-512.png",
  "marca/logos/campeonato_spain_2027.png",
  "marca/logos/franja_institucional.png",
  "datos/ejemplo/nacionales-2027.json",
];
const RED_PRIMERO = /\/datos\//;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((claves) => Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (RED_PRIMERO.test(url.pathname)) {
    e.respondWith(fetch(e.request).then((r) => { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); return r; }).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((resp) => { const copia = resp.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); return resp; })));
});
