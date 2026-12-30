import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, newId } from "./db";
import { short } from "./dates";
import * as t from "./schema";

const id = z.string().min(1).max(60);
const line = (max: number) => z.string().trim().max(max);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => !Number.isNaN(Date.parse(v)), "Not a date");
const count = z.number().int().min(0).max(1e9);

export const Action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("idea.add"), headline: line(120).min(1), hook: line(400).default("") }),
  z.object({ type: z.literal("idea.edit"), id, headline: line(120).min(1), hook: line(400) }),
  z.object({ type: z.literal("idea.status"), id, status: z.enum(t.IDEA_STATUS) }),
  z.object({ type: z.literal("idea.unapprove"), id }),
  z.object({ type: z.literal("piece.text"), id, body: z.string().max(8000) }),
  z.object({ type: z.literal("piece.status"), id, status: z.enum(["draft", "approved", "live"]) }),
  z.object({ type: z.literal("piece.date"), id, postOn: day.nullable() }),
  z.object({ type: z.literal("piece.video"), id, url: z.string().max(600).regex(/^https:\/\//).nullable() }),
  z.object({ type: z.literal("piece.place"), id, placeId: id.nullable() }),
  z.object({ type: z.literal("place.add"), name: line(80).min(1), who: line(200).default(""), how: line(300).default("") }),
  z.object({ type: z.literal("place.status"), id, status: z.enum(t.PLACE_STATUS) }),
  z.object({ type: z.literal("place.enquiries"), id, enquiries: count }),
  z.object({ type: z.literal("company.add"), name: line(120).min(1), city: line(80).default(""), fact: line(300).default("") }),
  z.object({ type: z.literal("company.status"), id, status: z.enum(t.COMPANY_STATUS) }),
  z.object({ type: z.literal("buyer.set"), field: z.enum(["pays", "feels", "fit", "avoid"]), value: line(400) }),
  z.object({ type: z.literal("rule.add"), body: line(240).min(1) }),
  z.object({ type: z.literal("rule.remove"), id }),
  z.object({ type: z.literal("week.save"), start: day, reach: count, enquiries: count, calls: count, proposals: count, clients: count }),
  z.object({ type: z.literal("job.stop") }),
]);
export type Action = z.input<typeof Action>;

export async function log(body: string, by: string) {
  await (await getDb()).insert(t.activity).values({ id: newId(), body, by });
}

export class NotFound extends Error {}
const one = <T>(rows: T[]) => {
  if (!rows[0]) throw new NotFound("This was changed or removed. Reload the page.");
  return rows[0];
};
const NAME = { poster: "Poster", post: "Social post", newsletter: "Newsletter", message: "Message", film: "Film script" };

export async function runAction(a: z.output<typeof Action>, by: string): Promise<{ id?: string }> {
  const db = await getDb();
  switch (a.type) {
    case "idea.add": {
      const id = newId();
      await db.insert(t.ideas).values({ id, headline: a.headline, hook: a.hook, by });
      await log(`Added the idea “${a.headline}”`, by);
      return { id };
    }
    case "idea.edit":
      one(await db.update(t.ideas).set({ headline: a.headline, hook: a.hook }).where(eq(t.ideas.id, a.id)).returning());
      await log(`Edited “${a.headline}”`, by);
      return {};
    case "idea.status": {
      const i = await db.transaction(async (tx) => {
        const row = one(await tx.update(t.ideas).set({ status: a.status }).where(eq(t.ideas.id, a.id)).returning());
        if (a.status === "approved")
          await tx.insert(t.pieces)
            .values(t.KINDS.map((kind) => ({ id: `${row.id}-${kind}`, ideaId: row.id, kind, status: kind === "film" ? ("locked" as const) : ("queued" as const) })))
            .onConflictDoNothing();
        return row;
      });
      if (a.status !== "change") await log(`${{ approved: "Approved", stopped: "Stopped", new: "Opened again" }[a.status]} “${i.headline}”`, by);
      return {};
    }
    case "idea.unapprove": {
      const i = await db.transaction(async (tx) => {
        const row = one(await tx.update(t.ideas).set({ status: "new" }).where(eq(t.ideas.id, a.id)).returning());
        await tx.delete(t.pieces).where(eq(t.pieces.ideaId, a.id));
        await tx.delete(t.job);
        return row;
      });
      await log(`Took back the approval of “${i.headline}”`, by);
      return {};
    }
    case "piece.text":
      one(await db.update(t.pieces).set({ body: a.body }).where(eq(t.pieces.id, a.id)).returning());
      return {};
    case "piece.status": {
      const p = one(await db.update(t.pieces).set({ status: a.status }).where(and(eq(t.pieces.id, a.id), sql`(${t.pieces.body} <> '' or ${t.pieces.videoUrl} is not null)`)).returning());
      const [i] = await db.select().from(t.ideas).where(eq(t.ideas.id, p.ideaId));
      await log(`${NAME[p.kind]} ${{ draft: "back to check", approved: "approved", live: "posted" }[a.status]}: “${i?.headline ?? ""}”`, by);
      return {};
    }
    case "piece.date":
      one(await db.update(t.pieces).set({ postOn: a.postOn }).where(eq(t.pieces.id, a.id)).returning());
      return {};
    case "piece.video": {
      // A new video always goes back to check, and a posted one stays as it is
      const p = one(await db.update(t.pieces).set({ videoUrl: a.url, status: a.url ? "draft" : sql`case when ${t.pieces.body} = '' then 'locked' else 'draft' end` })
        .where(and(eq(t.pieces.id, a.id), eq(t.pieces.kind, "film"), sql`${t.pieces.status} <> 'live'`)).returning());
      const [i] = await db.select().from(t.ideas).where(eq(t.ideas.id, p.ideaId));
      await log(`${a.url ? "Added" : "Removed"} the video: “${i?.headline ?? ""}”`, by);
      return {};
    }
    case "piece.place":
      if (a.placeId) one(await db.select().from(t.places).where(eq(t.places.id, a.placeId)));
      one(await db.update(t.pieces).set({ placeId: a.placeId }).where(eq(t.pieces.id, a.id)).returning());
      return {};
    case "place.add":
      await db.insert(t.places).values({ id: newId(), name: a.name, who: a.who, how: a.how, by });
      return {};
    case "place.status": {
      const p = one(await db.update(t.places).set({ status: a.status }).where(eq(t.places.id, a.id)).returning());
      await log(`Set the place “${p.name}” to ${a.status}`, by);
      return {};
    }
    case "place.enquiries":
      one(await db.update(t.places).set({ enquiries: a.enquiries }).where(eq(t.places.id, a.id)).returning());
      return {};
    case "company.add":
      await db.insert(t.companies).values({ id: newId(), name: a.name, city: a.city, fact: a.fact, by });
      return {};
    case "company.status":
      one(await db.update(t.companies).set({ status: a.status }).where(eq(t.companies.id, a.id)).returning());
      return {};
    case "buyer.set":
      await db.insert(t.settings).values({ key: "buyer", value: { [a.field]: a.value } })
        .onConflictDoUpdate({ target: t.settings.key, set: { value: sql`${t.settings.value} || excluded.value` } });
      return {};
    case "rule.add":
      await db.insert(t.rules).values({ id: newId(), body: a.body, by });
      return {};
    case "rule.remove":
      await db.delete(t.rules).where(eq(t.rules.id, a.id));
      return {};
    case "week.save": {
      const { type: _, ...week } = a;
      await db.insert(t.weeks).values(week).onConflictDoUpdate({ target: t.weeks.start, set: week });
      await log(`Saved results for the week of ${short(a.start)}`, by);
      return {};
    }
    case "job.stop":
      await db.delete(t.job);
      return {};
  }
}
