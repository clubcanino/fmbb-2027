// Huella de los archivos que precachea el service worker: si cambia cualquiera, cambia la huella.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const raiz = new URL("../", import.meta.url);

export function rutasPrecache(sw = readFileSync(new URL("sw.js", raiz), "utf8")) {
  const lista = sw.match(/const PRECACHE = \[([\s\S]*?)\];/);
  if (!lista) throw new Error("sw.js no tiene PRECACHE");
  return [...lista[1].matchAll(/"([^"]+)"/g)].map((m) => (m[1] === "./" ? "index.html" : m[1]));
}

export function huellaPrecache() {
  const h = createHash("sha1");
  for (const r of rutasPrecache()) {
    h.update(r);
    h.update(readFileSync(new URL(r, raiz)));
  }
  return h.digest("hex").slice(0, 8);
}
