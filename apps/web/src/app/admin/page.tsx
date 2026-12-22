import type { Metadata } from "next";
import { AdminWorkspace } from "@/features/admin/AdminWorkspace";

export const metadata: Metadata = { title: "Admin queue · Mo Deula Portal" };

export default function AdminPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium text-accent">Tier 1 · Platform Admin</p>
        <h1 className="text-2xl font-bold">Admin queue</h1>
      </div>
      <AdminWorkspace />
    </div>
  );
}
