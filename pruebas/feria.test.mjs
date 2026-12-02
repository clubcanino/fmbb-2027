import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { enlaceWhatsApp } from "../js/feria.js";

test("los expositores de la Feria tienen nombre, WhatsApp con prefijo y logo existente", () => {
  const f = JSON.parse(readFileSync(new URL("../datos/feria.json", import.meta.url), "utf8"));
  assert.ok(f.expositores.length >= 2);
  for (const e of f.expositores) {
    assert.ok(e.nombre && e.id);
    assert.match(e.whatsapp, /^\d{10,15}$/, `${e.nombre}: WhatsApp sin prefijo internacional o con símbolos`);
    assert.ok(existsSync(new URL(`../${e.logo}`, import.meta.url)), `${e.nombre}: falta el logo ${e.logo}`);
  }
});

test("el enlace de WhatsApp abre el chat con el número y un saludo", () => {
  const u = new URL(enlaceWhatsApp("34606301096", "Hola"));
  assert.equal(u.hostname, "wa.me");
  assert.equal(u.pathname, "/34606301096");
  assert.equal(u.searchParams.get("text"), "Hola");
});
