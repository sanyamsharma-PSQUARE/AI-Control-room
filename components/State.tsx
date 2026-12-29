import { CheckCircle, Circle, CircleDashed, CircleHalf, CircleNotch, LockSimple, XCircle, type Icon } from "@phosphor-icons/react";
import type { Idea, Piece } from "./useRoom";

type Status = Idea["status"] | Piece["status"];
const ICON: Record<Status, Icon> = { new: Circle, change: CircleNotch, approved: CheckCircle, stopped: XCircle, queued: CircleDashed, locked: LockSimple, draft: CircleHalf, live: CheckCircle };

/** One small sign per status, the same everywhere. Lilac means it needs a person. */
export function State({ of }: { of: Status }) {
  const I = ICON[of];
  return <I size={16} className={`state ${of}`} weight={of === "live" ? "fill" : of === "draft" ? "duotone" : "regular"} aria-hidden="true" />;
}
