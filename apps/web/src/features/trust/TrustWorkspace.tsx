"use client";

import { StaffGate } from "@/shared/StaffGate";
import { TrustWorklist } from "./TrustWorklist";

/** The trust worklist behind a staff sign-in (trust staff and platform admins). */
export function TrustWorkspace() {
  return <StaffGate need="trust">{(memberships) => <TrustWorklist memberships={memberships} />}</StaffGate>;
}
