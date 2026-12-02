// Escribe en sw.js la VERSION con la huella actual: `npm run huella`. Se ejecuta antes de cada publicación.
import { readFileSync, writeFileSync } from "node:fs";
import { huellaPrecache } from "./huella.mjs";

const ruta = new URL("../sw.js", import.meta.url);
const sw = readFileSync(ruta, "utf8");
const nueva = `e1-${huellaPrecache()}`;
const actual = sw.match(/const VERSION = "([^"]+)"/)[1];
if (actual === nueva) { console.log(`sw.js ya está en ${nueva}`); process.exit(0); }
writeFileSync(ruta, sw.replace(/const VERSION = "[^"]+"/, `const VERSION = "${nueva}"`));
console.log(`sw.js: ${actual} → ${nueva}`);
