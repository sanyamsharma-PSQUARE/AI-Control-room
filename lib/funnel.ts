export const STEPS = [
  { key: "reach", label: "People who saw us", goal: 0 },
  { key: "enquiries", label: "Enquiries", goal: 0.01 },
  { key: "calls", label: "Calls and demos", goal: 0.5 },
  { key: "proposals", label: "Proposals", goal: 0.5 },
  { key: "clients", label: "New clients", goal: 0.25 },
] as const;
export type Week = Record<(typeof STEPS)[number]["key"], number>;

/** The rate of each step, and the step that is furthest below its goal. */
export function funnel(w?: Week) {
  const rates = STEPS.map((s, i) => (i && w && w[STEPS[i - 1].key] ? w[s.key] / w[STEPS[i - 1].key] : null));
  let weak = -1, low = 1;
  rates.forEach((r, i) => { if (r !== null && r / STEPS[i].goal < low) { low = r / STEPS[i].goal; weak = i; } });
  return { rates, weak };
}
