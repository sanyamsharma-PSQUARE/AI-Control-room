"use client";
import { CaretRight, UploadSimple } from "@phosphor-icons/react";
import { greeting, short, today } from "@/lib/dates";
import type { View } from "@/lib/views";
import { State } from "./State";
import { KIND, send, useRoom, type Kind, type Piece } from "./useRoom";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const ORDER = Object.keys(KIND) as Kind[];
const byKind = (a: Piece, b: Piece) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind);

export function Overview() {
  const { s, go, need, check, openIdea, openPiece, setForm } = useRoom();
  if (!s.ideas.length) return <Setup />;
  const n = (status: string) => s.pieces.filter((p) => p.status === status).length;
  const ready = s.pieces.filter((p) => p.status === "approved").sort(byKind);
  const drafts = [...check].sort(byKind);
  // One clear next step: finish drafts first, then decide on ideas, then post
  const next: [string, string, () => void] = drafts.length
    ? [`${count(drafts.length, "draft")} ${drafts.length === 1 ? "is" : "are"} ready for your check.`, "Start checking", () => openPiece(drafts[0].id)]
    : need.length ? [`${count(need.length, "idea")} ${need.length === 1 ? "needs" : "need"} your decision.`, "Start deciding", () => openIdea(need[0].id)]
    : ready.length ? [`${count(ready.length, "piece")} ${ready.length === 1 ? "is" : "are"} ready to post.`, "See what to post", () => openPiece(ready[0].id)]
    : ["Nothing is waiting for you.", "Add an idea", () => setForm("idea")];
  const flow: [View, string, number][] = [
    ["ideas", "To decide", need.length], ["content", "To write", n("queued")], ["content", "To check", check.length],
    ["content", "Ready", ready.length], ["content", "Posted", n("live")], ["results", "Enquiries", s.weeks[0]?.enquiries ?? 0],
  ];
  const now = drafts.length ? 2 : need.length ? 0 : ready.length ? 3 : -1;
  const campaigns = s.ideas.flatMap((i) => { const d = drafts.filter((p) => p.ideaId === i.id); return d.length ? [{ i, d }] : []; });
  const soon = s.pieces.filter((p) => p.postOn && p.postOn >= today() && p.status !== "live").sort((a, b) => a.postOn!.localeCompare(b.postOn!)).slice(0, 4);
  return (
    <>
      <div id="hello">
        <p className="soft" suppressHydrationWarning>{greeting()}, {s.me.split(" ")[0]}</p>
        <h2 className="display">{next[0]}</h2>
        <button className="btn p" onClick={next[2]}>{next[1]}</button>
      </div>
      <ol id="flow" className="grid" aria-label="Where the work is">
        {flow.map(([v, label, num], i) => (
          <li key={label} className={i === now ? "now" : num ? "" : "zero"}>
            <a href={`/${v}`} onClick={(e) => { e.preventDefault(); go(v); }}><b>{num.toLocaleString("en-IN")}</b><span>{label}</span></a>
          </li>
        ))}
      </ol>
      <div className="grid">
        <div className="g4">
          {!!campaigns.length && (
            <section>
              <div className="head"><h3>Drafts to check</h3></div>
              <ul className="rows">{campaigns.map(({ i, d }) => <Row key={i.id} of="draft" title={i.headline} text={d.map((p) => KIND[p.kind]).join(", ")} onClick={() => openPiece(d[0].id)} />)}</ul>
            </section>
          )}
          {!!need.length && (
            <section className={campaigns.length ? "sec" : ""}>
              <div className="head"><h3>Ideas to decide</h3>{need.length > 4 && <button className="btn q" onClick={() => go("ideas")}>See all {need.length}</button>}</div>
              <ul className="rows">{need.slice(0, 4).map((i) => <Row key={i.id} of="new" title={i.headline} onClick={() => openIdea(i.id)} />)}</ul>
            </section>
          )}
          {!campaigns.length && !need.length && <p className="soft">New ideas and drafts appear here when they need you.</p>}
        </div>
        <section className="g2">
          <div className="head"><h3>Coming up</h3></div>
          {soon.length ? (
            <ul className="rows">
              {soon.map((p) => (
                <li key={p.id}>
                  <button className="row" onClick={() => openPiece(p.id)}><span className="small soft date">{short(p.postOn!)}</span><span className="grow">{KIND[p.kind]}</span></button>
                </li>
              ))}
            </ul>
          ) : <p className="soft">Give a draft a date and it appears here.</p>}
        </section>
      </div>
    </>
  );
}

const Row = ({ title, text, of, onClick }: { title: string; text?: string; of?: "new" | "draft"; onClick: () => void }) => (
  <li><button className="row" onClick={onClick}>{of && <State of={of} />}<span className="grow">{title}{text && <><br /><span className="small soft">{text}</span></>}</span><CaretRight size={16} /></button></li>
);

/** The first screen of a new room. */
function Setup() {
  const { s, go, setForm, say, refresh } = useRoom();
  const load = async (file?: File) => {
    if (!file) return;
    try { await send("/api/import", JSON.parse(await file.text())); await refresh(); say("Your content is here"); } catch (e) { say(e instanceof SyntaxError ? "This is not a room file" : (e as Error).message); }
  };
  return (
    <div id="hello">
      <p className="soft" suppressHydrationWarning>{greeting()}, {s.me.split(" ")[0]}</p>
      <h2 className="display">Let’s set up your control room.</h2>
      <ul className="rows steps">
        <Row title="Say who you want to reach" text={s.buyer.pays || "Who pays, and who feels the problem"} onClick={() => go("audience")} />
        <Row title="Add your first idea" text="Write it as an ad headline" onClick={() => setForm("idea")} />
      </ul>
      <label className="file"><UploadSimple size={16} /><span>Or import a room file</span><input type="file" accept="application/json,.json" onChange={(e) => load(e.target.files?.[0])} /></label>
    </div>
  );
}
