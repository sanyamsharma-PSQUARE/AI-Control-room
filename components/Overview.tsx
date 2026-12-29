"use client";
import { useState } from "react";
import { addDays, iso, monday, short } from "@/lib/dates";
import type { View } from "@/lib/views";
import { Campaigns } from "./Content";
import { KIND, PIECE, useRoom } from "./useRoom";

export function Overview() {
  const { s, go, need, check, title, openIdea, openPiece, approve, stop } = useRoom();
  const n = (status: string) => s.pieces.filter((p) => p.status === status).length;
  const flow: [View, string, number, boolean?][] = [
    ["ideas", "Ideas to decide", need.length, true], ["content", "To write", n("queued")], ["content", "To check", check.length, true],
    ["content", "Ready to post", n("approved")], ["content", "Posted", n("live")], ["results", "Enquiries", s.weeks[0]?.enquiries ?? 0],
  ];
  return (
    <>
      <div id="flow">
        {flow.map(([v, label, num, mine]) => (
          <a key={label} href={`/${v}`} className={`hit ${num ? (mine ? "me" : "") : "z"}`} onClick={(e) => { e.preventDefault(); go(v); }}>
            <b>{num.toLocaleString("en-IN")}</b><span>{label}</span>
          </a>
        ))}
      </div>
      <div className="sec">
        <div className="h"><h3>Waiting for you</h3>{!!need.length && <span className="s soft">Scores are out of 15</span>}</div>
        <div id="queue">
          {check.map((p) => (
            <div className="li" key={p.id}>
              <button onClick={() => openPiece(p.id)}>{title(p)}<br /><span className="s soft">{KIND[p.kind]} to check</span></button>
              <span className="n" /><span className="acts"><button className="btn" onClick={() => openPiece(p.id)}>Read</button></span>
            </div>
          ))}
          {need.map((i) => (
            <div className="li" key={i.id}>
              <button onClick={() => openIdea(i.id)}>{i.headline}<br /><span className="s soft">{i.buyer || (i.by === "claude" ? "New idea" : `Added by ${i.by}`)}</span></button>
              <span className="n">{i.score || ""}</span>
              <span className="acts">
                <button className="btn" onClick={() => approve(i)}>Approve</button>
                <button className="btn q" onClick={() => openIdea(i.id, "change")}>Change</button>
                <button className="btn q" onClick={() => stop(i)}>Stop</button>
              </span>
            </div>
          ))}
          {!check.length && !need.length && <p className="soft none">Nothing is waiting. Ask Claude for new ideas.</p>}
        </div>
      </div>
      <Week />
      <div className="sec"><div className="h"><h3>Campaigns</h3></div><Campaigns /></div>
    </>
  );
}

function Week() {
  const { s, openPiece } = useRoom();
  const [w, setW] = useState(0);
  const start = monday(w), today = iso(new Date());
  return (
    <div className="sec">
      <div className="h">
        <h3>{({ 0: "This week", 1: "Next week", [-1]: "Last week" } as Record<number, string>)[w] ?? `Week of ${short(start)}`}</h3>
        <span className="acts"><button className="btn q" onClick={() => setW(w - 1)}>Earlier</button><button className="btn q" onClick={() => setW(w + 1)}>Later</button></span>
      </div>
      <div id="cal" suppressHydrationWarning>
        {Array.from({ length: 7 }, (_, k) => addDays(start, k)).map((d) => (
          <div key={iso(d)}>
            <span className={`s ${iso(d) === today ? "now" : "soft"}`}>{d.toLocaleDateString("en-IN", { weekday: "short" })} {d.getDate()}</span>
            {s.pieces.filter((p) => p.postOn === iso(d)).map((p) => (
              <button key={p.id} onClick={() => openPiece(p.id)}>{KIND[p.kind]}<br /><span className={p.status === "draft" ? "lil" : "soft"}>{PIECE[p.status]}</span></button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
