"use client";

import { StaffGate } from "@/shared/StaffGate";
import { FeedPosts } from "./FeedPosts";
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

/** Posts for the app's feed, behind the same sign-in. */
export function FeedWorkspace() {
  return <StaffGate need="trust">{(memberships) => <FeedPosts memberships={memberships} />}</StaffGate>;
}
