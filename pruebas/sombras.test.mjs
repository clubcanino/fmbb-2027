import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const raiz = new URL("../js/", import.meta.url).pathname;
function archivos(dir) { return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? archivos(p) : p.endsWith(".js") ? [p] : []; }); }

test("ningún módulo tapa un nombre importado con un parámetro o variable local", () => {
  const problemas = [];
  for (const f of archivos(raiz)) {
    const src = readFileSync(f, "utf8");
    const importados = [...src.matchAll(/import\s*\{([^}]+)\}\s*from/g)].flatMap((m) => m[1].split(",").map((x) => x.trim().split(/\s+as\s+/).pop()).filter(Boolean));
    for (const nombre of importados) {
      const re = new RegExp(`(?:function\\s+\\w+\\s*\\([^)]*\\b${nombre}\\b[^)]*\\)\\s*\\{)|(?:\\([^()]*\\b${nombre}\\b[^()]*\\)\\s*=>)|(?:const|let|var)\\s+${nombre}\\b`);
      if (re.test(src)) problemas.push(`${f.replace(raiz, "js/")}: «${nombre}»`);
    }
  }
  assert.deepEqual(problemas, []);
});
