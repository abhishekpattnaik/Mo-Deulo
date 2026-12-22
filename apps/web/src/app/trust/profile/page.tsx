import type { Metadata } from "next";
import { TempleWorkspace } from "@/features/trust/TrustWorkspace";

export const metadata: Metadata = { title: "Temple profile · Mo Deula Portal" };

export default function TemplePage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium text-accent">Tier 2 · Temple Trust</p>
        <h1 className="text-2xl font-bold">Temple profile</h1>
        <p className="mt-1 text-sm text-ink-2">
          Your temple&apos;s name, city, description, photos and live darshan link, as its followers see them in the app.
        </p>
      </div>
      <TempleWorkspace />
    </div>
  );
}
