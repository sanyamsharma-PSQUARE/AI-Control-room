"use client";
import { useCallback, useState } from "react";
import { AutoText, Empty } from "./bits";
import { PieceActs, PieceFields } from "./Piece";
import { Poster } from "./Poster";
import { Preview } from "./Preview";
import { State } from "./State";
import { KIND, PIECE, useRoom, type Kind, type Piece } from "./useRoom";
import { Week } from "./Week";

const KINDS = Object.keys(KIND) as Kind[];

export function Content() {
  const { s, piece, go, tab, editing } = useRoom();
  if (!s.pieces.length) return <Empty title="No content yet" text="Approve an idea, and its poster, post, newsletter, message and film appear here."><button className="btn p" onClick={() => go("ideas")}>Open Ideas</button></Empty>;
  if (tab === "calendar") return <Week />;
  return <><Board />{piece && (editing ? <Editor key={piece.id} p={piece} /> : <section className="sec"><Preview /></section>)}</>;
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
  const { s, act, say, openPiece } = useRoom();
  const [live, setLive] = useState(p.body);
  const onLive = useCallback((v: string) => setLive(v), []);
  const box = <AutoText value={p.body} onLive={onLive} aria-label={`${KIND[p.kind]} text`} maxLength={8000} onSave={async (body) => { if (await act({ type: "piece.text", id: p.id, body })) say("Text saved"); }} />;
  const acts = <PieceActs p={p} text={live}><button className="btn" onClick={() => openPiece(p.id)}>Preview</button></PieceActs>;
  return (
    <section id="edit" className="sec">
      <div className="bar"><h2>{KIND[p.kind]}</h2><div className="acts"><PieceFields p={p} /></div></div>
      {!p.body ? <p className="soft">{p.videoUrl ? "The video is ready. Open the preview to watch it." : p.status === "locked" ? "Best after the poster or post gets a good response. This saves video credits." : s.ai ? "Not written yet." : "Claude writes this when it is connected."}</p>
        : p.kind === "poster" ? <div className="grid"><div className="g2"><Poster text={live} /></div><div className="g4">{box}{acts}</div></div> : box}
      {(p.kind !== "poster" || !p.body) && acts}
    </section>
  );
}
