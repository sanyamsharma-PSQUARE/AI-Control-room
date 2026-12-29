import { aiReady, dailyRun } from "@/lib/ai";
import { same } from "@/lib/auth";

export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !same(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return Response.json({ error: "Not allowed" }, { status: 401 });
  if (!aiReady()) return Response.json({ done: [], note: "ANTHROPIC_API_KEY is missing" });
  return Response.json({ done: await dailyRun() });
}
