"use client";
import { CaretLeft, ChatsCircle } from "@phosphor-icons/react";
import { useEffect } from "react";
import type { State } from "@/lib/state";
import { VIEWS, type View } from "@/lib/views";
import { Chat } from "./Chat";
import { Content } from "./Content";
import { Forms } from "./Forms";
import { Ideas } from "./Ideas";
import { Nav } from "./Nav";
import { Overview } from "./Overview";
import { Palette } from "./Palette";
import { Preview } from "./Preview";
import { Audience, Companies, Results, Rules } from "./Tables";
import { KIND, RoomContext, TABS, useRoomState, type Form, type Kind } from "./useRoom";

const PAGES: Record<View, () => React.ReactNode> = { overview: Overview, ideas: Ideas, content: Content, audience: Audience, companies: Companies, results: Results, rules: Rules, claude: Overview, preview: Preview };
const ADD: Partial<Record<View, [Form, string]>> = { ideas: ["idea", "New idea"], companies: ["company", "Add company"], results: ["week", "Add week"], rules: ["rule", "New rule"] };

export function Room({ first, start, piece: startPiece }: { first: State; start: View; piece?: string }) {
  const r = useRoomState(first, start, startPiece);
  const { s, view, toast, setToast, setForm, chatOpen, setChatOpen, tab, setTab, search, setSearch } = r;
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !document.querySelector("dialog[open]")) { e.preventDefault(); setSearch(true); } };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [setSearch]);
  // On a phone the open tab may be outside the row
  useEffect(() => { document.querySelector("#views [aria-selected=true]")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [view, tab, r.piece?.id]);
  const Page = PAGES[view];
  const add: [Form, string] | undefined = view === "audience" && tab === "places" && s.places.length ? ["place", "Add place"] : view === "results" && (tab === "place" || !s.weeks.length) ? undefined : ADD[view];
  // One main button per screen: the page itself, an empty page, or this bar has it
  const rows = ({ overview: s.ideas, ideas: s.ideas, content: s.pieces, companies: s.companies, results: s.weeks.length || s.places.length ? [1] : [], rules: s.rules, audience: [1] } as Partial<Record<View, unknown[]>>)[view];
  const main = view !== "overview" && view !== "ideas";
  const tabs = rows?.length ? TABS[view] : undefined;
  return (
    <RoomContext value={r}>
      <div id="room" data-v={view} data-chat={chatOpen ? "open" : "closed"}>
        <Nav />
        <main id="main" key={view}>
          <div id="top">
            {view === "preview" && <button className="round back" aria-label="Back to Content" onClick={() => r.piece ? r.openPiece(r.piece.id) : r.go("content")}><CaretLeft size={16} /></button>}
            <h1>{VIEWS.find(([v]) => v === view)![1]}</h1>
            {tabs && <div id="views" className="tabs" role="tablist" aria-label="Views">{tabs.map(([k, name]) => <button key={k} role="tab" className="tab" aria-selected={k === tab} onClick={() => setTab(k)}>{name}</button>)}</div>}
            {view === "preview" && r.piece && <div id="views" className="tabs" role="tablist" aria-label="Pieces of this idea">{(Object.keys(KIND) as Kind[]).map((k) => { const p = s.pieces.find((x) => x.ideaId === r.piece!.ideaId && x.kind === k); return p && <button key={k} role="tab" className="tab" aria-selected={p.id === r.piece!.id} onClick={() => r.openPreview(p.id)}>{k === "film" ? "Video" : KIND[k]}</button>; })}</div>}
            <div className="acts">
              {add && !!rows?.length && <button className={`btn ${main ? "p" : ""}`} onClick={() => setForm(add[0])}>{add[1]}</button>}
              {!chatOpen && <button className="btn openchat" onClick={() => setChatOpen(true)}><ChatsCircle size={16} />Claude</button>}
            </div>
          </div>
          <div id="scroll"><section id="page"><Page /></section></div>
        </main>
        <Chat />
        <Forms />
        {search && <Palette onClose={() => setSearch(false)} />}
        <div id="toast" className={toast ? "on" : ""} role="status">
          <span>{toast?.text}</span>
          {toast?.undo && <button onClick={() => { toast.undo!(); setToast(null); }}>Undo</button>}
        </div>
      </div>
    </RoomContext>
  );
}
