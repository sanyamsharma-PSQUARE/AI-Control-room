import { notFound, redirect } from "next/navigation";
import { Room } from "@/components/Room";
import { isView } from "@/lib/views";
import { whoIsIn } from "@/lib/auth";
import { readState } from "@/lib/state";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ view?: string[] }> }) {
  const [view = "overview", ...rest] = (await params).view ?? [];
  if (rest.length || !isView(view)) notFound();
  const me = await whoIsIn();
  if (!me) redirect("/login");
  return <Room first={await readState(me)} start={view} />;
}
