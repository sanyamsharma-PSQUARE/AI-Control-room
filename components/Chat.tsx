"use client";
import { ArrowUp, X } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { when } from "@/lib/dates";
import type { View } from "@/lib/views";
import { useRoom } from "./useRoom";

const TRY: Partial<Record<View, string[]>> = {
  overview: ["What should we do next?", "What should we post this week?"],
  ideas: ["Find 3 new ideas", "Make this headline sharper"],
  content: ["Plan the dates for this week", "Check the drafts against our rules"],
  audience: ["Which place should we try first?", "Who should we not sell to?"],
  companies: ["Find 10 more contractors"],
};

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
    <aside id="chat" aria-label="Claude">
      <header>
        <div className="tabs" role="tablist" aria-label="Claude">
          <button role="tab" className="tab" aria-selected={tab === "chat"} onClick={() => setTab("chat")}>Claude</button>
          <button role="tab" className="tab" aria-selected={tab === "activity"} onClick={() => setTab("activity")}>Activity</button>
        </div>
        <span className={`status ${busy ? "busy" : ""}`} hidden={s.ai && !busy}>{busy ? "Working" : "Not connected"}</span>
        <button className="round hidechat" aria-label="Close Claude" onClick={() => setChatOpen(false)}><X size={16} /></button>
      </header>
      <div id="feed" ref={feed} role="tabpanel">
        {tab === "activity" ? (
          s.activity.length ? <ol className="log">{s.activity.map((l) => <li key={l.id}>{l.body}<span className="soft" suppressHydrationWarning>{l.by === "claude" ? "Claude" : l.by === s.me ? "You" : l.by}, {when(l.createdAt)}</span></li>)}</ol>
            : <p className="soft">Every approval, change and draft is listed here.</p>
        ) : notes.length ? (
          notes.map((n) => (
            <div key={n.id} className="turn">
              <div className="me">{n.ideaId && <span className="soft">{s.ideas.find((i) => i.id === n.ideaId)?.headline}</span>}{n.body}{n.by !== s.me && <span className="soft">{n.by}</span>}</div>
              {n.reply ? <p className="an">{n.reply}</p> : s.job?.noteId !== n.id && <p className="soft">{s.ai ? "Saved. Claude reads this at its next daily check." : "Saved. Claude answers when it is connected."}</p>}
            </div>
          ))
        ) : (
          <div className="start">
            {!s.ai && <><h3>Connect Claude</h3><p className="soft">Add your API key in Vercel as ANTHROPIC_API_KEY and redeploy. Until then, your messages are saved.</p><a className="btn" href="https://platform.claude.com" target="_blank" rel="noopener noreferrer">Get a key</a></>}
            <ul>{(TRY[view] ?? TRY.overview!).map((x) => <li key={x}><button onClick={() => { setDraft(x); document.getElementById("saytext")?.focus(); }}>{x}</button></li>)}</ul>
          </div>
        )}
        {s.job && <div className="working" role="status"><span className="soft">{s.job.label}</span><button className="btn" onClick={() => act({ type: "job.stop" })}>Stop</button></div>}
      </div>
      <form id="say" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea id="saytext" rows={1} maxLength={2000} aria-label="Message for Claude" placeholder={about ? "Ask about this idea" : "Tell Claude what to do"} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={key} />
        <button className="sendit" aria-label="Send" disabled={busy || !draft.trim()}><ArrowUp size={16} /></button>
      </form>
    </aside>
  );
}
