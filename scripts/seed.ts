import { existsSync, readFileSync } from "node:fs";
import { getDb } from "../lib/db";
import * as t from "../lib/schema";

// data/seed.json holds your own content and stays out of GitHub
const file = existsSync("data/seed.json") ? "data/seed.json" : "data/seed.example.json";
const s = JSON.parse(readFileSync(file, "utf8"));
const db = await getDb();
const add = async (table: Parameters<typeof db.insert>[0], rows?: Record<string, unknown>[]) => {
  if (rows?.length) await db.insert(table).values(rows as never).onConflictDoNothing();
};
await add(t.settings, s.buyer && [{ key: "buyer", value: s.buyer }]);
await add(t.problems, s.problems);
await add(t.ideas, s.ideas);
await add(t.pieces, s.pieces);
await add(t.companies, s.companies);
await add(t.places, s.places);
await add(t.rules, s.rules);
await add(t.activity, s.activity);
console.log(`Added the content of ${file}`);
process.exit(0);
