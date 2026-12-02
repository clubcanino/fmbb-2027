// Junta db/01..04 en db/_todo.sql para pegarlo de una vez en el SQL Editor de Supabase.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const dir = new URL("../db/", import.meta.url);
const archivos = readdirSync(dir).filter((f) => /^\d\d_.*\.sql$/.test(f)).sort();
const todo = archivos.map((f) => `-- ===== ${f} =====\n${readFileSync(new URL(f, dir), "utf8")}`).join("\n\n");
writeFileSync(new URL("_todo.sql", dir), todo);
console.log("db/_todo.sql:", archivos.join(", "), `(${todo.length} caracteres)`);
