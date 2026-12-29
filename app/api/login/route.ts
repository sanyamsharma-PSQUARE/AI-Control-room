import { z } from "zod";
import { passwordProblem, same, sameSite, signIn, signOut } from "@/lib/auth";

const Body = z.object({ name: z.string().trim().min(1).max(40), password: z.string().max(200) });

export async function POST(req: Request) {
  if (!sameSite(req)) return Response.json({ error: "This request came from another website" }, { status: 403 });
  const problem = passwordProblem();
  if (problem) return Response.json({ error: problem }, { status: 500 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Write your name and the password" }, { status: 400 });
  if (body.data.name.toLowerCase() === "claude") return Response.json({ error: "Use your own name" }, { status: 400 });
  if (!same(body.data.password, process.env.ROOM_PASSWORD!)) {
    await new Promise((r) => setTimeout(r, 1000)); // slows down guessing
    return Response.json({ error: "The password is not right" }, { status: 401 });
  }
  await signIn(body.data.name);
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (sameSite(req)) await signOut();
  return Response.json({ ok: true });
}
