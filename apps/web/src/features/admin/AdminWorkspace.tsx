"use client";

import { StaffGate } from "@/shared/StaffGate";
import { AdminQueue } from "./AdminQueue";
import { ReportedPosts } from "./ReportedPosts";

/** The admin queue behind a staff sign-in (platform admins only). */
export function AdminWorkspace() {
  return (
    <StaffGate need="admin">
      {(memberships) => (
        <div className="flex flex-col gap-8">
          <ReportedPosts memberships={memberships} />
          <AdminQueue memberships={memberships} />
        </div>
      )}
    </StaffGate>
  );
}
