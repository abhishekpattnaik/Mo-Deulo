"use client";

import { useCallback, useEffect, useState } from "react";
import { ENDPOINTS } from "@/config";
import { ApiError, apiGet, apiPost } from "@/shared/api";
import { formatDateTime } from "@/shared/format";
import type { Membership } from "@/shared/StaffGate";

interface Reported {
  post_id: string;
  body: string;
  image_url?: string | null;
  created_at: string;
  author_name?: string | null;
  report_count: number;
  first_reported_at: string;
  reasons: string[];
}
type Action = "remove" | "dismiss";

const btn = "min-h-9 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold";

/** ⚠️ MOCK reports, shown only when no server is configured. */
const SAMPLE: Reported[] = [
  { post_id: "sample-post-1", body: "Sample devotee post that two people reported.", created_at: "2026-12-22T08:10:00+05:30", author_name: "Sample Devotee A", report_count: 2, first_reported_at: "2026-12-22T09:00:00+05:30", reasons: ["Not devotional"] },
  { post_id: "sample-post-2", body: "Another sample post with a single report and no reason given.", created_at: "2026-12-21T19:30:00+05:30", author_name: "Sample Devotee B", report_count: 1, first_reported_at: "2026-12-22T07:45:00+05:30", reasons: [] },
];

/** The list of reported posts. It only displays what it is given. */
function ReportsView({ reports, message, onDecide }: { reports: Reported[]; message?: string | null; onDecide: (postId: string, action: Action) => void }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">Reported posts</h2>
        <p className="text-sm text-ink-2">
          Posts by devotees that other devotees have reported. Removing a post hides it from everyone; leaving it up clears its reports. Who reported is never shown.
        </p>
      </div>
      {message && <p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{message}</p>}
      {reports.length === 0 && <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-ink-2">Nothing is waiting for review.</p>}
      <ul className="flex flex-col gap-3">
        {reports.map((r) => (
          <li key={r.post_id} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 md:flex-row">
            {r.image_url && (
              // Addresses come from the storage service at run time, so the plain image element is used.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.image_url} alt="Image on the reported post" className="h-32 w-32 shrink-0 rounded-lg object-cover" />
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <p className="text-xs text-ink-3">
                {r.author_name ?? "A devotee"} · posted {formatDateTime(r.created_at)} · {r.report_count} report{r.report_count === 1 ? "" : "s"}, first on {formatDateTime(r.first_reported_at)}
              </p>
              <p className="whitespace-pre-wrap break-words text-sm">{r.body}</p>
              {r.reasons.length > 0 && <p className="text-xs text-ink-2">Reasons given: {r.reasons.map((reason) => `“${reason}”`).join(", ")}</p>}
            </div>
            <div className="flex shrink-0 gap-2 md:flex-col">
              <button
                className={`${btn} border-accent bg-accent text-on-dark`}
                onClick={() => { if (window.confirm("Remove this post? It will disappear for everyone, including its author.")) onDecide(r.post_id, "remove"); }}
              >
                Remove post
              </button>
              <button className={`${btn} border-line bg-surface`} onClick={() => onDecide(r.post_id, "dismiss")}>Leave it up</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Sample data: decisions live in this browser tab only. */
function SampleReports() {
  const [reports, setReports] = useState(SAMPLE);
  return <ReportsView reports={reports} onDecide={(id) => setReports((list) => list.filter((r) => r.post_id !== id))} />;
}

/** Server data: each decision is a request, and the server allows it to platform admins only. */
function ServerReports() {
  const [reports, setReports] = useState<Reported[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const fail = (e: unknown) => setMessage(e instanceof ApiError ? e.message : "Something went wrong.");
  const load = useCallback(() => { apiGet<Reported[]>(ENDPOINTS.reports).then((list) => { setReports(list); setMessage(null); }).catch(fail); }, []);
  useEffect(load, [load]);
  return (
    <ReportsView
      reports={reports}
      message={message}
      onDecide={(postId, action) => { apiPost<Reported[]>(ENDPOINTS.reportDecision(postId), { action }).then(setReports).catch((e: unknown) => { fail(e); load(); }); }}
    />
  );
}

/** `memberships` is null on sample data and the signed-in admin's on server data. */
export function ReportedPosts({ memberships }: { memberships: Membership[] | null }) {
  return memberships ? <ServerReports /> : <SampleReports />;
}
