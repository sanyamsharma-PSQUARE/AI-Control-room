import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { Action, runAction } from "@/lib/actions";
import { answerNote, Busy, dailyRun, findCompanies, findIdeas, findPlaces, saveNote, Stopped, writeDrafts } from "@/lib/ai";
import { makeToken, readToken, same } from "@/lib/auth";
import { addDays, greeting, monday, today } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { Import, runImport } from "@/lib/import";
import { funnel } from "@/lib/funnel";
import * as t from "@/lib/schema";
import { readState } from "@/lib/state";
import { video } from "@/lib/video";
import { fakeClaude, useTool } from "./fake-claude";

let claude: Awaited<ReturnType<typeof fakeClaude>>;
const go = (a: Action) => runAction(Action.parse(a), "Asha");
const newIdea = async (headline = "Where did the cement go?") => (await go({ type: "idea.add", headline, hook: "Bags are missing" })).id!;

beforeAll(async () => {
  process.env.PGLITE_DIR = "memory://";
  claude = await fakeClaude();
  process.env.ANTHROPIC_BASE_URL = claude.url;
  process.env.ANTHROPIC_API_KEY = "test";
});
afterAll(() => claude.close());
beforeEach(async () => {
  const db = await getDb();
  for (const x of [t.job, t.notes, t.pieces, t.ideas, t.places, t.companies, t.rules, t.activity, t.weeks, t.settings]) await db.delete(x);
});

describe("video", () => {
  test("shared links become something that plays", () => {
    expect(video("https://drive.google.com/file/d/1AbC_def-9/view?usp=sharing")).toEqual({ kind: "frame", src: "https://drive.google.com/file/d/1AbC_def-9/preview" });
    expect(video("https://drive.google.com/open?id=1AbC_def-9")?.src).toBe("https://drive.google.com/file/d/1AbC_def-9/preview");
    for (const u of ["https://youtu.be/abcDEF12345", "https://www.youtube.com/watch?v=abcDEF12345", "https://youtube.com/shorts/abcDEF12345"]) expect(video(u)?.src).toBe("https://www.youtube-nocookie.com/embed/abcDEF12345");
    expect(video("https://a.b/film.mp4")?.kind).toBe("file");
    for (const u of ["javascript:alert(1)", "http://a.b/film.mp4", "https://drive.google.com.evil.com/file/d/1AbC_def-9/view", "x"]) expect(video(u)).toBeNull();
  });
  test("a new video goes to check, can be approved, and version 2 is checked again", async () => {
    const idea = await newIdea();
    await go({ type: "idea.status", id: idea, status: "approved" });
    const id = `${idea}-film`, film = async () => (await readState("Asha")).pieces.find((p) => p.id === id)!;
    await expect(go({ type: "piece.status", id, status: "approved" })).rejects.toThrow();
    await go({ type: "piece.video", id, url: "https://a.b/1.mp4" });
    expect((await film()).status).toBe("draft");
    await go({ type: "piece.status", id, status: "approved" });
    await go({ type: "piece.video", id, url: "https://a.b/2.mp4" });
    expect(await film()).toMatchObject({ status: "draft", videoUrl: "https://a.b/2.mp4" });
    await go({ type: "piece.video", id, url: null });
    expect((await film()).status).toBe("locked");
    await expect(go({ type: "piece.video", id: `${idea}-post`, url: "https://a.b/1.mp4" })).rejects.toThrow();
  });
});

describe("places", () => {
  test("Claude adds places to check, skips known ones and cannot approve them", async () => {
    await go({ type: "place.add", name: "LinkedIn" });
    const p = (name: string) => ({ name, who: "Owners", how: "Post", proof: "p", url: "https://a.b", status: "Works" });
    claude.use(() => ({ content: [useTool("save_places", { places: [p("linkedin"), p("Trade fairs")] })] }));
    await findPlaces();
    expect((await readState("Asha")).places.map((x) => [x.name, x.status])).toEqual([["LinkedIn", "To check"], ["Trade fairs", "To check"]]);
  });
  test("a piece gets a place, and a place keeps its enquiries", async () => {
    await go({ type: "place.add", name: "LinkedIn" });
    const id = await newIdea();
    await go({ type: "idea.status", id, status: "approved" });
    const place = (await readState("Asha")).places[0].id;
    await go({ type: "piece.place", id: `${id}-post`, placeId: place });
    await go({ type: "place.enquiries", id: place, enquiries: 4 });
    const s = await readState("Asha");
    expect(s.pieces.find((x) => x.kind === "post")!.placeId).toBe(place);
    expect(s.places[0].enquiries).toBe(4);
    await expect(go({ type: "piece.place", id: `${id}-post`, placeId: "nope" })).rejects.toThrow();
  });
});

describe("sign in", () => {
  test("a good token gives the name back", () => expect(readToken(makeToken("Asha"))).toBe("Asha"));
  test("a changed, old or empty token is refused", () => {
    const [v, s] = makeToken("Asha").split(".");
    const other = Buffer.from(JSON.stringify({ name: "Boss", exp: Date.now() + 1e9 })).toString("base64url");
    expect(readToken(`${other}.${s}`)).toBeNull();
    expect(readToken(`${v}.x`)).toBeNull();
    expect(readToken(makeToken("Asha", Date.now() - 40 * 864e5))).toBeNull();
    expect(readToken(undefined)).toBeNull();
  });
  test("texts are compared fully", () => { expect(same("abc", "abc")).toBe(true); expect(same("abc", "abcd")).toBe(false); });
});

describe("the board", () => {
  test("approving makes five pieces once, and undo removes them", async () => {
    const id = await newIdea();
    await go({ type: "idea.status", id, status: "approved" });
    await go({ type: "idea.status", id, status: "approved" });
    let s = await readState("Asha");
    expect(s.pieces).toHaveLength(5);
    expect(s.pieces.find((p) => p.kind === "film")!.status).toBe("locked");
    await go({ type: "idea.unapprove", id });
    s = await readState("Asha");
    expect(s.pieces).toHaveLength(0);
    expect(s.ideas[0].status).toBe("new");
  });
  test("an empty piece cannot be approved", async () => {
    const id = await newIdea();
    await go({ type: "idea.status", id, status: "approved" });
    await expect(go({ type: "piece.status", id: `${id}-post`, status: "approved" })).rejects.toThrow();
  });
  test("buyer fields are kept apart", async () => {
    await go({ type: "buyer.set", field: "pays", value: "Owner" });
    await go({ type: "buyer.set", field: "fit", value: "3 sites" });
    expect((await readState("Asha")).buyer).toEqual({ pays: "Owner", fit: "3 sites" });
  });
  test("a file can be imported twice without copies, and a bad file changes nothing", async () => {
    const file = Import.parse({ ideas: [{ id: "a", headline: "One" }], pieces: [{ id: "a-post", ideaId: "a", kind: "post", status: "draft", body: "Hi" }], rules: [{ id: "r", body: "Be true" }] });
    await runImport(file, "Asha");
    await go({ type: "idea.edit", id: "a", headline: "Mine", hook: "" });
    await runImport(file, "Asha");
    const s = await readState("Asha");
    expect(s.ideas.map((i) => i.headline)).toEqual(["Mine"]);
    expect(s.pieces).toHaveLength(1);
    expect(Import.safeParse({ companies: [{ id: "x", name: "X", url: "javascript:alert(1)" }] }).success).toBe(false);
  });
  test("a week can be corrected, and bad input is refused", async () => {
    const w = { type: "week.save", start: "2026-12-28", reach: 100, enquiries: 1, calls: 1, proposals: 0, clients: 0 } as const;
    await go(w);
    await go({ ...w, enquiries: 5 });
    expect((await readState("Asha")).weeks).toMatchObject([{ enquiries: 5 }]);
    expect(Action.safeParse({ ...w, reach: -1 }).success).toBe(false);
    expect(Action.safeParse({ type: "piece.date", id: "x", postOn: "2026-99-99" }).success).toBe(false);
  });
});

describe("Claude", () => {
  const drafts = { poster: "Head\nLine", post: "Post", newsletter: "News", message: "Hi" };
  const approved = async () => { const id = await newIdea(); await go({ type: "idea.status", id, status: "approved" }); return id; };

  test("writes drafts, and never touches a posted piece", async () => {
    const id = await approved();
    await go({ type: "piece.text", id: `${id}-post`, body: "Mine" });
    await go({ type: "piece.status", id: `${id}-post`, status: "live" });
    claude.use(() => ({ content: [useTool("save_drafts", drafts)] }));
    await writeDrafts(id, ["poster", "post", "newsletter", "message"]);
    const s = await readState("Asha");
    expect(s.pieces.find((p) => p.kind === "post")).toMatchObject({ body: "Mine", status: "live" });
    expect(s.pieces.find((p) => p.kind === "poster")).toMatchObject({ body: "Head\nLine", status: "draft" });
    expect(s.job).toBeNull();
  });
  test("continues after a paused search and saves ideas", async () => {
    let n = 0;
    claude.use(() => (n++ ? { content: [useTool("save_ideas", { ideas: [{ headline: "Steel left at night", hook: "h", score: 11, source_url: "https://a.b", problem: "no-such" }] })] } : { content: [{ type: "text", text: "Searching" }], stop_reason: "pause_turn" }));
    await findIdeas();
    expect((await readState("Asha")).ideas[0]).toMatchObject({ headline: "Steel left at night", status: "new", problemId: null, sourceName: "Source", by: "claude" });
    expect(claude.calls[0].tools.some((x) => x.name === "web_search")).toBe(true);
  });
  test("gets a second chance after bad input", async () => {
    let n = 0;
    claude.use(() => ({ content: [useTool("save_ideas", { ideas: [{ headline: "Ok", hook: "", score: n++ ? 9 : 99 }] })] }));
    await findIdeas();
    expect((await readState("Asha")).ideas).toHaveLength(1);
    expect(claude.calls).toHaveLength(2);
  });
  test("skips companies that are already listed", async () => {
    await go({ type: "company.add", name: "Consort Builders" });
    const c = (name: string) => ({ name, city: "Mohali", fact: "f", url: "https://a.b" });
    claude.use(() => ({ content: [useTool("save_companies", { companies: [c("consort builders"), c("New One")] })] }));
    await findCompanies();
    expect((await readState("Asha")).companies.map((x) => x.name)).toEqual(["Consort Builders", "New One"]);
  });
  test("answers a message and changes the idea, but cannot take back an approval", async () => {
    const id = await approved();
    const note = await saveNote("Talk about steel", "Asha", id);
    let n = 0;
    claude.use(() => (n++ ? { content: [{ type: "text", text: "Changed to steel." }] } : { content: [useTool("change_idea", { id, headline: "Where did the steel go?" })] }));
    await answerNote(note);
    const s = await readState("Asha");
    expect(s.notes[0].reply).toBe("Changed to steel.");
    expect(s.ideas[0]).toMatchObject({ headline: "Where did the steel go?", status: "approved" });
  });
  test("does one job at a time, and Stop prevents saving", async () => {
    const id = await approved();
    claude.use(() => ({ wait: 500, content: [useTool("save_drafts", drafts)] }));
    const first = writeDrafts(id, ["poster"]).catch((e) => e);
    await new Promise((r) => setTimeout(r, 200));
    await expect(findIdeas()).rejects.toBeInstanceOf(Busy);
    await go({ type: "job.stop" });
    expect(await first).toBeInstanceOf(Stopped);
    expect((await readState("Asha")).pieces.every((p) => p.body === "")).toBe(true);
  });
  test("a failed job frees the room and keeps the message", async () => {
    const note = await saveNote("Hello", "Asha");
    claude.use(() => ({ status: 401, content: [] }));
    await expect(answerNote(note)).rejects.toMatchObject({ status: 401 });
    const s = await readState("Asha");
    expect(s.job).toBeNull();
    expect(s.notes[0].reply).toBeNull();
  });
  test("a job that died is cleared", async () => {
    await (await getDb()).insert(t.job).values({ slot: 1, token: "x", label: "Old", startedAt: new Date(Date.now() - 36e5).toISOString() });
    expect((await readState("Asha")).job).toBeNull();
  });
  test("the daily run answers messages and writes drafts, with ideas only on Monday", async () => {
    const id = await approved();
    await saveNote("Hello", "Asha");
    claude.use((b) => {
      const has = (n: string) => b.tools.some((x) => x.name === n);
      return { content: [has("save_drafts") ? useTool("save_drafts", drafts) : has("save_ideas") ? useTool("save_ideas", { ideas: [{ headline: "New", hook: "" }] }) : { type: "text", text: "Hi" }] };
    });
    expect(await dailyRun(new Date("2026-12-29T03:30:00Z"))).toEqual(["Claude answered", "4 drafts to check"]);
    expect(await dailyRun(new Date("2027-01-04T03:30:00Z"))).toEqual(["1 new idea to decide"]);
    const [i] = await (await getDb()).select().from(t.ideas).where(eq(t.ideas.id, id));
    expect(i.status).toBe("approved");
  });
});

describe("numbers", () => {
  test("finds the weakest step", () => {
    expect(funnel({ reach: 4000, enquiries: 12, calls: 8, proposals: 4, clients: 1 }).weak).toBe(1);
    expect(funnel({ reach: 100, enquiries: 5, calls: 5, proposals: 5, clients: 5 }).weak).toBe(-1);
    expect(funnel(undefined).weak).toBe(-1);
  });
  test("days follow India, and the week starts on Monday", () => {
    expect(today(new Date("2026-12-28T20:00:00Z"))).toBe("2026-12-29");
    expect(greeting(new Date("2026-12-29T03:30:00Z"))).toBe("Good morning");
    expect(monday(0, "2027-01-03")).toBe("2026-12-28");
    expect(monday(1, "2026-12-28")).toBe("2027-01-04");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
