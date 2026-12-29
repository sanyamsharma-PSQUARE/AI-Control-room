"use client";
import { Lightbulb } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Empty, Out } from "./bits";
import { useRoom, type Idea } from "./useRoom";

const GROUP: Record<Idea["status"], string> = { new: "To decide", change: "Being changed", approved: "Approved", stopped: "Stopped" };

export function Ideas() {
  const { s, idea, setIdeaId, setForm } = useRoom();
  if (!idea)
    return <Empty icon={Lightbulb} title="No ideas yet" text={s.ai ? "Let Claude research some, or write your own." : "Write the first one yourself. When Claude is connected, it can research more."}><button className="btn p" onClick={() => setForm("idea")}>New idea</button></Empty>;
  return (
    <div className="split">
      <div id="list">
        {(Object.keys(GROUP) as Idea["status"][]).map((g) => {
          const list = s.ideas.filter((i) => i.status === g);
          return !!list.length && (
            <div key={g}>
              <h3 className="s soft">{GROUP[g]} <span>{list.length}</span></h3>
              {list.map((i) => <button key={i.id} aria-current={i.id === idea.id ? "true" : undefined} onClick={() => setIdeaId(i.id)}><span>{i.headline}</span><span className="soft num">{i.score || ""}</span></button>)}
            </div>
          );
        })}
      </div>
      <One i={idea} />
    </div>
  );
}

function One({ i }: { i: Idea }) {
  const { s, act, go, approve, stop, setForm } = useRoom();
  const facts: [string, ReactNode][] = [
    ["For", i.buyer], ["Problem", s.problems.find((p) => p.id === i.problemId)?.title], ["Why it may work", i.why],
    ["Test first with", i.test], ["Proof", i.sourceUrl && <Out href={i.sourceUrl}>{i.sourceName}</Out>],
  ];
  return (
    <article id="one" className="card">
      <div className="meta s"><span className={`state ${i.status}`}>{GROUP[i.status]}</span>{!!i.score && <span className="soft">Score {i.score} of 15, an estimate</span>}</div>
      <h2 className="big">{i.headline}</h2>
      <p className="lead soft">{i.hook}</p>
      <div className="acts">
        {i.status === "approved" ? <button className="btn p" onClick={() => go("content")}>See content</button> : <button className="btn p" onClick={() => approve(i)}>Approve</button>}
        <button className="btn" onClick={() => setForm("change")}>Ask for a change</button>
        <button className="btn q" onClick={() => setForm("edit")}>Edit</button>
        {i.status === "stopped" ? <button className="btn q" onClick={() => act({ type: "idea.status", id: i.id, status: "new" })}>Open again</button> : <button className="btn q" onClick={() => stop(i)}>Stop</button>}
      </div>
      <dl>{facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </article>
  );
}
