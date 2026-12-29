"use client";
import { useCallback, useState } from "react";
import { short } from "@/lib/dates";
import { AutoText } from "./bits";
import { downloadPoster, Poster } from "./Poster";
import { KIND, PIECE, useRoom, type Kind, type Piece } from "./useRoom";

const KINDS = Object.keys(KIND) as Kind[];

export function Campaigns() {
  const { s, piece, openPiece } = useRoom();
  const rows = s.ideas.filter((i) => s.pieces.some((p) => p.ideaId === i.id));
  if (!rows.length) return <p className="soft none">Approve an idea and its poster, post, newsletter, message and film appear here.</p>;
  return (
    <div className="scroll">
      <table style={{ minWidth: 640 }}>
        <thead><tr><th>Idea</th>{KINDS.map((k) => <th key={k}>{KIND[k]}</th>)}</tr></thead>
        <tbody>
          {rows.map((i) => (
            <tr key={i.id}>
              <td className="tx">{i.headline}</td>
              {KINDS.map((k) => {
                const p = s.pieces.find((x) => x.ideaId === i.id && x.kind === k);
                return <td key={k}>{p && <button className={`cell ${p.status === "draft" ? "lil" : p.status === "approved" || p.status === "live" ? "" : "soft"}`} aria-pressed={p.id === piece?.id} onClick={() => openPiece(p.id)}>{PIECE[p.status]}</button>}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Content() {
  const { piece } = useRoom();
  return <><Campaigns />{piece && <Editor key={piece.id} p={piece} />}</>;
}

function Editor({ p }: { p: Piece }) {
  const { s, act, ask, say, title, busy, setDraft, go } = useRoom();
  const [live, setLive] = useState(p.body);
  const onLive = useCallback((v: string) => setLive(v), []);
  const set = async (status: "approved" | "live") => {
    const before = p.status === "approved" ? "approved" : "draft";
    if (await act({ type: "piece.status", id: p.id, status })) say(status === "live" ? "Marked as posted" : "Approved", () => act({ type: "piece.status", id: p.id, status: before }));
  };
  const copy = () => navigator.clipboard.writeText(live).then(() => say("Copied"), () => say("Could not copy. Select the text instead."));
  const change = () => {
    setDraft(`Change the ${KIND[p.kind].toLowerCase()} for “${title(p)}”: `);
    if (innerWidth <= 1180) go("claude");
    setTimeout(() => document.getElementById("saytext")?.focus(), 50);
  };
  const box = <AutoText value={p.body} onLive={onLive} aria-label={`${KIND[p.kind]} text`} maxLength={8000} onSave={async (body) => { if (await act({ type: "piece.text", id: p.id, body })) say("Text saved"); }} />;
  return (
    <div id="edit">
      <h3>{KIND[p.kind]} <span className="soft" style={{ fontWeight: 400 }}>for {title(p)}</span></h3>
      {!p.body ? (
        <p className="soft" style={{ margin: "10px 0 16px" }}>
          {p.status === "locked" ? "Best after the poster or post gets a good response. This saves video credits." : s.ai ? "Not written yet." : "Claude writes this when it is connected."}
        </p>
      ) : p.kind === "poster" ? <div className="pw"><Poster text={live} />{box}</div> : box}
      <div className="acts">
        {p.body && p.status === "draft" && <button className="btn p" onClick={() => set("approved")}>Approve</button>}
        {p.status === "approved" && <button className="btn p" onClick={() => set("live")}>Mark as posted</button>}
        {s.ai && p.status !== "live" && <button className={`btn ${p.body ? "" : "p"}`} disabled={busy} onClick={() => ask({ job: "drafts", ideaId: p.ideaId, kinds: [p.kind] })}>{p.body ? "Write again" : "Write it now"}</button>}
        {p.body && p.kind === "poster" && <button className="btn" onClick={downloadPoster}>Download</button>}
        {p.body && <button className="btn" onClick={copy}>Copy</button>}
        {p.body && p.status !== "live" && <button className="btn q" onClick={change}>Change</button>}
        <label className="d">Post on
          <input type="date" key={p.postOn ?? ""} defaultValue={p.postOn ?? ""} onChange={async (e) => {
            const postOn = e.target.value || null;
            if (await act({ type: "piece.date", id: p.id, postOn })) say(postOn ? `On the calendar for ${short(postOn)}` : "Off the calendar");
          }} />
        </label>
      </div>
    </div>
  );
}
