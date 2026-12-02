import { test } from "node:test";
import assert from "node:assert/strict";
import { limitarZoom, desplazamientoTrasZoom } from "../js/zoom.js";

test("el zoom se mantiene entre 1 (entero) y 4", () => {
  assert.equal(limitarZoom(0.5), 1);
  assert.equal(limitarZoom(2.5), 2.5);
  assert.equal(limitarZoom(9), 4);
});

test("al ampliar, el punto bajo el dedo se queda en el mismo sitio de la pantalla", () => {
  // el dedo está a 100 px del borde izquierdo del marco; el plano tenía scroll 50 y zoom 1 → 2
  const { scrollLeft } = desplazamientoTrasZoom({ scrollLeft: 50, scrollTop: 0, x: 100, y: 0, zAntes: 1, zDespues: 2 });
  // el punto del plano bajo el dedo estaba en 150 (50+100); a zoom 2 está en 300; para que siga a 100 px del borde: scroll 200
  assert.equal(scrollLeft, 200);
});

test("en pantallas estrechas el plano arranca ampliado sobre la zona deportiva; en anchas, entero", async () => {
  const { encuadreInicial } = await import("../js/zoom.js");
  assert.deepEqual(encuadreInicial({ anchoMarco: 900, altoMarco: 450 }), { z: 1, scrollLeft: 0, scrollTop: 0 });
  const e = encuadreInicial({ anchoMarco: 400, altoMarco: 200 });
  assert.equal(e.z, 1.8);
  // el plano ampliado mide 720 px de ancho; la zona deportiva está centrada en el 32 % → 230 px; centrada en un marco de 400 → scroll 30
  assert.equal(e.scrollLeft, 30);
  assert.equal(e.scrollTop, Math.round(0.6 * 360 - 100));
});
