"use client";
import { ArrowRight, Lightbulb, Plus, type Icon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { VIEWS } from "@/lib/views";
import { useRoom } from "./useRoom";

/** Search and commands. Opens with Ctrl K, or Cmd K on a Mac. */
export function Palette({ onClose }: { onClose: () => void }) {
  const { s, go, openIdea, setForm, ask } = useRoom();
  const ref = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  useEffect(() => { ref.current?.showModal(); }, []);
  const all: [Icon, string, string, () => void][] = [
    ...VIEWS.filter(([v]) => v !== "claude" && v !== "preview").map(([v, name]): (typeof all)[number] => [ArrowRight, name, "Go to", () => go(v)]),
    [Plus, "New idea", "Create", () => setForm("idea")], [Plus, "Add company", "Create", () => setForm("company")], [Plus, "Add place", "Create", () => setForm("place")],
    [Plus, "Add week", "Create", () => setForm("week")], [Plus, "New rule", "Create", () => setForm("rule")],
    ...(s.ai ? ([[ArrowRight, "Find ideas", "Claude", () => ask({ job: "ideas" })], [ArrowRight, "Find places", "Claude", () => ask({ job: "places" })], [ArrowRight, "Find companies", "Claude", () => ask({ job: "companies" })]] as typeof all) : []),
    ...s.ideas.map((i): (typeof all)[number] => [Lightbulb, i.headline, "Idea", () => openIdea(i.id)]),
  ];
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = all.filter(([, name, kind]) => words.every((w) => `${name} ${kind}`.toLowerCase().includes(w))).slice(0, 24);
  const run = (n: number) => { onClose(); hits[n]?.[3](); };
  const key = (e: KeyboardEvent) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (step && hits.length) {
      e.preventDefault();
      const n = (at + step + hits.length) % hits.length;
      setAt(n);
      document.getElementById(`hit${n}`)?.scrollIntoView({ block: "nearest" });
    }
    if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); if (hits.length) run(at); }
  };
  return (
    <dialog ref={ref} id="palette" className="glass popup" aria-label="Search" onClose={onClose} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
      <input autoFocus role="combobox" aria-expanded="true" aria-controls="hits" aria-activedescendant={hits.length ? `hit${at}` : undefined} placeholder="Search or jump to" value={q} onKeyDown={key} onChange={(e) => { setQ(e.target.value); setAt(0); }} />
      {hits.length ? (
        <ul id="hits" role="listbox">
          {hits.map(([I, name, kind], n) => <li key={kind + name + n} id={`hit${n}`} role="option" aria-selected={n === at} onMouseMove={() => setAt(n)} onClick={() => run(n)}><I size={16} /><span>{name}</span><span className="soft">{kind}</span></li>)}
        </ul>
      ) : <p className="soft">Nothing matches “{q}”.</p>}
    </dialog>
  );
}
