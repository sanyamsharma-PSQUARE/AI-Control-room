"use client";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { useState } from "react";
import { addDays, monday, short, today, weekday } from "@/lib/dates";
import { KIND, PIECE, useRoom } from "./useRoom";

export function Week() {
  const { s, openPiece } = useRoom();
  const [w, setW] = useState(0);
  const start = monday(w), now = today();
  return (
    <section>
      <div className="head">
        <h3>{({ 0: "This week", 1: "Next week", [-1]: "Last week" } as Record<number, string>)[w] ?? `Week of ${short(start)}`}</h3>
        <span className="acts"><button className="round" aria-label="Earlier week" onClick={() => setW(w - 1)}><CaretLeft size={16} /></button><button className="round" aria-label="Later week" onClick={() => setW(w + 1)}><CaretRight size={16} /></button></span>
      </div>
      <ol id="week">
        {Array.from({ length: 7 }, (_, k) => addDays(start, k)).map((d) => (
          <li key={d} className={d === now ? "now" : ""}>
            <span>{weekday(d)} {Number(d.slice(8))}</span>
            {s.pieces.filter((p) => p.postOn === d).map((p) => <button key={p.id} onClick={() => openPiece(p.id)}>{KIND[p.kind]}<span className={p.status === "draft" ? "accent" : "soft"}>{PIECE[p.status]}</span></button>)}
          </li>
        ))}
      </ol>
    </section>
  );
}
