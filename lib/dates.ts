// The team works in India. One fixed time zone keeps the server and every screen in agreement.
const timeZone = "Asia/Kolkata";
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const show = (iso: string, o: Intl.DateTimeFormatOptions) => day(iso).toLocaleDateString("en-IN", { ...o, timeZone: "UTC" });

/** Days are plain texts such as 2026-12-29. */
export const today = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
export const addDays = (iso: string, n: number) => new Date(day(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
/** Monday of this week, moved by a number of weeks. */
export const monday = (weeks = 0, from = today()) => addDays(from, -((day(from).getUTCDay() + 6) % 7) + weeks * 7);
export const short = (iso: string) => show(iso, { day: "numeric", month: "short" });
export const weekday = (iso: string) => show(iso, { weekday: "short" });
export const when = (t: string) => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone });
export function greeting(now = new Date()) {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone }).format(now));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
