"use client";

import { useState } from "react";
import type { FulfilmentStatus } from "@modeula/shared-types";
import { DEFAULT_TEMPLE_ID, PORTAL, SAMPLE_DAYS } from "@/config";
import { FULFILMENT_LABEL, pandits, temples, templeName, type TempleId } from "@/shared/catalog";
import { formatDay, formatMoney, formatTime } from "@/shared/format";
import { StatusPill, type StatusTone } from "@/shared/StatusPill";
import { worklist, type WorklistRow } from "./data";

const TONE: Record<FulfilmentStatus, StatusTone> = {
  awaiting_trust: "warning", accepted: "neutral", assigned_to_pandit: "neutral", completed: "success", missed: "error",
};

const th = "px-3 py-2 text-left text-xs font-medium text-ink-3 print:px-2 print:text-ink";
const td = "px-3 py-3 align-top text-sm print:px-2 print:py-2";
const btn = "min-h-9 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold";
const select = "min-h-9 rounded-lg border border-line bg-surface px-2 text-sm";

export function TrustWorklist() {
  // Sample build: changes live in this browser tab only. In Phase 2 a trust user
  // sees one temple, enforced by row-level security on temple_id.
  const [rows, setRows] = useState<WorklistRow[]>(worklist);
  const [templeId, setTempleId] = useState<TempleId>(DEFAULT_TEMPLE_ID);
  const [day, setDay] = useState<string>(SAMPLE_DAYS[0]);

  const update = (id: string, patch: Partial<WorklistRow>) =>
    setRows((list) => list.map((r) => (r.booking_id === id ? { ...r, ...patch } : r)));

  const visible = rows
    .filter((r) => r.temple_id === templeId && r.slot_at.startsWith(day))
    .sort((a, b) => a.slot_at.localeCompare(b.slot_at));
  const templePandits = pandits.filter((p) => p.temple_id === templeId);
  const panditName = (id?: string) => pandits.find((p) => p.id === id)?.name ?? "";
  const total = visible.reduce((sum, r) => sum + r.amount_paise, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
          Temple
          <select className={select} value={templeId} onChange={(e) => setTempleId(e.target.value as TempleId)}>
            {temples.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
          Day
          <select className={select} value={day} onChange={(e) => setDay(e.target.value)}>
            {SAMPLE_DAYS.map((d) => <option key={d} value={d}>{formatDay(d)}</option>)}
          </select>
        </label>
        <button className={`${btn} ml-auto border-accent bg-accent text-on-dark`} onClick={() => window.print()}>
          Print pandit day list
        </button>
      </div>

      {/* Printed heading */}
      <div className="hidden print:block">
        <h1 className="text-xl font-bold">Pandit day list · {templeName(templeId)}</h1>
        <p className="text-sm">{formatDay(day)}</p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface print:overflow-visible print:rounded-none print:border-0">
        <table className="w-full min-w-[820px] border-collapse print:min-w-0">
          <thead className="border-b border-line bg-subtle print:bg-surface">
            <tr>
              <th className={th}>Time</th>
              <th className={th}>Seva</th>
              <th className={th}>Devotee (sankalp)</th>
              <th className={th}>Gotra</th>
              <th className={th}>Booking ID</th>
              <th className={`${th} text-right print:hidden`}>Amount</th>
              <th className={th}>Status</th>
              <th className={th}>Pandit</th>
              <th className={`${th} print:hidden`}>Action</th>
              <th className={`${th} hidden print:table-cell`}>Done</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr><td className={`${td} text-ink-2`} colSpan={10}>No paid bookings for this day.</td></tr>
            )}
            {visible.map((r) => {
              const closed = r.fulfilment_status === "completed" || r.fulfilment_status === "missed";
              return (
                <tr key={r.booking_id} className="border-b border-line last:border-0 print:break-inside-avoid">
                  <td className={`${td} whitespace-nowrap font-semibold tabular-nums`}>{formatTime(r.slot_at)}</td>
                  <td className={td}>
                    {r.seva}
                    {r.address && <div className="text-xs text-ink-3 print:text-ink">{r.address}</div>}
                  </td>
                  <td className={td}>{r.devotee_name}</td>
                  <td className={td}>{r.gotra ?? "—"}</td>
                  <td className={`${td} whitespace-nowrap font-mono text-xs`}>{r.booking_id}</td>
                  <td className={`${td} text-right tabular-nums print:hidden`}>{formatMoney(r.amount_paise)}</td>
                  <td className={td}>
                    <span className="print:hidden"><StatusPill label={FULFILMENT_LABEL[r.fulfilment_status]} tone={TONE[r.fulfilment_status]} /></span>
                    <span className="hidden print:inline">{FULFILMENT_LABEL[r.fulfilment_status]}</span>
                  </td>
                  <td className={td}>
                    {r.fulfilment_status === "awaiting_trust" || closed ? (
                      <span>{panditName(r.pandit_id) || "—"}</span>
                    ) : (
                      <>
                        <select
                          className={`${select} print:hidden`}
                          aria-label={`Pandit for ${r.booking_id}`}
                          value={r.pandit_id ?? ""}
                          onChange={(e) =>
                            update(r.booking_id, e.target.value
                              ? { pandit_id: e.target.value, fulfilment_status: "assigned_to_pandit" }
                              : { pandit_id: undefined, fulfilment_status: "accepted" })
                          }
                        >
                          <option value="">Not assigned</option>
                          {templePandits.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                        <span className="hidden print:inline">{panditName(r.pandit_id) || "Not assigned"}</span>
                      </>
                    )}
                  </td>
                  <td className={`${td} print:hidden`}>
                    <div className="flex gap-2">
                      {r.fulfilment_status === "awaiting_trust" && (
                        <button className={`${btn} border-accent bg-accent text-on-dark`} onClick={() => update(r.booking_id, { fulfilment_status: "accepted" })}>Accept</button>
                      )}
                      {r.fulfilment_status === "assigned_to_pandit" && (
                        <>
                          <button className={`${btn} border-accent bg-accent text-on-dark`} onClick={() => update(r.booking_id, { fulfilment_status: "completed" })}>Mark completed</button>
                          <button className={`${btn} border-line bg-surface`} onClick={() => update(r.booking_id, { fulfilment_status: "missed" })}>Mark missed</button>
                        </>
                      )}
                    </div>
                  </td>
                  <td className={`${td} hidden print:table-cell`}>
                    <span className="inline-block h-4 w-4 border border-ink" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-sm text-ink-2 print:hidden">
        {visible.length} paid booking{visible.length === 1 ? "" : "s"} · {formatMoney(total)} collected
      </p>
      <p className="hidden text-xs print:block">{PORTAL.footer}</p>
    </div>
  );
}
