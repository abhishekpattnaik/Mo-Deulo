"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FulfilmentStatus } from "@modeula/shared-types";
import { API, DEFAULT_TEMPLE_ID, ENDPOINTS, FORMAT, PORTAL, SAMPLE_DAYS } from "@/config";
import { ApiError, apiGet, apiPost } from "@/shared/api";
import { FULFILMENT_LABEL, pandits as samplePandits, temples as sampleTemples, type TempleId } from "@/shared/catalog";
import { formatDay, formatMoney, formatTime } from "@/shared/format";
import type { Membership } from "@/shared/StaffGate";
import { StatusPill, type StatusTone } from "@/shared/StatusPill";
import { worklist as sampleWorklist } from "./data";

const TONE: Record<FulfilmentStatus, StatusTone> = {
  awaiting_trust: "warning", accepted: "neutral", assigned_to_pandit: "neutral", completed: "success", missed: "error",
};

const th = "px-3 py-2 text-left text-xs font-medium text-ink-3 print:px-2 print:text-ink";
const td = "px-3 py-3 align-top text-sm print:px-2 print:py-2";
const btn = "min-h-9 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold";
const select = "min-h-9 rounded-lg border border-line bg-surface px-2 text-sm";

/** One line of the worklist, the same shape whether it came from the server or the sample data. */
interface Row {
  booking_id: string;
  slot_at: string;
  seva: string;
  devotee_name: string;
  gotra?: string | null;
  address?: string | null;
  amount_paise: number;
  fulfilment_status: FulfilmentStatus;
  pandit_id?: string | null;
  /** True once a proof photo is attached to the completed ritual. */
  has_proof?: boolean;
}
type Action = "accept" | "assign" | "unassign" | "complete" | "miss";
interface Option { id: string; name: string }

interface ViewProps {
  temples: Option[];
  days: string[];
  templeId: string;
  day: string;
  rows: Row[];
  pandits: Option[];
  message?: string | null;
  onTemple: (id: string) => void;
  onDay: (day: string) => void;
  onAction: (bookingId: string, action: Action, panditId?: string) => void;
  /** Attaches a photo to a completed ritual as its proof. */
  onProof: (bookingId: string, file: File) => void;
}

/** The worklist table and its print layout. It only displays what it is given. */
function WorklistView({ temples, days, templeId, day, rows, pandits, message, onTemple, onDay, onAction, onProof }: ViewProps) {
  const panditName = (id?: string | null) => pandits.find((p) => p.id === id)?.name ?? "";
  const total = rows.reduce((sum, r) => sum + r.amount_paise, 0);
  const templeName = temples.find((t) => t.id === templeId)?.name ?? templeId;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
          Temple
          <select className={select} value={templeId} onChange={(e) => onTemple(e.target.value)}>
            {temples.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
          Day
          <select className={select} value={day} onChange={(e) => onDay(e.target.value)}>
            {days.map((d) => <option key={d} value={d}>{formatDay(d)}</option>)}
          </select>
        </label>
        <button className={`${btn} ml-auto border-accent bg-accent text-on-dark`} onClick={() => window.print()}>
          Print pandit day list
        </button>
      </div>

      {message && <p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error print:hidden">{message}</p>}

      {/* Printed heading */}
      <div className="hidden print:block">
        <h1 className="text-xl font-bold">Pandit day list · {templeName}</h1>
        <p className="text-sm">{day ? formatDay(day) : ""}</p>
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
            {rows.length === 0 && (
              <tr><td className={`${td} text-ink-2`} colSpan={10}>No paid bookings for this day.</td></tr>
            )}
            {rows.map((r) => {
              const closed = r.fulfilment_status === "completed" || r.fulfilment_status === "missed";
              return (
                <tr key={r.booking_id} className="border-b border-line last:border-0 print:break-inside-avoid">
                  <td className={`${td} whitespace-nowrap font-semibold tabular-nums`}>{formatTime(r.slot_at)}</td>
                  <td className={td}>
                    {r.seva}
                    {r.address && <div className="text-xs text-ink-3 print:text-ink">{r.address}</div>}
                  </td>
                  <td className={td}>{r.devotee_name}</td>
                  <td className={td}>{r.gotra || "—"}</td>
                  <td className={`${td} whitespace-nowrap font-mono text-xs`}>{r.booking_id}</td>
                  <td className={`${td} text-right tabular-nums print:hidden`}>{formatMoney(r.amount_paise)}</td>
                  <td className={td}>
                    <span className="print:hidden"><StatusPill label={FULFILMENT_LABEL[r.fulfilment_status]} tone={TONE[r.fulfilment_status]} /></span>
                    <span className="hidden print:inline">{FULFILMENT_LABEL[r.fulfilment_status]}</span>
                    {r.has_proof && <span className="ml-1 print:hidden"><StatusPill label="Photo added" tone="success" /></span>}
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
                          onChange={(e) => (e.target.value ? onAction(r.booking_id, "assign", e.target.value) : onAction(r.booking_id, "unassign"))}
                        >
                          <option value="">Not assigned</option>
                          {pandits.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                        <span className="hidden print:inline">{panditName(r.pandit_id) || "Not assigned"}</span>
                      </>
                    )}
                  </td>
                  <td className={`${td} print:hidden`}>
                    <div className="flex gap-2">
                      {r.fulfilment_status === "awaiting_trust" && (
                        <button className={`${btn} border-accent bg-accent text-on-dark`} onClick={() => onAction(r.booking_id, "accept")}>Accept</button>
                      )}
                      {r.fulfilment_status === "assigned_to_pandit" && (
                        <>
                          <button className={`${btn} border-accent bg-accent text-on-dark`} onClick={() => onAction(r.booking_id, "complete")}>Mark completed</button>
                          <button className={`${btn} border-line bg-surface`} onClick={() => onAction(r.booking_id, "miss")}>Mark missed</button>
                        </>
                      )}
                      {r.fulfilment_status === "completed" && (
                        // The devotee sees this photo with the receipt, as proof the ritual was performed.
                        <label className={`${btn} flex cursor-pointer items-center border-line bg-surface`}>
                          {r.has_proof ? "Replace photo" : "Add proof photo"}
                          <input
                            type="file" accept="image/*" className="sr-only"
                            aria-label={`Proof photo for ${r.booking_id}`}
                            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) onProof(r.booking_id, file); }}
                          />
                        </label>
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
        {rows.length} paid booking{rows.length === 1 ? "" : "s"} · {formatMoney(total)} collected
      </p>
      <p className="hidden text-xs print:block">{PORTAL.footer}</p>
    </div>
  );
}

const NEXT: Record<Action, FulfilmentStatus> = {
  accept: "accepted", assign: "assigned_to_pandit", unassign: "accepted", complete: "completed", miss: "missed",
};

/** Sample data: changes live in this browser tab only. */
function SampleWorklist() {
  const [rows, setRows] = useState<Row[]>(sampleWorklist);
  const [templeId, setTempleId] = useState<string>(DEFAULT_TEMPLE_ID);
  const [day, setDay] = useState<string>(SAMPLE_DAYS[0]);
  const all = rows as (Row & { temple_id: TempleId })[];
  const visible = all.filter((r) => r.temple_id === templeId && r.slot_at.startsWith(day)).sort((a, b) => a.slot_at.localeCompare(b.slot_at));
  return (
    <WorklistView
      temples={sampleTemples.map((t) => ({ id: t.id, name: t.name }))}
      days={[...SAMPLE_DAYS]}
      templeId={templeId}
      day={day}
      rows={visible}
      pandits={samplePandits.filter((p) => p.temple_id === templeId)}
      onTemple={setTempleId}
      onDay={setDay}
      onAction={(id, action, panditId) =>
        setRows((list) => list.map((r) => (r.booking_id === id
          ? { ...r, fulfilment_status: NEXT[action], pandit_id: action === "assign" ? panditId : action === "unassign" ? undefined : r.pandit_id }
          : r)))}
      onProof={(id) => setRows((list) => list.map((r) => (r.booking_id === id ? { ...r, has_proof: true } : r)))}
    />
  );
}

/** India-time calendar days starting today. */
function upcomingDays(count: number): string[] {
  const now = Date.now() + FORMAT.timeZoneOffsetMs;
  return Array.from({ length: count }, (_, i) => new Date(now + i * 86_400_000).toISOString().slice(0, 10));
}

type Localized = { en: string };

/**
 * Shrinks a photo in the browser and returns it as base64 JPEG. Phone photos
 * are several megabytes; the devotee only needs to see the ritual clearly.
 */
async function toJpegBase64(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, API.proofMaxEdge / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", API.proofQuality).split(",")[1] ?? "";
}

/** Server data: every change is a request, and the server enforces temple access and the ritual track. */
function ServerWorklist({ memberships }: { memberships: Membership[] }) {
  const allowed = useMemo(() => new Set(memberships.filter((m) => m.role !== "pandit").map((m) => m.temple_id)), [memberships]);
  const days = useMemo(() => upcomingDays(API.worklistDays), []);
  const [temples, setTemples] = useState<Option[]>([]);
  const [pandits, setPandits] = useState<(Option & { temple_id: string })[]>([]);
  const [templeId, setTempleId] = useState<string>("");
  const [day, setDay] = useState<string>(days[0]);
  const [rows, setRows] = useState<Row[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const fail = (e: unknown) => setMessage(e instanceof ApiError ? e.message : "Something went wrong.");

  useEffect(() => {
    Promise.all([
      apiGet<{ id: string; name: Localized }[]>(ENDPOINTS.temples),
      apiGet<{ id: string; temple_id: string; name: Localized }[]>(ENDPOINTS.pandits),
    ]).then(([t, p]) => {
      const mine = t.filter((x) => allowed.has(x.id)).map((x) => ({ id: x.id, name: x.name.en }));
      setTemples(mine);
      setTempleId((current) => current || mine[0]?.id || "");
      setPandits(p.map((x) => ({ id: x.id, temple_id: x.temple_id, name: x.name.en })));
    }).catch(fail);
  }, [allowed]);

  const load = useCallback(() => {
    if (!templeId) return;
    apiGet<(Omit<Row, "seva"> & { seva: Localized })[]>(ENDPOINTS.worklist(templeId, day))
      .then((list) => { setRows(list.map((r) => ({ ...r, seva: r.seva.en }))); setMessage(null); })
      .catch(fail);
  }, [templeId, day]);
  useEffect(load, [load]);

  const act = (bookingId: string, action: Action, panditId?: string) => {
    setMessage(null);
    apiPost<Omit<Row, "seva"> & { seva: Localized }>(ENDPOINTS.fulfilment(bookingId), { action, ...(panditId ? { pandit_id: panditId } : {}) })
      .then((updated) => setRows((list) => list.map((r) => (r.booking_id === bookingId ? { ...updated, seva: updated.seva.en } : r))))
      .catch((e: unknown) => { fail(e); load(); });
  };

  const attach = (bookingId: string, file: File) => {
    setMessage(null);
    toJpegBase64(file)
      .then((data) => apiPost<Omit<Row, "seva"> & { seva: Localized }>(ENDPOINTS.proof(bookingId), { content_type: "image/jpeg", data_base64: data }))
      .then((updated) => setRows((list) => list.map((r) => (r.booking_id === bookingId ? { ...updated, seva: updated.seva.en } : r))))
      .catch((e: unknown) => setMessage(e instanceof ApiError ? e.message : "That file could not be read as a photo."));
  };

  return (
    <WorklistView
      temples={temples}
      days={days}
      templeId={templeId}
      day={day}
      rows={rows}
      pandits={pandits.filter((p) => p.temple_id === templeId)}
      message={message}
      onTemple={setTempleId}
      onDay={setDay}
      onAction={act}
      onProof={attach}
    />
  );
}

/** `memberships` is null on sample data and the signed-in person's temples on server data. */
export function TrustWorklist({ memberships }: { memberships: Membership[] | null }) {
  return memberships ? <ServerWorklist memberships={memberships} /> : <SampleWorklist />;
}
