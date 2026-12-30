import { z } from "zod";
import { log } from "./actions";
import { getDb } from "./db";
import * as t from "./schema";

const id = z.string().min(1).max(60);
const text = (max: number) => z.string().max(max).default("");
const link = z.string().max(600).regex(/^https:\/\//);

export const Import = z.object({
  buyer: z.object({ pays: text(400), feels: text(400), fit: text(400), avoid: text(400) }).optional(),
  problems: z.array(z.object({ id, title: text(200), proof: text(1000), strength: text(60), position: z.number().int().default(0), sources: z.array(z.object({ name: text(100), url: link })).max(10).default([]) })).max(200).default([]),
  ideas: z.array(z.object({ id, headline: z.string().min(1).max(120), hook: text(400), buyer: text(100), problemId: id.nullish(), why: text(400), test: text(200), score: z.number().int().min(0).max(15).default(0), status: z.enum(t.IDEA_STATUS).default("new") })).max(500).default([]),
  pieces: z.array(z.object({ id, ideaId: id, kind: z.enum(t.KINDS), status: z.enum(t.PIECE_STATUS), body: text(8000), postOn: z.iso.date().nullish() })).max(2000).default([]),
  companies: z.array(z.object({ id, name: z.string().min(1).max(120), city: text(80), fact: text(300), url: link.nullish(), status: z.enum(t.COMPANY_STATUS).default("To check") })).max(1000).default([]),
  places: z.array(z.object({ id, name: z.string().min(1).max(80), who: text(200), how: text(300), proof: text(400), url: link.nullish(), status: z.enum(t.PLACE_STATUS).default("To check") })).max(200).default([]),
  rules: z.array(z.object({ id, body: z.string().min(1).max(240) })).max(200).default([]),
});

/** Adds content from a file. What is already in the room stays as it is. */
export async function runImport(d: z.output<typeof Import>, by: string) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    if (d.buyer) await tx.insert(t.settings).values({ key: "buyer", value: d.buyer }).onConflictDoNothing();
    if (d.problems.length) await tx.insert(t.problems).values(d.problems).onConflictDoNothing();
    if (d.ideas.length) await tx.insert(t.ideas).values(d.ideas.map((x) => ({ ...x, by: "claude" }))).onConflictDoNothing();
    if (d.pieces.length) await tx.insert(t.pieces).values(d.pieces).onConflictDoNothing();
    if (d.companies.length) await tx.insert(t.companies).values(d.companies.map((x) => ({ ...x, by: "claude" }))).onConflictDoNothing();
    if (d.places.length) await tx.insert(t.places).values(d.places.map((x) => ({ ...x, by: "claude" }))).onConflictDoNothing();
    if (d.rules.length) await tx.insert(t.rules).values(d.rules.map((x) => ({ ...x, by }))).onConflictDoNothing();
  });
  const parts = [[d.places.length, "places"], [d.companies.length, "companies"], [d.problems.length, "problems"], [d.ideas.length, "ideas"]].filter(([n]) => n).map((x) => x.join(" "));
  await log(`Imported ${parts.join(", ") || "a file"}`, by);
  return { ok: true };
}
