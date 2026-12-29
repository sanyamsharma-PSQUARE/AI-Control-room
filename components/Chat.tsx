"use client";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { when } from "@/lib/dates";
import { useRoom } from "./useRoom";

const TRY = ["More ideas about steel", "What should we post this week?", "Plan next steps"];

export function Chat() {
  const { s, view, idea, busy, act, ask, draft, setDraft } = useRoom();
  const feed = useRef<HTMLUListElement>(null);
  const about = view === "ideas" ? idea : undefined;
  const items = [...s.notes.map((n) => ({ at: n.createdAt, n, l: null })), ...s.activity.map((l) => ({ at: l.createdAt, n: null, l }))].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).slice(-60);
  const mark = `${items.length}${s.notes[0]?.reply ?? ""}${view}`;
  useEffect(() => { feed.current?.scrollTo(0, 1e9); }, [mark]);
  const send = () => {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    ask({ job: "ask", text, ideaId: about?.id });
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(hover:hover)").matches) { e.preventDefault(); send(); }
  };
  return (
    <aside id="chat" aria-label="Claude">
      <div className="hd"><h2 className="t">Claude</h2><span className="s soft">{busy ? "Working" : s.ai ? "Ready" : "Not connected"}</span></div>
      <ul id="feed" ref={feed} suppressHydrationWarning>
        {items.map(({ n, l }) => l ? (
          <li className="ev" key={l.id} suppressHydrationWarning>{l.by !== "claude" && `${l.by === s.me ? "You" : l.by}: `}{l.body}<br />{when(l.createdAt)}</li>
        ) : n && (
          <li key={n.id} className="pair">
            <div className="me">
              {n.ideaId && <><span className="s soft">{s.ideas.find((i) => i.id === n.ideaId)?.headline}</span><br /></>}
              {n.body}{n.by !== s.me && <><br /><span className="s soft">{n.by}</span></>}
            </div>
            {n.reply ? <p className="an">{n.reply}</p> : s.job?.noteId !== n.id && <p className="ev">Saved. Claude reads this at its next daily check.</p>}
          </li>
        ))}
      </ul>
      <div id="ask">
        {s.job ? (
          <div id="work" className="s on" role="status"><span>{s.job.label}</span><button className="btn q" onClick={() => act({ type: "job.stop" })}>Stop</button></div>
        ) : (
          <div className="sg">{TRY.map((x) => <button key={x} onClick={() => { setDraft(x); document.getElementById("saytext")?.focus(); }}>{x}</button>)}</div>
        )}
        <form id="say" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <textarea id="saytext" rows={1} maxLength={2000} aria-label="Message for Claude" placeholder="Tell Claude what to do" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={key} />
          <div className="r"><span className="s soft">{about ? "About this idea" : ""}</span><button className="btn p" disabled={busy}>Send</button></div>
        </form>
      </div>
    </aside>
  );
}
