import { readFileSync } from "node:fs";
import { join } from "node:path";

import { run, unitsFromTable } from "./field-core.mjs";
import type { Definition, FieldResult } from "./field-types";

// Read once, at build time: the Austin recipe, the public unit file, and a draft recipe for a second city.
const DATA = join(process.cwd(), "..", "data", "field");
const read = (f: string) => readFileSync(join(DATA, f), "utf8");

export function loadField() {
  const definitionText = read("processes/austin-tx.v1.json"), draftText = read("processes/houston-tx.draft.json");
  const definition: Definition = JSON.parse(definitionText), draft: Definition = JSON.parse(draftText);
  const table = JSON.parse(read("austin-tx.units.json")) as { asOf: string; built: string; columns: string[]; units: (string | null)[][]; zipPoints: Record<string, [number, number]>; zipShapes: Record<string, [number, number][][]>; source: { title: string; url: string; filter: string }; privacy: string };
  const result: FieldResult = run(definition, unitsFromTable(table), table.asOf);
  return { definition, definitionText, draft, draftText, table, result };
}
