"use client";
import { CaretDown } from "@phosphor-icons/react";
import { short } from "@/lib/dates";
import { funnel, STEPS } from "@/lib/funnel";
import { AutoText, Empty, Out } from "./bits";
import { useRoom } from "./useRoom";

const BUYER = [["pays", "Who pays"], ["feels", "Who feels the problem"], ["fit", "A good fit"], ["avoid", "Leave out"]] as const;
const STATUS = ["To check", "Good fit", "Contacted", "Replied", "Demo", "Leave out"] as const;

export function Audience() {
  const { s, act, say, tab } = useRoom();
  if (tab === "buyer")
    return (
      <div className="two">
        {BUYER.map(([field, label]) => (
          <label key={field}>{label}<AutoText value={s.buyer[field] ?? ""} maxLength={400} onSave={async (value) => { if (await act({ type: "buyer.set", field, value })) say("Saved"); }} /></label>
        ))}
      </div>
    );
  return s.problems.length ? (
          <div className="scroll">
            <table>
              <thead><tr><th className="w2">Problem</th><th className="w3">What we know</th><th className="w1">Proof</th></tr></thead>
              <tbody>
                {s.problems.map((p) => (
                  <tr key={p.id}>
                    <td>{p.title}</td>
                    <td className="soft">{p.proof} {p.sources.map((x, i) => <span key={x.url}>{i > 0 && ", "}<Out href={x.url}>{x.name}</Out></span>)}</td>
                    <td>{p.strength.replace(" proof", "")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty title="No research yet" text="Problems of your buyers appear here, each with its proof." />;
}

export function Companies() {
  const { s, act, setForm, tab } = useRoom();
  const shown = s.companies.filter((c) => tab === "all" || (tab === "check" ? c.status === "To check" : tab === "fit" ? c.status === "Good fit" : ["Contacted", "Replied", "Demo"].includes(c.status)));
  if (!s.companies.length) return <Empty title="No companies yet" text={s.ai ? "Claude can find real contractors with a link for every fact, or add one you know." : "Add the ones you already know. When Claude is connected, it can find more."}><button className="btn p" onClick={() => setForm("company")}>Add company</button></Empty>;
  if (!shown.length) return <p className="soft">No companies here.</p>;
  return (
        <div className="scroll"><table id="coT">
          <thead><tr><th className="w2">Company</th><th className="w1">City</th><th className="w2">True fact</th><th className="w1">Status</th></tr></thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.id}>
                <td><Out href={c.url}>{c.name}</Out></td><td className="soft">{c.city}</td><td className="soft">{c.fact}</td>
                <td><span className="pick"><select value={c.status} aria-label={`Status of ${c.name}`} onChange={(e) => act({ type: "company.status", id: c.id, status: e.target.value as (typeof STATUS)[number] })}>{STATUS.map((x) => <option key={x}>{x}</option>)}</select><CaretDown size={16} /></span></td>
              </tr>
            ))}
          </tbody>
        </table></div>
  );
}

export function Results() {
  const { s, setForm } = useRoom();
  const { rates, weak } = funnel(s.weeks[0]);
  if (!s.weeks.length) return <Empty title="No numbers yet" text="Add one week after your first posts. The room then shows the one step to fix first."><button className="btn p" onClick={() => setForm("week")}>Add week</button></Empty>;
  return (
      <div className="scroll">
        <table style={{ minWidth: 520 }}>
          <thead><tr><th className="w2">Step</th>{s.weeks.map((w) => <th key={w.start}>{short(w.start)}</th>)}<th>Rate now</th><th>Goal</th></tr></thead>
          <tbody>
            {STEPS.map((x, i) => (
              <tr key={x.key} className={i === weak ? "accent" : ""}>
                <td>{x.label}{i === weak && <><br /><span>Fix this first</span></>}</td>
                {s.weeks.map((w, k) => <td key={w.start} className={`num ${k ? "soft" : ""}`}>{w[x.key].toLocaleString("en-IN")}</td>)}
                <td className="num">{rates[i] !== null && `${+(rates[i]! * 100).toFixed(1)}%`}</td>
                <td className="num soft">{x.goal ? `${x.goal * 100}%` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
  );
}

export function Rules() {
  const { s, act, say, setForm } = useRoom();
  if (!s.rules.length) return <Empty title="No rules yet" text="Say what you like and what you never want. Claude reads the rules before every job."><button className="btn p" onClick={() => setForm("rule")}>New rule</button></Empty>;
  return (
    <ul className="rows">
      {s.rules.map((r) => (
        <li key={r.id} className="row">
          <span className="grow">{r.body}</span>
          <button className="btn q" onClick={async () => { if (await act({ type: "rule.remove", id: r.id })) say("Rule removed", () => act({ type: "rule.add", body: r.body })); }}>Remove</button>
        </li>
      ))}
    </ul>
  );
}
