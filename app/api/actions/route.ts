import { Action, runAction } from "@/lib/actions";
import { guard } from "@/lib/http";

export const POST = (req: Request) => guard(req, async (me) => runAction(Action.parse(await req.json()), me));
