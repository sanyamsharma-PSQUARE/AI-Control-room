import { guard } from "@/lib/http";
import { Import, runImport } from "@/lib/import";

export const POST = (req: Request) => guard(req, async (me) => runImport(Import.parse(await req.json()), me));
