import Link from "next/link";

const ROLES = [
  {
    href: "/admin",
    tier: "Tier 1",
    title: "Platform Admin",
    body: "Approve temple YouTube channels and videos before they appear in the app, and clear payment reconciliation alerts.",
  },
  {
    href: "/trust",
    tier: "Tier 2",
    title: "Temple Trust",
    body: "Accept paid seva bookings, assign pandits and print the pandit day list.",
  },
] as const;

export default function Home() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Choose a workspace</h1>
        <p className="mt-1 text-ink-2">
          Sample build: there is no sign-in yet. Roles and temple access are enforced from Phase 2.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {ROLES.map((r) => (
          <Link
            key={r.href}
            href={r.href}
            className="rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-accent-line hover:bg-accent-soft"
          >
            <p className="text-xs font-medium text-accent">{r.tier}</p>
            <h2 className="mt-1 text-lg font-semibold">{r.title}</h2>
            <p className="mt-2 text-sm text-ink-2">{r.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
