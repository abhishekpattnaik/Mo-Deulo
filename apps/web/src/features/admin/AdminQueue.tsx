"use client";

import { useState } from "react";
import { templeName } from "@/shared/catalog";
import { formatDateTime, formatMoney } from "@/shared/format";
import { StatusPill, type StatusTone } from "@/shared/StatusPill";
import { reconciliationAlerts, streamRequests, type ApprovalStatus } from "./data";

const APPROVAL_TONE: Record<ApprovalStatus, StatusTone> = { pending: "warning", approved: "success", rejected: "error" };
const APPROVAL_LABEL: Record<ApprovalStatus, string> = { pending: "Pending", approved: "Approved", rejected: "Rejected" };
const FILTERS: ApprovalStatus[] = ["pending", "approved", "rejected"];

const th = "px-3 py-2 text-left text-xs font-medium text-ink-3";
const td = "px-3 py-3 align-top text-sm";
const btn = "min-h-9 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold";

export function AdminQueue() {
  // Sample build: decisions live in this browser tab only.
  const [streams, setStreams] = useState(streamRequests);
  const [filter, setFilter] = useState<ApprovalStatus>("pending");
  const [refunded, setRefunded] = useState<string[]>([]);

  const decide = (id: string, status: ApprovalStatus) =>
    setStreams((list) => list.map((s) => (s.id === id ? { ...s, status } : s)));
  const visible = streams.filter((s) => s.status === filter);
  const count = (status: ApprovalStatus) => streams.filter((s) => s.status === status).length;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Stream approval queue</h2>
          <p className="text-sm text-ink-2">
            A darshan appears in the app only after its channel and video are approved here.
          </p>
        </div>
        <div className="flex gap-2" role="tablist" aria-label="Approval status">
          {FILTERS.map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`min-h-9 rounded-full border px-4 text-sm font-medium ${
                filter === f ? "border-accent bg-accent text-on-dark" : "border-line bg-surface text-ink-2"
              }`}
            >
              {APPROVAL_LABEL[f]} ({count(f)})
            </button>
          ))}
        </div>
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[720px] border-collapse">
            <thead className="border-b border-line bg-subtle">
              <tr>
                <th className={th}>Temple</th>
                <th className={th}>Darshan</th>
                <th className={th}>Channel</th>
                <th className={th}>Video ID</th>
                <th className={th}>Scheduled</th>
                <th className={th}>Status</th>
                <th className={th}>Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr><td className={`${td} text-ink-2`} colSpan={7}>Nothing in this list.</td></tr>
              )}
              {visible.map((s) => (
                <tr key={s.id} className="border-b border-line last:border-0">
                  <td className={td}>{templeName(s.temple_id)}</td>
                  <td className={td}>
                    <div className="font-semibold">{s.title}</div>
                    <div className="text-xs text-ink-3">{s.submitted_by}</div>
                  </td>
                  <td className={td}>
                    <div>{s.channel_name}</div>
                    <div className="font-mono text-xs text-ink-3">{s.channel_id}</div>
                  </td>
                  <td className={`${td} whitespace-nowrap font-mono`}>{s.video_id}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(s.scheduled_at)}</td>
                  <td className={td}><StatusPill label={APPROVAL_LABEL[s.status]} tone={APPROVAL_TONE[s.status]} /></td>
                  <td className={td}>
                    <div className="flex gap-2">
                      {s.status !== "approved" && (
                        <button className={`${btn} border-accent bg-accent text-on-dark`} onClick={() => decide(s.id, "approved")}>Approve</button>
                      )}
                      {s.status !== "rejected" && (
                        <button className={`${btn} border-line bg-surface`} onClick={() => decide(s.id, "rejected")}>Reject</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Payment reconciliation alerts</h2>
          <p className="text-sm text-ink-2">
            Bookings waiting for a refund. The audited ledger (who, why, when) is built in Phase 3.
          </p>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[720px] border-collapse">
            <thead className="border-b border-line bg-subtle">
              <tr>
                <th className={th}>Booking</th>
                <th className={th}>Temple</th>
                <th className={th}>Reason</th>
                <th className={th}>Raised</th>
                <th className={`${th} text-right`}>Amount</th>
                <th className={th}>Payment</th>
                <th className={th}>Action</th>
              </tr>
            </thead>
            <tbody>
              {reconciliationAlerts.map((a) => {
                const done = refunded.includes(a.id);
                return (
                  <tr key={a.id} className="border-b border-line last:border-0">
                    <td className={td}>
                      <div className="whitespace-nowrap font-mono">{a.booking_id}</div>
                      <div className="text-xs text-ink-3">{a.seva}</div>
                    </td>
                    <td className={td}>{templeName(a.temple_id)}</td>
                    <td className={td}>{a.reason}</td>
                    <td className={`${td} whitespace-nowrap`}>{formatDateTime(a.raised_at)}</td>
                    <td className={`${td} text-right font-semibold tabular-nums`}>{formatMoney(a.amount_paise)}</td>
                    <td className={td}>
                      <StatusPill label={done ? "Refunded" : "Refund pending"} tone={done ? "neutral" : "warning"} />
                    </td>
                    <td className={td}>
                      {!done && (
                        <button className={`${btn} border-line bg-surface`} onClick={() => setRefunded((r) => [...r, a.id])}>
                          Mark refunded
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
