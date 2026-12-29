import { createHmac, timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "room";
const DAYS = 30;

const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET needs at least 32 characters");
  return "only-for-development-on-this-computer";
};
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

/** Compares two texts without leaking where they differ. */
export const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function passwordProblem() {
  return (process.env.ROOM_PASSWORD ?? "").length < 12 ? "ROOM_PASSWORD needs at least 12 characters" : null;
}

export function makeToken(name: string, now = Date.now()) {
  const v = Buffer.from(JSON.stringify({ name, exp: now + DAYS * 864e5 })).toString("base64url");
  return `${v}.${sign(v)}`;
}

export function readToken(token: string | undefined, now = Date.now()): string | null {
  const [v, s] = (token ?? "").split(".");
  if (!v || !s || !same(s, sign(v))) return null;
  try {
    const { name, exp } = JSON.parse(Buffer.from(v, "base64url").toString());
    return typeof name === "string" && exp > now ? name : null;
  } catch {
    return null;
  }
}

export async function signIn(name: string) {
  (await cookies()).set(COOKIE, makeToken(name), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.ALLOW_HTTP, path: "/", maxAge: DAYS * 86400,
  });
}
export const signOut = async () => (await cookies()).delete(COOKIE);
export const whoIsIn = async () => readToken((await cookies()).get(COOKIE)?.value);

/** Stops other websites from sending requests with your cookie. */
export function sameSite(req: Request) {
  const origin = req.headers.get("origin");
  return !!origin && new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
}
