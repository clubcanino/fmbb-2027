import { test } from "node:test";
import assert from "node:assert/strict";
import { hijosLimpios } from "../js/ui.js";

test("hijosLimpios aplana listas y quita null, undefined y false", () => {
  assert.deepEqual(hijosLimpios(["a", null, ["b", undefined, ["c"]], false, 0]), ["a", "b", "c", 0]);
});
