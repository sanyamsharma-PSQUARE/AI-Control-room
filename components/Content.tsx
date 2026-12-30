"use client";
import { useCallback, useState } from "react";
import { short } from "@/lib/dates";
import { AutoText, Choose, DateField, Empty, More } from "./bits";
import { downloadPoster, Poster } from "./Poster";
import { State } from "./State";
import { KIND, PIECE, useRoom, type Kind, type Piece } from "./useRoom";
import { Week } from "./Week";

const KINDS = Object.keys(KIND) as Kind[];

export function Content() {
  const { s, piece, go, tab } = useRoom();
  if (!s.pieces.length) return <Empty title="No content yet" text="Approve an idea, and its poster, post, newsletter, message and film appear here."><button className="btn p" onClick={() => go("ideas")}>Open Ideas</button></Empty>;
  if (tab === "calendar") return <Week />;
  return <><Board />{piece && <Editor key={piece.id} p={piece} />}</>;
}

function Board() {
  const { s, piece, openPiece } = useRoom();
  return (
    <div className="scroll">
      <table style={{ minWidth: 720 }}>
        <thead><tr><th>Idea</th>{KINDS.map((k) => <th key={k}>{KIND[k]}</th>)}</tr></thead>
        <tbody>
          {s.ideas.filter((i) => s.pieces.some((p) => p.ideaId === i.id)).map((i) => (
            <tr key={i.id}>
              <td>{i.headline}</td>
              {KINDS.map((k) => {
                const p = s.pieces.find((x) => x.ideaId === i.id && x.kind === k);
                return <td key={k}>{p && <button className={`cell ${p.status === "queued" || p.status === "locked" ? "soft" : ""}`} aria-pressed={p.id === piece?.id} onClick={() => openPiece(p.id)}><State of={p.status} />{PIECE[p.status]}</button>}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Editor({ p }: { p: Piece }) {
  const { s, act, ask, say, title, busy, setDraft, setChatOpen, go } = useRoom();
  const [live, setLive] = useState(p.body);
  const onLive = useCallback((v: string) => setLive(v), []);
  const set = async (status: "approved" | "live") => {
    const before = p.status === "approved" ? "approved" : "draft";
    if (await act({ type: "piece.status", id: p.id, status })) say(status === "live" ? "Marked as posted" : "Approved", () => act({ type: "piece.status", id: p.id, status: before }));
  };
  const copy = () => navigator.clipboard.writeText(live).then(() => say("Copied"), () => say("Could not copy. Select the text instead."));
  const change = () => {
    setDraft(`Change the ${KIND[p.kind].toLowerCase()} for “${title(p)}”: `);
    if (innerWidth <= 760) go("claude");
    else setChatOpen(true);
    setTimeout(() => document.getElementById("saytext")?.focus(), 50);
  };
  const write = () => ask({ job: "drafts", ideaId: p.ideaId, kinds: [p.kind] });
  const box = <AutoText value={p.body} onLive={onLive} aria-label={`${KIND[p.kind]} text`} maxLength={8000} onSave={async (body) => { if (await act({ type: "piece.text", id: p.id, body })) say("Text saved"); }} />;
  const acts = (
      <div className="acts">
        {p.body && p.status === "draft" && <button className="btn p" onClick={() => set("approved")}>Approve</button>}
        {p.status === "approved" && <button className="btn p" onClick={() => set("live")}>Mark as posted</button>}
        {!p.body && s.ai && <button className="btn p" disabled={busy} onClick={write}>Write it now</button>}
        {p.body && (p.kind === "poster" ? <button className="btn" onClick={downloadPoster}>Download</button> : <button className="btn" onClick={copy}>Copy text</button>)}
        {p.body && p.status !== "live" && (
          <More>
            <button onClick={change}>Ask for a change</button>
            {s.ai && <button disabled={busy} onClick={write}>Write again</button>}
            {p.kind === "poster" && <button onClick={copy}>Copy text</button>}
          </More>
        )}
      </div>
  );
  return (
    <section id="edit" className="sec">
      <div className="bar">
        <h2>{KIND[p.kind]}</h2>
        <div className="acts">
        {!!s.places.length && (
          <label>Where
            <Choose className="field" value={p.placeId ?? ""} options={[["", "Choose a place"], ...s.places.filter((x) => x.status !== "Stopped" || x.id === p.placeId).map((x): [string, string] => [x.id, x.name])]} onPick={async (v) => { if (await act({ type: "piece.place", id: p.id, placeId: v || null })) say(v ? "Place saved" : "Place removed"); }} />
          </label>
        )}
        <label>Post on
          <DateField value={p.postOn} onPick={async (postOn) => { if (await act({ type: "piece.date", id: p.id, postOn })) say(postOn ? `Planned for ${short(postOn)}` : "Date removed"); }} />
        </label>
        </div>
      </div>
      {!p.body ? <p className="soft">{p.status === "locked" ? "Best after the poster or post gets a good response. This saves video credits." : s.ai ? "Not written yet." : "Claude writes this when it is connected."}</p>
        : p.kind === "poster" ? <div className="grid"><div className="g2"><Poster text={live} /></div><div className="g4">{box}{acts}</div></div> : box}
      {(p.kind !== "poster" || !p.body) && acts}
    </section>
  );
}
