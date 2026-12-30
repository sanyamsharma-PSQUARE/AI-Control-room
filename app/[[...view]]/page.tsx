import { notFound, redirect } from "next/navigation";
import { Room } from "@/components/Room";
import { isView } from "@/lib/views";
import { whoIsIn } from "@/lib/auth";
import { readState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ view?: string[] }> }) {
  const [view = "overview", ...rest] = (await params).view ?? [];
  // A preview has its own address, so you can send it to a teammate: /preview/excel-post
  if (!isView(view) || rest.length > (view === "preview" ? 1 : 0)) notFound();
  const me = await whoIsIn();
  if (!me) redirect("/login");
  return <Room first={await readState(me)} start={view} piece={rest[0]} />;
}
