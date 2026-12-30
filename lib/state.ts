import { desc, eq, lt } from "drizzle-orm";
import { getDb } from "./db";
import { aiReady } from "./ai";
import * as t from "./schema";

export const JOB_MINUTES = 6;
export type Buyer = Partial<Record<"pays" | "feels" | "fit" | "avoid", string>>;

export async function readState(me: string) {
  const db = await getDb();
  await db.delete(t.job).where(lt(t.job.startedAt, new Date(Date.now() - JOB_MINUTES * 6e4).toISOString()));
  const [ideas, pieces, problems, companies, places, rules, notes, activity, weeks, buyer, job] = await Promise.all([
    db.select().from(t.ideas).orderBy(desc(t.ideas.score), t.ideas.createdAt),
    db.select().from(t.pieces),
    db.select().from(t.problems).orderBy(t.problems.position),
    db.select().from(t.companies).orderBy(t.companies.createdAt),
    db.select().from(t.places).orderBy(t.places.createdAt, t.places.name),
    db.select().from(t.rules).orderBy(t.rules.createdAt),
    db.select().from(t.notes).orderBy(desc(t.notes.createdAt)).limit(40),
    db.select().from(t.activity).orderBy(desc(t.activity.createdAt)).limit(40),
    db.select().from(t.weeks).orderBy(desc(t.weeks.start)).limit(4),
    db.select().from(t.settings).where(eq(t.settings.key, "buyer")),
    db.select().from(t.job),
  ]);
  return {
    me, ai: aiReady(), ideas, pieces, problems, companies, places, rules, notes, activity, weeks,
    buyer: (buyer[0]?.value ?? {}) as Buyer,
    job: job[0] ? { label: job[0].label, noteId: job[0].noteId } : null,
  };
}
export type State = Awaited<ReturnType<typeof readState>>;
