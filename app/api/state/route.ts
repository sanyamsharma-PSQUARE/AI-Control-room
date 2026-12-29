import { guard } from "@/lib/http";
import { readState } from "@/lib/state";

export const GET = (req: Request) => guard(req, readState);
