import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

test("patrocinadores: niveles con lista, logos existentes cuando se indican y webs https", () => {
  const p = JSON.parse(readFileSync(new URL("../datos/patrocinadores.json", import.meta.url), "utf8"));
  assert.ok(p.niveles.length >= 1);
  for (const n of p.niveles) {
    assert.ok(n.id && n.nombre && Array.isArray(n.patrocinadores), n.id);
    for (const s of n.patrocinadores) {
      assert.ok(s.id && s.nombre, `${n.id}: patrocinador sin nombre`);
      if (s.logo) assert.ok(existsSync(new URL(`../${s.logo}`, import.meta.url)), `${s.nombre}: falta el logo ${s.logo}`);
      if (s.web) assert.match(s.web, /^https:\/\//, `${s.nombre}: web`);
    }
  }
});
