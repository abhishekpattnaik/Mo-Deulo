"use client";

import { StaffGate } from "@/shared/StaffGate";
import { RitualTimes } from "./RitualTimes";
import { TrustWorklist } from "./TrustWorklist";

/** The trust worklist behind a staff sign-in (trust staff and platform admins). */
export function TrustWorkspace() {
  return <StaffGate need="trust">{(memberships) => <TrustWorklist memberships={memberships} />}</StaffGate>;
}

/** The temple's ritual times, behind the same sign-in. */
export function RitualsWorkspace() {
  return <StaffGate need="trust">{(memberships) => <RitualTimes memberships={memberships} />}</StaffGate>;
}
