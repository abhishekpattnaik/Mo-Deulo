"use client";

import { useCallback, useEffect, useState } from "react";
import { ENDPOINTS } from "@/config";
import { ApiError, apiGet, apiPost } from "@/shared/api";
import { templeName } from "@/shared/catalog";
import { formatDateTime, formatMoney } from "@/shared/format";
import type { Membership } from "@/shared/StaffGate";
import { StatusPill, type StatusTone } from "@/shared/StatusPill";
import { reconciliationAlerts, streamRequests, type ApprovalStatus } from "./data";

const APPROVAL_TONE: Record<ApprovalStatus, StatusTone> = { pending: "warning", approved: "success", rejected: "error" };
const APPROVAL_LABEL: Record<ApprovalStatus, string> = { pending: "Pending", approved: "Approved", rejected: "Rejected" };
const FILTERS: ApprovalStatus[] = ["pending", "approved", "rejected"];

const th = "px-3 py-2 text-left text-xs font-medium text-ink-3";
const td = "px-3 py-3 align-top text-sm";
const btn = "min-h-9 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold";

/** The same shapes whether the data came from the server or the sample. */
interface Channel { id: string; temple: string; title: string; channelId: string; status: ApprovalStatus }
interface Alert { id: string; bookingId: string; temple: string; seva: string; amountPaise: number; reason: string; raisedAt: string; refunded: boolean }

interface ViewProps {
  channels: Channel[];
  alerts: Alert[];
  message?: string | null;
  onDecide: (id: string, status: "approved" | "rejected") => void;
  onRefunded: (alert: Alert) => void;
}

function AdminView({ channels, alerts, message, onDecide, onRefunded }: ViewProps) {
  const [filter, setFilter] = useState<ApprovalStatus>("pending");
  const visible = channels.filter((c) => c.status === filter);
  const count = (status: ApprovalStatus) => channels.filter((c) => c.status === status).length;

  return (
    <div className="flex flex-col gap-8">
      {message && <p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{message}</p>}

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Channel approval queue</h2>
          <p className="text-sm text-ink-2">A temple&apos;s darshan appears in the app only after its YouTube channel is approved here.</p>
        </div>
        <div className="flex gap-2" role="tablist" aria-label="Approval status">
          {FILTERS.map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`min-h-9 rounded-full border px-4 text-sm font-medium ${filter === f ? "border-accent bg-accent text-on-dark" : "border-line bg-surface text-ink-2"}`}
            >
              {APPROVAL_LABEL[f]} ({count(f)})
            </button>
          ))}
        </div>
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[640px] border-collapse">
            <thead className="border-b border-line bg-subtle">
              <tr>
                <th className={th}>Temple</th>
                <th className={th}>Channel</th>
                <th className={th}>Channel ID</th>
                <th className={th}>Status</th>
                <th className={th}>Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && <tr><td className={`${td} text-ink-2`} colSpan={5}>Nothing in this list.</td></tr>}
              {visible.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0">
                  <td className={td}>{c.temple}</td>
                  <td className={`${td} font-semibold`}>{c.title}</td>
                  <td className={`${td} whitespace-nowrap font-mono`}>{c.channelId}</td>
                  <td className={td}><StatusPill label={APPROVAL_LABEL[c.status]} tone={APPROVAL_TONE[c.status]} /></td>
                  <td className={td}>
                    <div className="flex gap-2">
                      {c.status !== "approved" && <button className={`${btn} border-accent bg-accent text-on-dark`} onClick={() => onDecide(c.id, "approved")}>Approve</button>}
                      {c.status !== "rejected" && <button className={`${btn} border-line bg-surface`} onClick={() => onDecide(c.id, "rejected")}>Reject</button>}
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
          <p className="text-sm text-ink-2">Bookings waiting for a refund. Marking one refunded records who did it; moving the money is part of real payments, which are deferred.</p>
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
              {alerts.length === 0 && <tr><td className={`${td} text-ink-2`} colSpan={7}>No refunds are waiting.</td></tr>}
              {alerts.map((a) => (
                <tr key={a.id} className="border-b border-line last:border-0">
                  <td className={td}>
                    <div className="whitespace-nowrap font-mono">{a.bookingId}</div>
                    <div className="text-xs text-ink-3">{a.seva}</div>
                  </td>
                  <td className={td}>{a.temple}</td>
                  <td className={td}>{a.reason}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(a.raisedAt)}</td>
                  <td className={`${td} text-right font-semibold tabular-nums`}>{formatMoney(a.amountPaise)}</td>
                  <td className={td}><StatusPill label={a.refunded ? "Refunded" : "Refund pending"} tone={a.refunded ? "neutral" : "warning"} /></td>
                  <td className={td}>
                    {!a.refunded && <button className={`${btn} border-line bg-surface`} onClick={() => onRefunded(a)}>Mark refunded</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** Sample data: decisions live in this browser tab only. */
function SampleAdmin() {
  const [channels, setChannels] = useState<Channel[]>(() =>
    streamRequests.map((s) => ({ id: s.id, temple: templeName(s.temple_id), title: s.channel_name, channelId: s.channel_id, status: s.status })));
  const [alerts, setAlerts] = useState<Alert[]>(() =>
    reconciliationAlerts.map((a) => ({ id: a.id, bookingId: a.booking_id, temple: templeName(a.temple_id), seva: a.seva, amountPaise: a.amount_paise, reason: a.reason, raisedAt: a.raised_at, refunded: false })));
  return (
    <AdminView
      channels={channels}
      alerts={alerts}
      onDecide={(id, status) => setChannels((list) => list.map((c) => (c.id === id ? { ...c, status } : c)))}
      onRefunded={(alert) => setAlerts((list) => list.map((a) => (a.id === alert.id ? { ...a, refunded: true } : a)))}
    />
  );
}

type Localized = { en: string };
interface ServerChannel { id: string; temple_id: string; channel_id: string; channel_title: string; status: ApprovalStatus }
interface ServerAlert { booking_id: string; temple_id: string; seva: Localized; amount_paise: number; reason: string; raised_at: string }

/** Server data: every decision is a request, recorded with who made it. */
function ServerAdmin() {
  const [temples, setTemples] = useState<Record<string, string>>({});
  const [channels, setChannels] = useState<ServerChannel[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const fail = (e: unknown) => setMessage(e instanceof ApiError ? e.message : "Something went wrong.");

  const load = useCallback(() => {
    Promise.all([
      apiGet<{ id: string; name: Localized }[]>(ENDPOINTS.temples),
      apiGet<ServerChannel[]>(ENDPOINTS.streams),
      apiGet<ServerAlert[]>(ENDPOINTS.reconciliation),
    ]).then(([t, s, r]) => {
      const names = Object.fromEntries(t.map((x) => [x.id, x.name.en]));
      setTemples(names);
      setChannels(s);
      setAlerts(r.map((a) => ({
        id: a.booking_id, bookingId: a.booking_id, temple: names[a.temple_id] ?? a.temple_id, seva: a.seva.en,
        amountPaise: a.amount_paise, reason: a.reason, raisedAt: a.raised_at, refunded: false,
      })));
    }).catch(fail);
  }, []);
  useEffect(load, [load]);

  return (
    <AdminView
      channels={channels.map((c) => ({ id: c.id, temple: temples[c.temple_id] ?? c.temple_id, title: c.channel_title, channelId: c.channel_id, status: c.status }))}
      alerts={alerts}
      message={message}
      onDecide={(id, status) => {
        setMessage(null);
        apiPost<ServerChannel>(ENDPOINTS.streamDecision(id), { status })
          .then((updated) => setChannels((list) => list.map((c) => (c.id === id ? updated : c))))
          .catch(fail);
      }}
      onRefunded={(alert) => {
        setMessage(null);
        apiPost(ENDPOINTS.refunded(alert.bookingId), {})
          .then(() => setAlerts((list) => list.map((a) => (a.id === alert.id ? { ...a, refunded: true } : a))))
          .catch(fail);
      }}
    />
  );
}

/** `memberships` is null on sample data and the signed-in person's temples on server data. */
export function AdminQueue({ memberships }: { memberships: Membership[] | null }) {
  return memberships ? <ServerAdmin /> : <SampleAdmin />;
}
