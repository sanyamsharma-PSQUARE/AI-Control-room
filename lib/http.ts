import { ZodError } from "zod";
import { NotFound } from "./actions";
import { Busy, Stopped } from "./ai";
import { sameSite, whoIsIn } from "./auth";

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Runs a signed-in request and turns every problem into a clear message. */
export async function guard(req: Request, work: (me: string) => Promise<unknown>) {
  try {
    const me = await whoIsIn();
    if (!me) return fail(401, "Sign in again");
    if (req.method !== "GET" && !sameSite(req)) return fail(403, "This request came from another website");
    return Response.json(await work(me), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof ZodError || e instanceof SyntaxError) return fail(400, "Something in the form is not right");
    if (e instanceof NotFound) return fail(404, e.message);
    if (e instanceof Busy) return fail(409, "Claude is busy. Try again when it finishes.");
    if (e instanceof Stopped) return fail(409, "Stopped");
    console.error(e);
    const status = (e as { status?: number }).status;
    if (status === 401) return fail(502, "The Claude API key is not accepted. Check ANTHROPIC_API_KEY.");
    if (status === 429) return fail(502, "Claude has reached a limit. Try again later.");
    return fail(500, "That did not work. Try again.");
  }
}
