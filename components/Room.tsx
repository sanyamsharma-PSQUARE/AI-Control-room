"use client";
import { useEffect } from "react";
import type { State } from "@/lib/state";
import { when } from "@/lib/dates";
import { VIEWS, type View } from "@/lib/views";
import { Chat } from "./Chat";
import { Content } from "./Content";
import { Ideas } from "./Ideas";
import { Mark } from "./Mark";
import { Overview } from "./Overview";
import { Audience, Companies, Results, Rules } from "./Tables";
import { RoomContext, useRoomState } from "./useRoom";

const PAGES: Partial<Record<View, () => React.ReactNode>> = { overview: Overview, ideas: Ideas, content: Content, audience: Audience, companies: Companies, results: Results, rules: Rules };

export function Room({ first, start }: { first: State; start: View }) {
  const r = useRoomState(first, start);
  const { s, view, go, busy, ask, toast, setToast } = r;
  const count: Partial<Record<View, number>> = { ideas: r.need.length, content: r.check.length };
  const Page = PAGES[view];
  // On a phone the menu scrolls sideways, so keep the open page in sight
  useEffect(() => { document.querySelector("#nav [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [view]);
  const last = s.activity.find((a) => a.by === "claude");
  return (
    <RoomContext value={r}>
      <div id="room" data-v={view}>
        <aside id="rail">
          <h1 className="brand"><Mark />PSQUARE</h1>
          <nav id="nav" aria-label="Pages">
            {VIEWS.map(([v, name]) => (
              <a key={v} href={v === "overview" ? "/" : `/${v}`} className={v === "claude" ? "only" : undefined} aria-current={v === view ? "true" : undefined}
                onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(v); }}>
                {name}{!!count[v] && <i>{count[v]}</i>}
              </a>
            ))}
          </nav>
          <p id="foot" className="s soft" suppressHydrationWarning>
            Construction{last && <><br />Claude last worked {when(last.createdAt)}</>}<br />
            <button onClick={() => fetch("/api/login", { method: "DELETE" }).then(() => location.assign("/login"))}>Sign out, {s.me}</button>
          </p>
        </aside>
        <div id="main" key={view}>
          <div id="top">
            <h2 className="t">{VIEWS.find(([v]) => v === view)![1]}</h2>
            {s.ai && (view === "overview" || view === "ideas") && <button className="btn p" disabled={busy} onClick={() => ask({ job: "ideas" })}>Find ideas</button>}
            {s.ai && view === "companies" && <button className="btn p" disabled={busy} onClick={() => ask({ job: "companies" })}>Find companies</button>}
          </div>
          {Page && <section className="view on"><Page /></section>}
        </div>
        <Chat />
        <div id="toast" className={toast ? "on" : ""} role="status">
          <span>{toast?.text}</span>
          {toast?.undo && <button onClick={() => { toast.undo!(); setToast(null); }}>Undo</button>}
        </div>
      </div>
    </RoomContext>
  );
}
