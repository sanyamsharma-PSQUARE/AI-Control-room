"use client";
import { CaretUpDown, DotsThree, LinkSimple, MagnifyingGlass, SignOut } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { VIEWS, type View } from "@/lib/views";
import { VIEW_ICON } from "./icons";
import { Mark } from "./Mark";
import { useRoom } from "./useRoom";

const GROUPS: [string, View[]][] = [["Overview", ["overview"]], ["Market", ["audience", "companies"]], ["Work", ["ideas", "content", "results"]], ["Setup", ["rules"]]];

function Item({ v }: { v: View }) {
  const { view, go, need, check } = useRoom();
  const I = VIEW_ICON[v];
  const n = v === "ideas" ? need.length : v === "content" ? check.length : 0;
  return (
    <a className="item" href={v === "overview" ? "/" : `/${v}`} aria-current={v === (view === "preview" ? "content" : view) ? "page" : undefined}
      onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); document.querySelector<HTMLElement>("#more:popover-open")?.hidePopover(); go(v); }}>
      <I size={16} /><span>{VIEWS.find(([k]) => k === v)![1]}</span>{!!n && <i aria-label={`${n} waiting`}>{n}</i>}
    </a>
  );
}

function Account() {
  const { s, say } = useRoom();
  const invite = () => navigator.clipboard.writeText(location.origin).then(() => say("Link copied. Send it with the room password."), () => say(`Send this link: ${location.origin}`));
  return (
    <>
      <p><b>{s.me}</b><br /><span className="soft">Signed in to the Psquare room</span></p>
      <button onClick={invite}><LinkSimple size={16} />Copy link for a teammate</button>
      <button onClick={() => fetch("/api/login", { method: "DELETE" }).then(() => location.assign("/login"))}><SignOut size={16} />Sign out</button>
    </>
  );
}

export function Nav() {
  const { s, view, setSearch } = useRoom();
  const more = useRef<HTMLDivElement>(null);
  const [mac, setMac] = useState(false);
  useEffect(() => { setMac(/Mac|iPhone|iPad/.test(navigator.userAgent)); }, []);
  useEffect(() => { more.current?.hidePopover?.(); }, [view]);
  return (
    <aside id="rail">
      <p className="brand"><Mark />PSQUARE</p>
      <button className="item find" onClick={() => setSearch(true)}><MagnifyingGlass size={16} /><span>Search</span><kbd>{mac ? "⌘ K" : "Ctrl K"}</kbd></button>
      <nav aria-label="Pages">{GROUPS.map(([name, list]) => <section key={name} aria-label={name}>{list.map((v) => <Item key={v} v={v} />)}</section>)}</nav>
      <button id="me" className="item" popoverTarget="account"><span className="face">{s.me[0].toUpperCase()}</span><span>{s.me}</span><CaretUpDown size={16} /></button>
      <div id="account" popover="auto" className="glass menu"><Account /></div>
      <nav id="tabbar" className="glass" aria-label="Main pages">
        {(["overview", "ideas", "content", "claude"] as View[]).map((v) => <Item key={v} v={v} />)}
        <button popoverTarget="more"><DotsThree size={16} /><span>More</span></button>
      </nav>
      <div id="more" ref={more} popover="auto" className="glass menu">{(["audience", "companies", "results", "rules"] as View[]).map((v) => <Item key={v} v={v} />)}<hr /><Account /></div>
    </aside>
  );
}
