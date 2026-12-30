import { z } from "zod";
import { aiReady, answerNote, findCompanies, findIdeas, findPlaces, saveNote, writeDrafts } from "@/lib/ai";
import { guard } from "@/lib/http";
import { KINDS } from "@/lib/schema";

export const maxDuration = 300;

const Job = z.discriminatedUnion("job", [
  z.object({ job: z.literal("drafts"), ideaId: z.string().max(60), kinds: z.array(z.enum(KINDS)).min(1).max(5) }),
  z.object({ job: z.literal("ideas") }),
  z.object({ job: z.literal("companies") }),
  z.object({ job: z.literal("places") }),
  z.object({ job: z.literal("ask"), text: z.string().trim().min(1).max(2000), ideaId: z.string().max(60).optional() }),
]);

export const POST = (req: Request) =>
  guard(req, async (me) => {
    const j = Job.parse(await req.json());
    if (j.job === "ask") {
      // Save first, so a message is never lost
      const id = await saveNote(j.text, me, j.ideaId);
      return { message: aiReady() ? await answerNote(id) : "Saved for Claude" };
    }
    if (!aiReady()) return { message: "Claude is not connected yet" };
    return { message: await (j.job === "drafts" ? writeDrafts(j.ideaId, j.kinds) : j.job === "ideas" ? findIdeas() : j.job === "places" ? findPlaces() : findCompanies()) };
  });
