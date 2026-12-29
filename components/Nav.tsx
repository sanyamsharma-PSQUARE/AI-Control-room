"use client";
import { CaretUpDown, DotsThree, LinkSimple, SignOut } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import { VIEWS, type View } from "@/lib/views";
import { VIEW_ICON } from "./icons";
import { Mark } from "./Mark";
import { useRoom } from "./useRoom";

const GROUPS: View[][] = [["overview", "ideas", "content"], ["audience", "companies", "results"], ["rules"]];
const label = (v: View) => VIEWS.find(([k]) => k === v)![1];

function Item({ v }: { v: View }) {
  const { view, go, need, check } = useRoom();
  const I = VIEW_ICON[v];
  const n = v === "ideas" ? need.length : v === "content" ? check.length : 0;
  return (
    <a href={v === "overview" ? "/" : `/${v}`} aria-current={v === view ? "page" : undefined}
      onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); document.querySelector<HTMLElement>("#more:popover-open")?.hidePopover(); go(v); }}>
      <I size={19} weight={v === view ? "fill" : "regular"} /><span>{label(v)}</span>{!!n && <i aria-label={`${n} waiting`}>{n}</i>}
    </a>
  );
}

function Account() {
  const { s, say } = useRoom();
  const invite = () => navigator.clipboard.writeText(location.origin).then(() => say("Link copied. Send it with the room password."), () => say(`Send this link: ${location.origin}`));
  return (
    <>
      <p><b>{s.me}</b><br /><span className="s soft">Signed in to the Psquare room</span></p>
      <button onClick={invite}><LinkSimple size={18} />Copy link for a teammate</button>
      <button onClick={() => fetch("/api/login", { method: "DELETE" }).then(() => location.assign("/login"))}><SignOut size={18} />Sign out</button>
    </>
  );
}

export function Nav() {
  const { s, view } = useRoom();
  const more = useRef<HTMLDivElement>(null);
  const initials = s.me.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  useEffect(() => { more.current?.hidePopover?.(); }, [view]);
  return (
    <aside id="rail">
      <h1 className="brand"><Mark />PSQUARE</h1>
      <nav aria-label="Pages">{GROUPS.map((g) => <div key={g[0]}>{g.map((v) => <Item key={v} v={v} />)}</div>)}</nav>
      <button id="me" popoverTarget="account"><span className="face">{initials}</span><span className="who">{s.me}<br /><span className="s soft">Account</span></span><CaretUpDown size={16} /></button>
      <div id="account" popover="auto" className="glass menu"><Account /></div>
      <nav id="tabs" className="glass" aria-label="Main pages">
        {(["overview", "ideas", "content", "claude"] as View[]).map((v) => <Item key={v} v={v} />)}
        <button popoverTarget="more"><DotsThree size={19} weight="bold" /><span>More</span></button>
      </nav>
      <div id="more" ref={more} popover="auto" className="glass menu">{(["audience", "companies", "results", "rules"] as View[]).map((v) => <Item key={v} v={v} />)}<hr /><Account /></div>
    </aside>
  );
}
