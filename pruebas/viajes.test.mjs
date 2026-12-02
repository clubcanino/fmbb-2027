import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("la guía de viajes tiene la estructura esperada y solo enlaces https o teléfonos", () => {
  const v = JSON.parse(readFileSync(new URL("../datos/viajes.json", import.meta.url), "utf8"));
  for (const k of ["autobuses", "taxis", "trenes", "aeropuertos"]) {
    assert.ok(Array.isArray(v[k]), k);
    for (const e of v[k]) {
      assert.ok(e.nombre, `${k}: nombre`);
      if (e.url) assert.match(e.url, /^https:\/\//, `${k}: ${e.nombre} url`);
      if (e.telefono) assert.match(String(e.telefono).replace(/\s/g, ""), /^\+?\d{9,12}$/, `${k}: ${e.nombre} teléfono`);
      if (e.comoLlegar) assert.match(e.comoLlegar, /^https:\/\//);
    }
  }
  for (const k of ["web", "turismo", "deportes"]) if (v.ayuntamiento[k]) assert.match(v.ayuntamiento[k], /^https:\/\//, `ayuntamiento.${k}`);
});
