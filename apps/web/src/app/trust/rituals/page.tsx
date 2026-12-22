import type { Metadata } from "next";
import { RitualsWorkspace } from "@/features/trust/TrustWorkspace";

export const metadata: Metadata = { title: "Ritual times · Mo Deula Portal" };

export default function RitualsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium text-accent">Tier 2 · Temple Trust</p>
        <h1 className="text-2xl font-bold">Ritual times</h1>
        <p className="mt-1 text-sm text-ink-2">
          The daily aarti and live chant times at your temple. Devotees who follow the temple are alerted shortly before each one.
        </p>
      </div>
      <RitualsWorkspace />
    </div>
  );
}
