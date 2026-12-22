import type { Metadata } from "next";
import { PanditsWorkspace } from "@/features/trust/TrustWorkspace";

export const metadata: Metadata = { title: "Pandits · Mo Deula Portal" };

export default function PanditsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium text-accent">Tier 2 · Temple Trust</p>
        <h1 className="text-2xl font-bold">Pandits</h1>
        <p className="mt-1 text-sm text-ink-2">
          Pandits ask to be listed at your temple from the app. Those you approve appear to your followers as available pandits and can be given bookings.
        </p>
      </div>
      <PanditsWorkspace />
    </div>
  );
}
