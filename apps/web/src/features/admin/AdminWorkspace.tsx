"use client";

import { StaffGate } from "@/shared/StaffGate";
import { AdminQueue } from "./AdminQueue";

/** The admin queue behind a staff sign-in (platform admins only). */
export function AdminWorkspace() {
  return <StaffGate need="admin">{(memberships) => <AdminQueue memberships={memberships} />}</StaffGate>;
}
