"use client";
import type { ReactNode } from "react";
import { Empty, More, Out } from "./bits";
import { State } from "./State";
import { useRoom, type Idea } from "./useRoom";

const NAME: Record<Idea["status"], string> = { new: "To decide", change: "Being changed", approved: "Approved", stopped: "Stopped" };
const RANK: Idea["status"][] = ["new", "change", "approved", "stopped"];

export function Ideas() {
  const { s, idea, setIdeaId, setForm, tab } = useRoom();
  if (!idea)
    return <Empty title="No ideas yet" text={s.ai ? "Let Claude research some, or write your own." : "Write the first one yourself. When Claude is connected, it can research more."}><button className="btn p" onClick={() => setForm("idea")}>New idea</button></Empty>;
  const list = s.ideas.filter((i) => tab === "all" || i.status === tab || (tab === "new" && i.status === "change")).sort((a, b) => RANK.indexOf(a.status) - RANK.indexOf(b.status));
  const open = list.find((i) => i.id === idea.id) ?? list[0];
  if (!open) return <p className="soft">No ideas here.</p>;
  return (
    <div className="grid">
      <div id="list" className="g2">{list.map((i) => <button key={i.id} aria-current={i.id === open.id ? "true" : undefined} onClick={() => setIdeaId(i.id)}><State of={i.status} /><span>{i.headline}</span></button>)}</div>
      <One i={open} />
    </div>
  );
}

function One({ i }: { i: Idea }) {
  const { s, act, go, approve, stop, setForm, setIdeaId } = useRoom();
  const change = (f: "change" | "edit") => { setIdeaId(i.id); setForm(f); };
  const facts: [string, ReactNode][] = [
    ["Status", NAME[i.status]], ["For", i.buyer],
    ["Problem", s.problems.find((p) => p.id === i.problemId)?.title], ["Why it may work", i.why],
    ["Test first with", i.test], ["Score", !!i.score && `${i.score} of 15, an estimate`], ["Proof", i.sourceUrl && <Out href={i.sourceUrl}>{i.sourceName}</Out>],
  ];
  return (
    <article id="one" className="g4">
      <h2 className="display">{i.headline}</h2>
      <p className="lead">{i.hook}</p>
      <div className="acts">
        {i.status === "approved" ? <button className="btn p" onClick={() => go("content")}>See content</button> : <button className="btn p" onClick={() => approve(i)}>Approve</button>}
        <button className="btn" onClick={() => change("change")}>Ask for a change</button>
        <More>
          <button onClick={() => change("edit")}>Edit</button>
          {i.status === "stopped" ? <button onClick={() => act({ type: "idea.status", id: i.id, status: "new" })}>Open again</button> : <button onClick={() => stop(i)}>Stop this idea</button>}
        </More>
      </div>
      <dl className="facts">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </article>
  );
}
