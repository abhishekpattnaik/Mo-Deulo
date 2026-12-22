import type { Metadata } from "next";
import { FeedWorkspace } from "@/features/trust/TrustWorkspace";

export const metadata: Metadata = { title: "Feed · Mo Deula Portal" };

export default function FeedPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium text-accent">Tier 2 · Temple Trust</p>
        <h1 className="text-2xl font-bold">Feed</h1>
        <p className="mt-1 text-sm text-ink-2">
          Announcements, festival reminders, the shloka of the day and darshan highlights. Devotees see them on the app&apos;s Today screen.
        </p>
      </div>
      <FeedWorkspace />
    </div>
  );
}
