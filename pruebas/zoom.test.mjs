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
