import Link from "next/link";
import { tokens } from "@modeula/ui-tokens";
import { WORKSPACES } from "@/config";

export default function Home() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Choose a workspace</h1>
        <p className="mt-1 text-ink-2">
          Staff sign in on the next screen. What you can see and change depends on your role and your temple.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {WORKSPACES.map((w) => (
          <Link
            key={w.href}
            href={w.href}
            className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition-shadow hover:shadow-lg"
          >
            <div
              className="px-5 py-4 text-on-dark"
              style={{ background: `linear-gradient(120deg, ${tokens.gradients[w.gradient].join(", ")})` }}
            >
              <p className="text-xs font-medium text-on-dark-muted">{w.tier}</p>
              <h2 className="mt-1 text-lg font-semibold">{w.title}</h2>
            </div>
            <p className="p-5 text-sm text-ink-2">{w.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
