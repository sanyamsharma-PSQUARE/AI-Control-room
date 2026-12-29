"use client";
import { monday, short } from "@/lib/dates";
import { STEPS } from "@/lib/funnel";
import { Popup } from "./bits";
import { useRoom } from "./useRoom";

/** Every form in the room opens here, so they all look and work the same. */
export function Forms() {
  const { form, setForm, act, say, ask, idea, setIdeaId, go, busy, s } = useRoom();
  const onClose = () => setForm(null);
  if (form === "idea")
    return (
      <Popup title="New idea" hint="Write it as an ad headline. You can change it later." button="Add idea" onClose={onClose} onSend={async (f) => {
        const r = await act({ type: "idea.add", headline: f.headline, hook: f.hook });
        if (r?.id) { go("ideas"); setIdeaId(r.id); say("Idea added"); }
        return r;
      }}>
        <label>Headline<input name="headline" required maxLength={120} placeholder="Where did the cement go?" /></label>
        <label>What it shows<textarea name="hook" maxLength={400} rows={3} placeholder="The site stops because nobody knew the bags were finished" /></label>
      </Popup>
    );
  if (form === "edit" && idea)
    return (
      <Popup title="Edit idea" button="Save" onClose={onClose} onSend={async (f) => {
        const r = await act({ type: "idea.edit", id: idea.id, headline: f.headline, hook: f.hook });
        if (r) say("Saved", () => act({ type: "idea.edit", id: idea.id, headline: idea.headline, hook: idea.hook }));
        return r;
      }}>
        <label>Headline<textarea name="headline" required maxLength={120} rows={2} defaultValue={idea.headline} /></label>
        <label>What it shows<textarea name="hook" maxLength={400} rows={3} defaultValue={idea.hook} /></label>
      </Popup>
    );
  if (form === "change" && idea)
    return (
      <Popup title="Ask for a change" hint={idea.headline} button="Send to Claude" onClose={onClose} onSend={async (f) => {
        if (busy) { say("Claude is busy. Try again when it finishes."); return null; }
        if (idea.status !== "approved" && !(await act({ type: "idea.status", id: idea.id, status: "change" }))) return null;
        ask({ job: "ask", text: f.wish, ideaId: idea.id });
        return true;
      }}>
        <label>What should change?<textarea name="wish" required maxLength={2000} rows={4} placeholder="Talk about steel, not cement" /></label>
        {!s.ai && <p className="small soft">Claude is not connected yet. Your message is saved for later.</p>}
      </Popup>
    );
  if (form === "company")
    return (
      <Popup title="Add a company" button="Add company" onClose={onClose} onSend={async (f) => { const r = await act({ type: "company.add", name: f.name, city: f.city, fact: f.fact }); if (r) say("Company added"); return r; }}>
        <label>Company<input name="name" required maxLength={120} /></label>
        <label>City<input name="city" maxLength={80} /></label>
        <label>One true fact, such as a new project<textarea name="fact" maxLength={300} rows={2} /></label>
      </Popup>
    );
  if (form === "rule")
    return (
      <Popup title="New rule" hint="Claude follows this in everything it writes." button="Add rule" onClose={onClose} onSend={async (f) => { const r = await act({ type: "rule.add", body: f.body }); if (r) say("Rule added"); return r; }}>
        <label>Rule<textarea name="body" required maxLength={240} rows={3} placeholder="Always show the real app" /></label>
      </Popup>
    );
  if (form === "week")
    return (
      <Popup title="Add a week" hint="Count from Monday to Sunday." button="Save week" onClose={onClose} onSend={async (f) => {
        const r = await act({ type: "week.save", start: f.start, reach: +f.reach, enquiries: +f.enquiries, calls: +f.calls, proposals: +f.proposals, clients: +f.clients });
        if (r) say(`Saved the week of ${short(f.start)}`);
        return r;
      }}>
        <div className="two">
          <label>Week starting<input name="start" type="date" required defaultValue={monday()} /></label>
          {STEPS.map((x) => <label key={x.key}>{x.label}<input name={x.key} type="number" min={0} step={1} inputMode="numeric" required placeholder="0" /></label>)}
        </div>
      </Popup>
    );
  return null;
}
