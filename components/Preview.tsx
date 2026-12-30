"use client";
import { CaretRight } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { short } from "@/lib/dates";
import { video } from "@/lib/video";
import { Out } from "./bits";
import { Mark } from "./Mark";
import { PieceActs, PieceFields, VideoLink } from "./Piece";
import { Poster } from "./Poster";
import { State } from "./State";
import { KIND, PIECE, useRoom, type Piece } from "./useRoom";

/** Shows one piece the way people will see it, with the decision beside it. */
export function Preview() {
  const { s, view, piece: p, title, check, openPiece, openPreview, go } = useRoom();
  if (!p) return <p className="soft">Nothing to show yet. <button className="link" onClick={() => go("content")}>Open Content</button></p>;
  const next = check.find((x) => x.id !== p.id);
  const poster = s.pieces.find((x) => x.ideaId === p.ideaId && x.kind === "poster")?.body ?? "";
  return (
    <div className="grid" id="preview">
      <div className="g4 stage" key={p.id}>
        {!p.body && !p.videoUrl && p.kind !== "film" ? <p className="soft">{PIECE[p.status]}</p>
          : p.kind === "poster" ? <div className="alone"><Poster text={p.body} /></div>
          : p.kind === "post" ? <Social p={p} poster={poster} />
          : p.kind === "newsletter" ? <Mail text={p.body} />
          : p.kind === "message" ? <Message text={p.body} />
          : <Film p={p} />}
      </div>
      <aside className="g2">
        <h2>{title(p)}</h2>
        <p className="now"><State of={p.status} />{PIECE[p.status]}</p>
        <PieceActs p={p}><button className="btn" onClick={() => openPiece(p.id, true)}>Edit</button></PieceActs>
        <div className="fields"><PieceFields p={p} />{p.kind === "film" && <VideoLink p={p} />}</div>
        {next && <button className="row" onClick={() => (view === "content" ? openPiece : openPreview)(next.id)}><span className="grow"><span className="soft">Next to check</span><br />{KIND[next.kind]}{next.ideaId !== p.ideaId && `, ${title(next)}`}</span><CaretRight size={16} /></button>}
      </aside>
    </div>
  );
}

/** Long text folds after a few lines, as it does in the feed. */
function Fold({ children, lines }: { children: ReactNode; lines: 2 | 3 }) {
  const [open, setOpen] = useState(false);
  return <><div className={`copy ${open ? "" : `fold${lines}`}`}>{children}</div><button className="soft" onClick={() => setOpen(!open)}>{open ? "less" : "more"}</button></>;
}

const Who = ({ text }: { text: string }) => <header className="who"><span className="logo"><Mark /></span><span><b>Psquare Company</b><br /><span className="soft">{text}</span></span></header>;

function Social({ p, poster }: { p: Piece; poster: string }) {
  const [at, setAt] = useState<"LinkedIn" | "Instagram">("LinkedIn");
  const date = p.postOn ? short(p.postOn) : "Now";
  return (
    <>
      <div className="tabs" role="tablist" aria-label="Where people see it">{(["LinkedIn", "Instagram"] as const).map((x) => <button key={x} role="tab" className="tab" aria-selected={x === at} onClick={() => setAt(x)}>{x}</button>)}</div>
      <article className={`paper ${at === "Instagram" ? "slim" : ""}`} key={at}>
        <Who text={date} />
        {at === "LinkedIn" && <div className="pad"><Fold lines={3}>{p.body}</Fold></div>}
        {poster && <Poster text={poster} />}
        {at === "Instagram" && <div className="pad"><Fold lines={2}><b>psquare</b> {p.body}</Fold></div>}
      </article>
    </>
  );
}

function Mail({ text }: { text: string }) {
  const [first, ...rest] = text.split("\n");
  const has = /^subject:/i.test(first);
  return (
    <article className="paper wide">
      <h3 className="title pad">{has ? first.replace(/^subject:\s*/i, "") : "No subject line yet"}</h3>
      <Who text="to you" />
      <div className="pad copy">{(has ? rest.join("\n") : text).trim()}</div>
    </article>
  );
}

function Message({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\])/);
  return (
    <>
      <article className="paper slim talk"><p className="copy">{parts.map((x, i) => (i % 2 ? <mark key={i}>{x}</mark> : x))}</p></article>
      {parts.length > 1 && <p className="soft">Fill in the marked parts before you send it.</p>}
    </>
  );
}

function Film({ p }: { p: Piece }) {
  const v = p.videoUrl ? video(p.videoUrl) : null;
  return (
    <>
      {v ? <div className="screen">{v.kind === "file" ? <video src={v.src} controls playsInline preload="metadata" /> : <iframe src={v.src} title="Video" allow="fullscreen; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}</div>
        : p.videoUrl ? <p>This link cannot play here. <Out href={p.videoUrl}>Open the video</Out></p>
        : !p.body && <p className="soft">No video yet. Paste its Google Drive or YouTube link on the right, and it plays here.</p>}
      {v?.kind === "frame" && <p className="soft">Not playing? Share the file with “Anyone with the link”, or <Out href={p.videoUrl}>open it</Out>.</p>}
      {p.body && <article className="paper wide"><h3 className="title pad">Script</h3><div className="pad copy">{p.body}</div></article>}
    </>
  );
}
