"use client";
import { useState } from "react";
import { Out, Reveal } from "./bits";
import { useRoom, type Idea } from "./useRoom";

const GROUP: Record<Idea["status"], string> = { new: "To decide", change: "Being changed", approved: "Approved", stopped: "Stopped" };

export function Ideas() {
  const { s, idea, setIdeaId, setMode, act, say } = useRoom();
  return (
    <div className="split">
      <div id="list">
        {(Object.keys(GROUP) as Idea["status"][]).map((g) => {
          const list = s.ideas.filter((i) => i.status === g);
          return !!list.length && (
            <div key={g}>
              <h3>{GROUP[g]}</h3>
              {list.map((i) => (
                <button key={i.id} className="hit" aria-current={i.id === idea?.id ? "true" : undefined} onClick={() => { setIdeaId(i.id); setMode(""); }}>
                  <span>{i.headline}</span><span className="soft">{i.score || ""}</span>
                </button>
              ))}
            </div>
          );
        })}
        <div style={{ marginTop: 18 }}>
          <Reveal label="Add your own" button="Add idea" onSend={async (f) => {
            const r = await act({ type: "idea.add", headline: f.headline, hook: f.hook });
            if (r?.id) { setIdeaId(r.id); say("Idea added"); }
            return r;
          }}>
            <label>Headline<input name="headline" required maxLength={120} /></label>
            <label>What it shows<input name="hook" maxLength={400} /></label>
          </Reveal>
        </div>
      </div>
      <div id="one">{idea ? <One key={idea.id} i={idea} /> : <p className="soft">No ideas yet. Press Find ideas, or add your own.</p>}</div>
    </div>
  );
}

function One({ i }: { i: Idea }) {
  const { s, mode, setMode, act, ask, say, go, approve, stop, busy } = useRoom();
  const [head, setHead] = useState(i.headline);
  const [hook, setHook] = useState(i.hook);
  const [wish, setWish] = useState("");
  const cancel = <button className="btn q" onClick={() => setMode("")}>Cancel</button>;
  const save = async () => {
    if (!head.trim() || !(await act({ type: "idea.edit", id: i.id, headline: head, hook }))) return;
    setMode("");
    say("Saved", () => act({ type: "idea.edit", id: i.id, headline: i.headline, hook: i.hook }));
  };
  const send = async () => {
    if (!wish.trim()) return;
    if (busy) return say("Claude is busy. Try again when it finishes.");
    if (i.status !== "approved" && !(await act({ type: "idea.status", id: i.id, status: "change" }))) return;
    setMode("");
    setWish("");
    ask({ job: "ask", text: wish, ideaId: i.id });
  };
  const facts: [string, React.ReactNode][] = [
    ["Status", GROUP[i.status]], ["For", i.buyer], ["Problem", s.problems.find((p) => p.id === i.problemId)?.title], ["Why it may work", i.why],
    ["Test first with", i.test], ["Proof", i.sourceUrl && <Out href={i.sourceUrl}>{i.sourceName}</Out>], ["Score", i.score ? `${i.score} of 15, an estimate` : ""],
  ];
  return (
    <>
      {mode === "edit" ? (
        <>
          <label>Headline<textarea id="eh" autoFocus value={head} maxLength={120} onChange={(e) => setHead(e.target.value)} /></label>
          <label style={{ marginTop: 14 }}>What it shows<textarea value={hook} maxLength={400} onChange={(e) => setHook(e.target.value)} /></label>
          <div className="acts"><button className="btn p" onClick={save}>Save</button>{cancel}</div>
        </>
      ) : (
        <>
          <h2 className="big">{i.headline}</h2>
          <p className="k soft">{i.hook}</p>
          {mode === "change" ? (
            <>
              <label style={{ marginTop: 22 }}>What should change?<textarea autoFocus maxLength={2000} placeholder="Talk about steel, not cement" value={wish} onChange={(e) => setWish(e.target.value)} /></label>
              <div className="acts"><button className="btn p" onClick={send}>Send to Claude</button>{cancel}</div>
            </>
          ) : (
            <div className="acts">
              {i.status === "approved" ? <button className="btn p" onClick={() => go("content")}>See content</button> : <button className="btn p" onClick={() => approve(i)}>Approve</button>}
              <button className="btn" onClick={() => setMode("change")}>Change</button>
              <button className="btn" onClick={() => { setHead(i.headline); setHook(i.hook); setMode("edit"); }}>Edit</button>
              {i.status === "stopped" ? <button className="btn q" onClick={() => act({ type: "idea.status", id: i.id, status: "new" })}>Open again</button> : <button className="btn q" onClick={() => stop(i)}>Stop</button>}
            </div>
          )}
        </>
      )}
      <dl>{facts.filter(([, v]) => v).map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </>
  );
}
