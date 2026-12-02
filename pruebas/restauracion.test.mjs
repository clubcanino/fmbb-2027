import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("la lista de restauración tiene teléfono y enlaces seguros", () => {
  const r = JSON.parse(readFileSync(new URL("../datos/restauracion.json", import.meta.url), "utf8"));
  assert.ok(r.locales.length >= 15);
  for (const l of r.locales) {
    assert.ok(l.nombre && l.tipo);
    assert.match(l.telefono, /^\d{9}$/, `${l.nombre}: teléfono`);
    for (const k of ["web", "reserva", "domicilio", "recogida", "grupos"]) if (l[k]) assert.match(l[k], /^(https:\/\/|mailto:)/, `${l.nombre}: ${k}`);
  }
  assert.ok(r.locales.some((l) => l.reserva), "al menos uno con reserva");
  assert.ok(r.locales.some((l) => l.domicilio), "al menos uno con domicilio");
});
