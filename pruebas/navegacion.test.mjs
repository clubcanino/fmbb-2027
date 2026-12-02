import { test } from "node:test";
import assert from "node:assert/strict";
import { enlacesNavegacion } from "../js/navegacion.js";

test("los enlaces de navegación llevan a las coordenadas en Google Maps, Apple Plano y Waze", () => {
  const e = enlacesNavegacion(36.4645556, -6.1981703, "Plaza del Rey");
  assert.ok(e.google.startsWith("https://www.google.com/maps/dir/?api=1&destination=36.464556,-6.198170"));
  assert.ok(e.apple.startsWith("https://maps.apple.com/?daddr=36.464556,-6.198170"));
  assert.equal(e.waze, "https://waze.com/ul?ll=36.464556,-6.198170&navigate=yes");
});
