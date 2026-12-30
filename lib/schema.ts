import { date, integer, jsonb, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";

export const KINDS = ["poster", "post", "newsletter", "message", "film"] as const;
export const IDEA_STATUS = ["new", "change", "approved", "stopped"] as const;
export const PIECE_STATUS = ["queued", "locked", "draft", "approved", "live"] as const;
export const COMPANY_STATUS = ["To check", "Good fit", "Contacted", "Replied", "Demo", "Leave out"] as const;
export const PLACE_STATUS = ["To check", "Trying", "Works", "Later", "Stopped"] as const;

const now = (name: string) => timestamp(name, { withTimezone: true, mode: "string" }).notNull().defaultNow();

export const ideas = pgTable("ideas", {
  id: text().primaryKey(),
  headline: text().notNull(),
  hook: text().notNull().default(""),
  buyer: text().notNull().default(""),
  problemId: text("problem_id"),
  why: text().notNull().default(""),
  test: text().notNull().default(""),
  score: integer().notNull().default(0),
  status: text({ enum: IDEA_STATUS }).notNull().default("new"),
  sourceName: text("source_name"),
  sourceUrl: text("source_url"),
  by: text().notNull(),
  createdAt: now("created_at"),
});

/** Where the audience is, and how we reach them there. */
export const places = pgTable("places", {
  id: text().primaryKey(),
  name: text().notNull(),
  who: text().notNull().default(""),
  how: text().notNull().default(""),
  proof: text().notNull().default(""),
  url: text(),
  status: text({ enum: PLACE_STATUS }).notNull().default("To check"),
  enquiries: integer().notNull().default(0),
  by: text().notNull(),
  createdAt: now("created_at"),
});

export const pieces = pgTable(
  "pieces",
  {
    id: text().primaryKey(),
    ideaId: text("idea_id").notNull().references(() => ideas.id, { onDelete: "cascade" }),
    kind: text({ enum: KINDS }).notNull(),
    status: text({ enum: PIECE_STATUS }).notNull().default("queued"),
    body: text().notNull().default(""),
    postOn: date("post_on", { mode: "string" }),
    videoUrl: text("video_url"),
    placeId: text("place_id").references(() => places.id, { onDelete: "set null" }),
    createdAt: now("created_at"),
  },
  (t) => [unique("one_piece_per_kind").on(t.ideaId, t.kind)],
);

export const problems = pgTable("problems", {
  id: text().primaryKey(),
  title: text().notNull(),
  proof: text().notNull().default(""),
  strength: text().notNull().default(""),
  sources: jsonb().$type<{ name: string; url: string }[]>().notNull().default([]),
  position: integer().notNull().default(0),
});

export const companies = pgTable("companies", {
  id: text().primaryKey(),
  name: text().notNull(),
  city: text().notNull().default(""),
  fact: text().notNull().default(""),
  url: text(),
  status: text({ enum: COMPANY_STATUS }).notNull().default("To check"),
  by: text().notNull(),
  createdAt: now("created_at"),
});

export const rules = pgTable("rules", { id: text().primaryKey(), body: text().notNull(), by: text().notNull(), createdAt: now("created_at") });

export const notes = pgTable("notes", {
  id: text().primaryKey(),
  body: text().notNull(),
  reply: text(),
  ideaId: text("idea_id").references(() => ideas.id, { onDelete: "set null" }),
  by: text().notNull(),
  createdAt: now("created_at"),
});

export const activity = pgTable("activity", { id: text().primaryKey(), body: text().notNull(), by: text().notNull(), createdAt: now("created_at") });

export const weeks = pgTable("weeks", {
  start: date({ mode: "string" }).primaryKey(),
  reach: integer().notNull(),
  enquiries: integer().notNull(),
  calls: integer().notNull(),
  proposals: integer().notNull(),
  clients: integer().notNull(),
});

export const settings = pgTable("settings", { key: text().primaryKey(), value: jsonb().notNull() });

/** One row at most: the work Claude is doing now. */
export const job = pgTable("job", { slot: integer().primaryKey(), token: text().notNull(), label: text().notNull(), noteId: text("note_id"), startedAt: now("started_at") });
