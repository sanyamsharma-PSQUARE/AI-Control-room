"use client";
import { ChatsCircle, MagnifyingGlass, Plus } from "@phosphor-icons/react";
import type { State } from "@/lib/state";
import { VIEWS, type View } from "@/lib/views";
import { Chat } from "./Chat";
import { Content } from "./Content";
import { Forms } from "./Forms";
import { Ideas } from "./Ideas";
import { Nav } from "./Nav";
import { Hello, Overview } from "./Overview";
import { Audience, Companies, Results, Rules } from "./Tables";
import { RoomContext, useRoomState, type Form } from "./useRoom";

const PAGES: Partial<Record<View, () => React.ReactNode>> = { overview: Overview, ideas: Ideas, content: Content, audience: Audience, companies: Companies, results: Results, rules: Rules };
const ADD: Partial<Record<View, [Form, string]>> = { overview: ["idea", "New idea"], ideas: ["idea", "New idea"], companies: ["company", "Add company"], results: ["week", "Add week"], rules: ["rule", "New rule"] };

export function Room({ first, start }: { first: State; start: View }) {
  const r = useRoomState(first, start);
  const { s, view, busy, ask, toast, setToast, setForm, chatOpen, setChatOpen } = r;
  const Page = PAGES[view];
  const add = ADD[view];
  const find = !s.ai ? null : view === "companies" ? "companies" : view === "overview" || view === "ideas" ? "ideas" : null;
  return (
    <RoomContext value={r}>
      <div id="room" data-v={view} data-chat={chatOpen ? "open" : "closed"}>
        <Nav />
        <main id="main" key={view}>
          <div id="top" className={view === "overview" ? "hello" : ""}>
            {view === "overview" ? <Hello /> : <div><p className="s soft where">Construction campaign</p><h2>{VIEWS.find(([v]) => v === view)![1]}</h2></div>}
            <div className="acts">
              {find && <button className="btn find" aria-label={`Find ${find}`} disabled={busy} onClick={() => ask({ job: find })}><MagnifyingGlass size={16} />Find {find}</button>}
              {add && <button className="btn p" onClick={() => setForm(add[0])}><Plus size={16} weight="bold" />{add[1]}</button>}
              {!chatOpen && <button className="btn openchat" onClick={() => setChatOpen(true)}><ChatsCircle size={18} />Claude</button>}
            </div>
          </div>
          {Page && <section id="page"><Page /></section>}
        </main>
        <Chat />
        <Forms />
        <div id="toast" className={toast ? "on" : ""} role="status">
          <span>{toast?.text}</span>
          {toast?.undo && <button onClick={() => { toast.undo!(); setToast(null); }}>Undo</button>}
        </div>
      </div>
    </RoomContext>
  );
}
