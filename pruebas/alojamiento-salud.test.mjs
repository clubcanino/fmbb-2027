import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const lee = (f) => JSON.parse(readFileSync(new URL(`../datos/${f}`, import.meta.url), "utf8"));

test("alojamientos: nombre, zona y contactos bien formados", () => {
  const a = lee("alojamiento.json");
  assert.ok(a.alojamientos.length >= 2);
  for (const x of a.alojamientos) {
    assert.ok(x.nombre && ["bahiaSur", "fuera"].includes(x.zona), x.nombre);
    if (x.telefono) assert.match(x.telefono, /^\d{9}$/, `${x.nombre}: teléfono`);
    if (x.whatsapp) assert.match(x.whatsapp, /^\d{10,15}$/, `${x.nombre}: whatsapp`);
    for (const k of ["web", "reserva"]) if (x[k]) assert.match(x[k], /^https:\/\//, `${x.nombre}: ${k}`);
  }
});

test("salud: urgencias y veterinarias con teléfono y enlaces seguros", () => {
  const s = lee("salud.json");
  assert.ok(s.urgencias.some((u) => u.telefono === "112"));
  for (const u of [...s.urgencias, ...s.veterinarias]) {
    assert.ok(u.nombre, "nombre");
    for (const k of ["telefono", "telefono2"]) if (u[k]) assert.match(String(u[k]).replace(/[\s+]/g, ""), /^\d{3,12}$/, `${u.nombre}: ${k}`);
    if (u.web) assert.match(u.web, /^https:\/\//, `${u.nombre}: web`);
  }
});
