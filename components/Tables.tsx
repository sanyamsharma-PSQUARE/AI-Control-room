"use client";
import { iso, monday, short } from "@/lib/dates";
import { funnel, STEPS } from "@/lib/funnel";
import { AutoText, Out, Reveal } from "./bits";
import { useRoom } from "./useRoom";

const BUYER = [["pays", "Who pays"], ["feels", "Who feels the problem"], ["fit", "A good fit"], ["avoid", "Leave out"]] as const;
const STATUS = ["To check", "Good fit", "Contacted", "Replied", "Demo", "Leave out"] as const;

export function Audience() {
  const { s, act, say } = useRoom();
  return (
    <>
      <div className="two">
        {BUYER.map(([field, label]) => (
          <label key={field}>{label}<AutoText value={s.buyer[field] ?? ""} maxLength={400} onSave={async (value) => { if (await act({ type: "buyer.set", field, value })) say("Saved"); }} /></label>
        ))}
      </div>
      <div className="sec">
        <div className="h"><h3>Their problems</h3></div>
        {s.problems.length ? (
          <div className="scroll">
            <table>
              <thead><tr><th>Problem</th><th>What we know</th><th>Proof</th></tr></thead>
              <tbody>
                {s.problems.map((p) => (
                  <tr key={p.id}>
                    <td className="tx" style={{ width: "28%" }}>{p.title}</td>
                    <td className="tx s soft">{p.proof} {p.sources.map((x, i) => <span key={x.url}>{i > 0 && ", "}<Out href={x.url}>{x.name}</Out></span>)}</td>
                    <td className="tx s">{p.strength.replace(" proof", "")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="soft none">No research yet.</p>}
      </div>
    </>
  );
}

export function Companies() {
  const { s, act, say } = useRoom();
  return (
    <>
      {s.companies.length ? (
        <table id="coT">
          <thead><tr><th>Company</th><th>City</th><th>True fact</th><th>Status</th></tr></thead>
          <tbody>
            {s.companies.map((c) => (
              <tr key={c.id}>
                <td className="tx"><Out href={c.url}>{c.name}</Out></td><td className="tx soft">{c.city}</td><td className="tx s soft">{c.fact}</td>
                <td><select value={c.status} aria-label={`Status of ${c.name}`} onChange={(e) => act({ type: "company.status", id: c.id, status: e.target.value as (typeof STATUS)[number] })}>{STATUS.map((x) => <option key={x}>{x}</option>)}</select></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="soft">No companies yet. Press Find companies, or add one you know.</p>}
      <div className="sec">
        <Reveal label="Add one yourself" button="Add company" onSend={async (f) => { const r = await act({ type: "company.add", name: f.name, city: f.city, fact: f.fact }); if (r) say("Company added"); return r; }}>
          <label>Company<input name="name" required maxLength={120} /></label>
          <label>City<input name="city" maxLength={80} /></label>
          <label>One true fact, such as a new project<input name="fact" maxLength={300} /></label>
        </Reveal>
      </div>
    </>
  );
}

export function Results() {
  const { s, act, say } = useRoom();
  const { rates, weak } = funnel(s.weeks[0]);
  return (
    <>
      <div className="scroll">
        <table style={{ minWidth: 520 }}>
          <thead><tr><th>Step</th>{s.weeks.length ? s.weeks.map((w) => <th key={w.start}>{short(w.start)}</th>) : <th>No weeks yet</th>}<th>Rate now</th><th>Goal</th></tr></thead>
          <tbody>
            {STEPS.map((x, i) => (
              <tr key={x.key} className={i === weak ? "lil" : ""}>
                <td>{x.label}{i === weak && <><br /><span className="s">Fix this first</span></>}</td>
                {s.weeks.length ? s.weeks.map((w, k) => <td key={w.start} style={k ? undefined : { fontSize: 22 }}>{w[x.key].toLocaleString("en-IN")}</td>) : <td className="soft">0</td>}
                <td className="s">{rates[i] !== null && `${+(rates[i]! * 100).toFixed(1)}%`}</td>
                <td className="s soft">{x.goal ? `${x.goal * 100}%` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sec">
        <Reveal label="Add this week" button="Save week" onSend={async (f) => {
          const r = await act({ type: "week.save", start: f.start, reach: +f.reach, enquiries: +f.enquiries, calls: +f.calls, proposals: +f.proposals, clients: +f.clients });
          if (r) say("Week saved");
          return r;
        }}>
          <div className="two">
            <label>Week starting<input name="start" type="date" required defaultValue={iso(monday())} /></label>
            {STEPS.map((x) => <label key={x.key}>{x.label}<input name={x.key} type="number" min={0} step={1} inputMode="numeric" required /></label>)}
          </div>
        </Reveal>
      </div>
    </>
  );
}

export function Rules() {
  const { s, act, say } = useRoom();
  return (
    <>
      <ul>
        {s.rules.map((r) => (
          <li key={r.id} className="li" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
            <span>{r.body}</span>
            <button className="btn q" onClick={async () => { if (await act({ type: "rule.remove", id: r.id })) say("Rule removed", () => act({ type: "rule.add", body: r.body })); }}>Remove</button>
          </li>
        ))}
      </ul>
      <div className="sec"><Reveal label="Add a rule" button="Add rule" onSend={(f) => act({ type: "rule.add", body: f.body })}><label>Rule<input name="body" required maxLength={240} /></label></Reveal></div>
    </>
  );
}
