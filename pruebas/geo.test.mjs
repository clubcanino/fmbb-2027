import { test } from "node:test";
import assert from "node:assert/strict";
import { ajusteAfin, distanciaMetros, situar } from "../js/geo.js";

// Tres puntos de calibración: lat/lng reales ↔ x/y (%) sobre el plano
const calibracion = [
  { lat: 36.47012, lng: -6.20745, x: 24, y: 84 },
  { lat: 36.46988, lng: -6.20930, x: 34.5, y: 66 },
  { lat: 36.47063, lng: -6.21047, x: 45.5, y: 68 },
];

test("el ajuste afín devuelve exactamente los puntos de calibración", () => {
  const f = ajusteAfin(calibracion);
  for (const p of calibracion) {
    const r = f.aPlano(p.lat, p.lng);
    assert.ok(Math.abs(r.x - p.x) < 0.01 && Math.abs(r.y - p.y) < 0.01, `${JSON.stringify(r)} ≠ ${p.x},${p.y}`);
    const c = f.aCoordenadas(p.x, p.y);
    assert.ok(Math.abs(c.lat - p.lat) < 1e-6 && Math.abs(c.lng - p.lng) < 1e-6);
  }
});

test("con menos de tres puntos no se puede calibrar", () => {
  assert.throws(() => ajusteAfin(calibracion.slice(0, 2)));
});

test("la distancia entre el estadio y el centro comercial es de unos 300 m", () => {
  const d = distanciaMetros(36.47012, -6.20745, 36.47063, -6.21047);
  assert.ok(d > 250 && d < 350, `${d} m`);
});

test("situar: dentro de la zona da posición en el plano; fuera, la distancia", () => {
  const geo = { calibracion, centro: { lat: 36.47012, lng: -6.20745 }, radioMetros: 1200 };
  const dentro = situar(36.47000, -6.20900, geo);
  assert.equal(dentro.enZona, true);
  assert.ok(dentro.x > 0 && dentro.x < 100 && dentro.y > 0 && dentro.y < 100);
  const fuera = situar(36.5300, -6.2900, geo); // Cádiz
  assert.equal(fuera.enZona, false);
  assert.ok(fuera.distanciaMetros > 5000);
  assert.equal(fuera.x, null);
});

test("situar: dentro del radio pero fuera del dibujo se marca fueraDelPlano", () => {
  const geo = { calibracion, centro: { lat: 36.47012, lng: -6.20745 }, radioMetros: 1200 };
  const r = situar(36.4760, -6.2000, geo);
  assert.equal(r.enZona, true);
  assert.equal(r.fueraDelPlano, true);
});
