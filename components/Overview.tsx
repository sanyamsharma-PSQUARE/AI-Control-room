"use client";
import { CaretLeft, CaretRight, Check, CheckCircle, UploadSimple } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { addDays, greeting, monday, short, today, weekday } from "@/lib/dates";
import type { View } from "@/lib/views";
import { Empty } from "./bits";
import { KIND_ICON } from "./icons";
import { KIND, PIECE, send, useRoom, type Kind } from "./useRoom";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The top of the first page: a greeting, and what needs you now. */
export function Hello() {
  const { s, need, check } = useRoom();
  const ready = s.pieces.filter((p) => p.status === "approved").length;
  const line = check.length ? `${plural(check.length, "draft")} to check${need.length ? ` and ${plural(need.length, "idea")} to decide` : ""}.`
    : need.length ? `${plural(need.length, "idea")} to decide.` : ready ? `${plural(ready, "piece")} ready to post.` : s.ideas.length ? "Nothing is waiting for you." : "Let’s set up your control room.";
  return <div suppressHydrationWarning><h2 suppressHydrationWarning>{greeting()}, {s.me.split(" ")[0]}</h2><p className="soft">{line}</p></div>;
}

export function Overview() {
  const { s, go, need, check } = useRoom();
  const n = (status: string) => s.pieces.filter((p) => p.status === status).length;
  const ready = n("approved");
  const flow: [View, string, number, boolean?][] = [
    ["ideas", "To decide", need.length, true], ["content", "To write", n("queued")], ["content", "To check", check.length, true],
    ["content", "Ready to post", ready, true], ["content", "Posted", n("live")], ["results", "Enquiries", s.weeks[0]?.enquiries ?? 0],
  ];
  const now = flow.findLastIndex(([, , c, mine]) => mine && c); // the step nearest to the finish that waits for a person
  return (
    <>
      <Setup />
      {!!s.ideas.length && <ol id="flow">
        {flow.map(([v, label, num], i) => (
          <li key={label} className={i === now ? "now" : num ? "" : "zero"}>
            <a href={`/${v}`} onClick={(e) => { e.preventDefault(); go(v); }}><span>{label}</span><b>{num.toLocaleString("en-IN")}</b></a>
          </li>
        ))}
      </ol>}
      {!!s.ideas.length && <div className="cols"><Queue /><Week /></div>}
      <Campaigns />
    </>
  );
}

/** Shows only while the room is new. It goes away when every step is done. */
function Setup() {
  const { s, go, setForm, say, refresh } = useRoom();
  const steps: [string, boolean, ReactNode][] = [
    ["Say who you want to reach", !!s.buyer.pays, <button key="b" className="btn" onClick={() => go("audience")}>Open Audience</button>],
    ["Add your first idea", s.ideas.length > 0, <button key="i" className="btn" onClick={() => setForm("idea")}>New idea</button>],
    ["Approve one idea", s.pieces.length > 0, <button key="a" className="btn" onClick={() => go("ideas")}>Open Ideas</button>],
    ["Connect Claude", s.ai, <a key="c" className="btn" href="https://platform.claude.com" target="_blank" rel="noopener noreferrer">Get a key</a>],
  ];
  const done = steps.filter(([, d]) => d).length;
  const next = steps.findIndex(([, d]) => !d);
  if (done === steps.length) return null;
  const load = async (file?: File) => {
    if (!file) return;
    try { await send("/api/import", JSON.parse(await file.text())); await refresh(); say("Your content is here"); } catch (e) { say(e instanceof SyntaxError ? "This is not a room file" : (e as Error).message); }
  };
  return (
    <div id="setup" className="card">
      <div className="h"><h3>Set up the room</h3><span className="s soft">{done} of {steps.length} done</span></div>
      <progress value={done} max={steps.length} aria-label="Setup progress" />
      <ul>
        {steps.map(([text, d, action], i) => (
          <li key={text} className={d ? "done" : ""}>
            <span className="tick">{d && <Check size={12} weight="bold" />}</span><span>{text}{i === 3 && !d && <><br /><span className="s soft">Add the key in Vercel as ANTHROPIC_API_KEY, then redeploy</span></>}</span>{i === next && action}
          </li>
        ))}
      </ul>
      {!s.ideas.length && <label className="file s"><UploadSimple size={16} /><span>Have a room file? Import it</span><input type="file" accept="application/json,.json" onChange={(e) => load(e.target.files?.[0])} /></label>}
    </div>
  );
}

function Queue() {
  const { need, check, title, openIdea, openPiece, approve, stop, askChange } = useRoom();
  return (
    <div>
      <div className="h"><h3>Waiting for you</h3>{!!need.length && <span className="s soft">Score out of 15</span>}</div>
      {!check.length && !need.length && <Empty icon={CheckCircle} title="All clear" text="New ideas and drafts appear here when they need you." />}
      <ul className="list">
        {check.map((p) => {
          const I = KIND_ICON[p.kind];
          return (
            <li key={p.id}>
              <span className="tile"><I size={18} /></span>
              <button className="name" onClick={() => openPiece(p.id)}>{KIND[p.kind]} to check<span className="s soft">{title(p)}</span></button>
              <span className="acts"><button className="btn" onClick={() => openPiece(p.id)}>Read</button></span>
            </li>
          );
        })}
        {need.map((i) => (
          <li key={i.id}>
            <span className="tile num">{i.score || "–"}</span>
            <button className="name" onClick={() => openIdea(i.id)}>{i.headline}<span className="s soft">{i.buyer || (i.by === "claude" ? "New idea" : `Added by ${i.by}`)}</span></button>
            <span className="acts">
              <button className="btn" onClick={() => approve(i)}>Approve</button>
              <button className="btn q" onClick={() => askChange(i.id)}>Change</button>
              <button className="btn q" onClick={() => stop(i)}>Stop</button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Week() {
  const { s, openPiece } = useRoom();
  const [w, setW] = useState(0);
  const start = monday(w), now = today();
  return (
    <div>
      <div className="h">
        <h3>{({ 0: "This week", 1: "Next week", [-1]: "Last week" } as Record<number, string>)[w] ?? `Week of ${short(start)}`}</h3>
        <span className="acts tight"><button className="round" aria-label="Earlier week" onClick={() => setW(w - 1)}><CaretLeft size={16} /></button><button className="round" aria-label="Later week" onClick={() => setW(w + 1)}><CaretRight size={16} /></button></span>
      </div>
      <ol id="week" suppressHydrationWarning>
        {Array.from({ length: 7 }, (_, k) => addDays(start, k)).map((d) => (
          <li key={d} className={d === now ? "now" : d < now ? "past" : ""}>
            <span className="date">{weekday(d)}<b>{Number(d.slice(8))}</b></span>
            <span className="slots">
              {s.pieces.filter((p) => p.postOn === d).map((p) => {
                const I = KIND_ICON[p.kind];
                return <button key={p.id} onClick={() => openPiece(p.id)}><I size={15} />{KIND[p.kind]}<span className={p.status === "draft" ? "lil" : "soft"}>{PIECE[p.status]}</span></button>;
              })}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Campaigns() {
  const { s, openPiece } = useRoom();
  const rows = s.ideas.filter((i) => s.pieces.some((p) => p.ideaId === i.id));
  if (!rows.length) return null;
  return (
    <div className="sec">
      <div className="h"><h3>Campaigns</h3></div>
      <ul className="list">
        {rows.map((i) => {
          const mine = (Object.keys(KIND) as Kind[]).flatMap((k) => s.pieces.find((p) => p.ideaId === i.id && p.kind === k) ?? []);
          const ok = mine.filter((p) => p.status === "approved" || p.status === "live").length;
          const next = mine.find((p) => p.status === "draft") ?? mine[0];
          return (
            <li key={i.id} className="camp">
              <button className="name" onClick={() => openPiece(next.id)}>{i.headline}<span className="s soft">{ok} of {mine.length} approved</span></button>
              <span className="pips" aria-hidden="true">{mine.map((p) => <i key={p.id} data-s={p.status} />)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
