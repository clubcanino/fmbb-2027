import { test } from "node:test";
import assert from "node:assert/strict";
import { urlDatos, esEjemplo, cabecerasPublicas } from "../js/supabase.js";

test("con Supabase configurado, los datos vienen del RPC datos_campeonato", () => {
  const u = urlDatos({ SUPABASE_URL: "https://abc.supabase.co", SUPABASE_KEY: "k", CAMPEONATO_ACTUAL: "nacionales-2027" });
  assert.equal(u, "https://abc.supabase.co/rest/v1/rpc/datos_campeonato?p_id=nacionales-2027");
  assert.equal(esEjemplo(u), false);
});

test("sin Supabase, los datos de ejemplo", () => {
  const u = urlDatos({ SUPABASE_URL: "", SUPABASE_KEY: "", CAMPEONATO_ACTUAL: "nacionales-2027" });
  assert.equal(u, "datos/ejemplo/nacionales-2027.json");
  assert.equal(esEjemplo(u), true);
});

test("las cabeceras públicas llevan la clave y aceptan JSON", () => {
  const h = cabecerasPublicas({ SUPABASE_KEY: "k" });
  assert.equal(h.apikey, "k");
  assert.equal(h.Authorization, "Bearer k");
  assert.equal(h.Accept, "application/json");
});
