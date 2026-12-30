"use client";
import type { ReactNode } from "react";
import { short } from "@/lib/dates";
import { Choose, DateField, More } from "./bits";
import { downloadPoster } from "./Poster";
import { KIND, useRoom, type Piece } from "./useRoom";

/** The decision and the other actions of one piece. The editor and the preview share it. */
export function PieceActs({ p, text = p.body, children }: { p: Piece; text?: string; children?: ReactNode }) {
  const { s, act, ask, say, title, busy, setDraft, setChatOpen, go, view, openPreview } = useRoom();
  const has = !!p.body || !!p.videoUrl;
  const set = async (status: "approved" | "live") => {
    const before = p.status === "approved" ? "approved" : "draft";
    if (await act({ type: "piece.status", id: p.id, status })) say(status === "live" ? "Marked as posted" : "Approved", () => act({ type: "piece.status", id: p.id, status: before }));
  };
  const copy = () => navigator.clipboard.writeText(text).then(() => say("Copied"), () => say("Could not copy. Select the text instead."));
  const change = () => {
    setDraft(`Change the ${p.videoUrl ? "video" : KIND[p.kind].toLowerCase()} for “${title(p)}”: `);
    if (innerWidth <= 760) go("claude");
    else setChatOpen(true);
    setTimeout(() => document.getElementById("saytext")?.focus(), 50);
  };
  const write = () => ask({ job: "drafts", ideaId: p.ideaId, kinds: [p.kind] });
  return (
    <div className="acts">
      {has && p.status === "draft" && <button className="btn p" onClick={() => set("approved")}>Approve</button>}
      {p.status === "approved" && <button className="btn p" onClick={() => set("live")}>Mark as posted</button>}
      {!has && s.ai && <button className="btn p" disabled={busy} onClick={write}>Write it now</button>}
      {children}
      {has && (
        <More>
          {view === "content" && <button onClick={() => openPreview(p.id)}>Open full page</button>}
          {p.status !== "live" && <button onClick={change}>Ask for a change</button>}
          {p.kind === "poster" && <button onClick={downloadPoster}>Download</button>}
          {p.body && <button onClick={copy}>Copy text</button>}
          {p.body && p.status !== "live" && s.ai && <button disabled={busy} onClick={write}>Write again</button>}
        </More>
      )}
    </div>
  );
}

/** Where it goes, and when. */
export function PieceFields({ p }: { p: Piece }) {
  const { s, act, say } = useRoom();
  return (
    <>
      {!!s.places.length && (
        <label>Where
          <Choose className="field" value={p.placeId ?? ""} options={[["", "Choose a place"], ...s.places.filter((x) => x.status !== "Stopped" || x.id === p.placeId).map((x): [string, string] => [x.id, x.name])]} onPick={async (v) => { if (await act({ type: "piece.place", id: p.id, placeId: v || null })) say(v ? "Place saved" : "Place removed"); }} />
        </label>
      )}
      <label>Post on
        <DateField value={p.postOn} onPick={async (postOn) => { if (await act({ type: "piece.date", id: p.id, postOn })) say(postOn ? `Planned for ${short(postOn)}` : "Date removed"); }} />
      </label>
    </>
  );
}

/** The link of the finished video. A new link goes back to check. */
export function VideoLink({ p }: { p: Piece }) {
  const { act, say } = useRoom();
  return (
    <label>Video link
      <input key={p.videoUrl} type="url" defaultValue={p.videoUrl ?? ""} placeholder="https://drive.google.com/…" maxLength={600} disabled={p.status === "live"} onBlur={async (e) => {
        const url = e.target.value.trim();
        if (url === (p.videoUrl ?? "")) return;
        if (url && !url.startsWith("https://")) { say("The link must start with https://"); return; }
        if (await act({ type: "piece.video", id: p.id, url: url || null })) say(url ? "Video added. It is ready to check." : "Video removed");
      }} />
    </label>
  );
}
