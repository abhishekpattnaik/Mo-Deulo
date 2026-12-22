import type { Metadata } from "next";
import { TrustWorkspace } from "@/features/trust/TrustWorkspace";

export const metadata: Metadata = { title: "Trust worklist · Mo Deula Portal" };

export default function TrustPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="print:hidden">
        <p className="text-xs font-medium text-accent">Tier 2 · Temple Trust</p>
        <h1 className="text-2xl font-bold">Daily worklist</h1>
        <p className="mt-1 text-sm text-ink-2">Accept paid bookings, assign a pandit, then print the day list.</p>
      </div>
      <TrustWorkspace />
    </div>
  );
}
