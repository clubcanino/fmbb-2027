import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";

const raiz = resolve(new URL("../js", import.meta.url).pathname);
function archivos(dir) { return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? archivos(p) : p.endsWith(".js") ? [p] : []; }); }
function exportsDe(ruta) {
  const s = readFileSync(ruta, "utf8");
  const nombres = new Set();
  for (const m of s.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/g)) nombres.add(m[1]);
  for (const m of s.matchAll(/export\s*\{([^}]*)\}/g)) for (const n of m[1].split(",")) { const x = n.trim().split(/\s+as\s+/).pop(); if (x) nombres.add(x); }
  return nombres;
}

test("cada import entre módulos de la app apunta a un archivo que existe y exporta ese nombre", () => {
  const fallos = [];
  for (const ruta of archivos(raiz)) {
    const s = readFileSync(ruta, "utf8");
    for (const m of s.matchAll(/import\s*\{([^}]*)\}\s*from\s*"(\.[^"]+)"/g)) {
      if (!m[2].endsWith(".js")) continue;
      const destino = resolve(dirname(ruta), m[2]);
      let exp;
      try { exp = exportsDe(destino); } catch { fallos.push(`${ruta}: no existe ${m[2]}`); continue; }
      for (const n of m[1].split(",")) { const x = n.trim().split(/\s+as\s+/)[0].trim(); if (x && !exp.has(x)) fallos.push(`${ruta.replace(raiz, "js")}: «${x}» no está en ${m[2]}`); }
    }
  }
  assert.deepEqual(fallos, []);
});

test("cada pantalla importa los ayudantes de ui.js que usa (el, montar, titulo, fichaBinomio, bandera…)", () => {
  const ayudantes = ["el", "montar", "titulo", "fichaBinomio", "etiquetaEstado", "bandera", "nombrePais", "formatoDia", "horaCorta"];
  const fallos = [];
  for (const ruta of archivos(join(raiz, "pantallas"))) {
    const s = readFileSync(ruta, "utf8");
    const imp = s.match(/import\s*\{([^}]*)\}\s*from\s*"\.\.\/ui\.js"/);
    const importados = new Set(imp ? imp[1].split(",").map((x) => x.trim().split(/\s+as\s+/).pop()) : []);
    for (const a of ayudantes) {
      const usado = new RegExp(`(^|[^\\w.])${a}\\(`).test(s);
      if (usado && !importados.has(a)) fallos.push(`${ruta.replace(raiz, "js")}: usa ${a}() sin importarlo`);
    }
  }
  assert.deepEqual(fallos, []);
});
