"use client";
import { ArrowUp, CalendarBlank, Lightbulb, ListChecks, SidebarSimple, Stop, type Icon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { when } from "@/lib/dates";
import { useRoom } from "./useRoom";

const TRY: [Icon, string][] = [[Lightbulb, "Give me 3 more ideas about steel"], [CalendarBlank, "What should we post this week?"], [ListChecks, "Plan our next steps"]];

export function Chat() {
  const { s, view, idea, busy, act, ask, draft, setDraft, setChatOpen } = useRoom();
  const [tab, setTab] = useState<"chat" | "activity">("chat");
  const feed = useRef<HTMLDivElement>(null);
  const about = view === "ideas" ? idea : undefined;
  const notes = [...s.notes].reverse();
  const mark = `${tab}${notes.length}${s.notes[0]?.reply ?? ""}${view}`;
  useEffect(() => { feed.current?.scrollTo(0, tab === "chat" ? 1e9 : 0); }, [mark, tab]);
  const send = () => {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    setTab("chat");
    ask({ job: "ask", text, ideaId: about?.id });
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(hover:hover)").matches) { e.preventDefault(); send(); }
  };
  return (
    <aside id="chat" className="glass" aria-label="Claude">
      <header>
        <span className={`light ${busy ? "busy" : s.ai ? "on" : ""}`} aria-hidden="true" />
        <h2>Claude<span className="s soft">{busy ? "Working" : s.ai ? "Ready" : "Not connected yet"}</span></h2>
        <button className="round hidechat" aria-label="Hide Claude" onClick={() => setChatOpen(false)}><SidebarSimple size={18} mirrored /></button>
      </header>
      <div className="seg" role="tablist" aria-label="Claude panel">
        {(["chat", "activity"] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t === "chat" ? "Chat" : "Activity"}</button>)}
      </div>
      <div id="feed" ref={feed} role="tabpanel">
        {tab === "activity" ? (
          s.activity.length ? <ol className="log">{s.activity.map((l) => <li key={l.id}>{l.body}<span className="s soft" suppressHydrationWarning>{l.by === "claude" ? "Claude" : l.by === s.me ? "You" : l.by}, {when(l.createdAt)}</span></li>)}</ol>
            : <p className="soft">Every approval, change and draft is listed here.</p>
        ) : notes.length ? (
          notes.map((n) => (
            <div key={n.id} className="turn">
              <div className="me">{n.ideaId && <span className="s soft">{s.ideas.find((i) => i.id === n.ideaId)?.headline}</span>}{n.body}{n.by !== s.me && <span className="s soft">{n.by}</span>}</div>
              {n.reply ? <p className="an">{n.reply}</p> : s.job?.noteId !== n.id && <p className="s soft">{s.ai ? "Saved. Claude reads this at its next daily check." : "Saved. Claude answers when it is connected."}</p>}
            </div>
          ))
        ) : (
          <div className="start">
            <h3>What should we work on?</h3>
            <p className="soft">{s.ai ? "Claude can research, write and change anything on the board." : "Messages are saved now. Claude answers once its key is added."}</p>
            {TRY.map(([I, x]) => <button key={x} onClick={() => { setDraft(x); document.getElementById("saytext")?.focus(); }}><I size={18} />{x}</button>)}
          </div>
        )}
        {s.job && <div className="working" role="status"><span className="dots"><i /><i /><i /></span>{s.job.label}<button className="btn" onClick={() => act({ type: "job.stop" })}><Stop size={14} weight="fill" />Stop</button></div>}
      </div>
      <form id="say" onSubmit={(e) => { e.preventDefault(); send(); }}>
        {about && <span className="s about">About: {about.headline}</span>}
        <textarea id="saytext" rows={1} maxLength={2000} aria-label="Message for Claude" placeholder="Tell Claude what to do" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={key} />
        <button className="sendit" aria-label="Send" disabled={busy || !draft.trim()}><ArrowUp size={18} weight="bold" /></button>
      </form>
    </aside>
  );
}
