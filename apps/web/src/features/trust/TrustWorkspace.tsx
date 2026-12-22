"use client";

import { StaffGate } from "@/shared/StaffGate";
import { FeedPosts } from "./FeedPosts";
import { PanditRequests } from "./PanditRequests";
import { RitualTimes } from "./RitualTimes";
import { TempleProfile } from "./TempleProfile";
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

/** The temple's details and photos, behind the same sign-in. */
export function TempleWorkspace() {
  return <StaffGate need="trust">{(memberships) => <TempleProfile memberships={memberships} />}</StaffGate>;
}

/** Pandits who serve the temple, and requests to join it, behind the same sign-in. */
export function PanditsWorkspace() {
  return <StaffGate need="trust">{(memberships) => <PanditRequests memberships={memberships} />}</StaffGate>;
}
