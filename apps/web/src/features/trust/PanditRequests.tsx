"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DEFAULT_TEMPLE_ID, ENDPOINTS } from "@/config";
import { ApiError, apiGet, apiPost } from "@/shared/api";
import { pandits as samplePandits, temples as sampleTemples } from "@/shared/catalog";
import { formatDateTime } from "@/shared/format";
import type { Membership } from "@/shared/StaffGate";
import { StatusPill, type StatusTone } from "@/shared/StatusPill";

type Status = "pending" | "approved" | "rejected";
interface PanditProfile { id: string; name: { en: string }; speciality: { en: string }; years_experience: number; languages: string[]; bio?: { en: string } | null; kyc_status: string }
interface Request { id: string; temple_id: string; status: Status; message?: string | null; created_at: string; pandit: PanditProfile }
interface Option { id: string; name: string }

const STATUS: Record<Status, { label: string; tone: StatusTone }> = {
  pending: { label: "Waiting for you", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "neutral" },
};
const LANGUAGE: Record<string, string> = { or: "Odia", hi: "Hindi", en: "English" };

const th = "px-3 py-2 text-left text-xs font-medium text-ink-3";
const td = "px-3 py-3 align-top text-sm";
const btn = "min-h-9 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold";
const field = "min-h-9 rounded-lg border border-line bg-surface px-2 text-sm";

interface ViewProps {
  temples: Option[];
  templeId: string;
  requests: Request[];
  message?: string | null;
  onTemple: (id: string) => void;
  onDecide: (requestId: string, status: "approved" | "rejected") => void;
}

/** The requests to a temple and its approved pandits. It only displays what it is given. */
function PanditRequestsView({ temples, templeId, requests, message, onTemple, onDecide }: ViewProps) {
  const approved = requests.filter((r) => r.status === "approved").length;
  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 self-start text-xs font-medium text-ink-2">
        Temple
        <select className={field} value={templeId} onChange={(e) => onTemple(e.target.value)}>
          {temples.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>

      {message && <p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{message}</p>}
      <p className="text-sm text-ink-2">{approved} available pandit{approved === 1 ? "" : "s"} listed to your followers.</p>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[820px] border-collapse">
          <thead className="border-b border-line bg-subtle">
            <tr>
              <th className={th}>Pandit</th>
              <th className={th}>Experience</th>
              <th className={th}>Languages</th>
              <th className={th}>Asked</th>
              <th className={th}>Status</th>
              <th className={th}>Action</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 && <tr><td className={`${td} text-ink-2`} colSpan={6}>No pandit has asked to join this temple yet.</td></tr>}
            {requests.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0">
                <td className={td}>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{r.pandit.name.en}</span>
                    {r.pandit.kyc_status === "verified" && <StatusPill label="Verified" tone="success" />}
                  </div>
                  <div className="text-xs text-ink-3">{r.pandit.speciality.en}</div>
                  {r.pandit.bio?.en && <div className="mt-1 text-xs text-ink-2">{r.pandit.bio.en}</div>}
                  {r.message && <div className="mt-1 text-xs italic text-ink-2">“{r.message}”</div>}
                </td>
                <td className={`${td} whitespace-nowrap`}>{r.pandit.years_experience} year{r.pandit.years_experience === 1 ? "" : "s"}</td>
                <td className={td}>{r.pandit.languages.map((l) => LANGUAGE[l] ?? l).join(", ")}</td>
                <td className={`${td} whitespace-nowrap`}>{formatDateTime(r.created_at)}</td>
                <td className={td}><StatusPill label={STATUS[r.status].label} tone={STATUS[r.status].tone} /></td>
                <td className={td}>
                  <div className="flex gap-2">
                    {r.status !== "approved" && <button className={`${btn} border-accent bg-accent text-on-dark`} onClick={() => onDecide(r.id, "approved")}>Approve</button>}
                    {r.status === "pending" && <button className={`${btn} border-line bg-surface`} onClick={() => onDecide(r.id, "rejected")}>Reject</button>}
                    {r.status === "approved" && (
                      <button
                        className={`${btn} border-line bg-surface text-error`}
                        onClick={() => { if (window.confirm(`Remove ${r.pandit.name.en} from this temple? They will no longer be listed or given bookings.`)) onDecide(r.id, "rejected"); }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Sample data: changes live in this browser tab only. */
function SamplePanditRequests() {
  const [templeId, setTempleId] = useState<string>(DEFAULT_TEMPLE_ID);
  const [rows, setRows] = useState<Request[]>(() => samplePandits.map((p, i) => ({
    id: `request-${p.id}`, temple_id: p.temple_id, status: i % 2 === 0 ? "approved" : "pending", created_at: "2026-12-20T09:00:00+05:30",
    pandit: { id: p.id, name: { en: p.name }, speciality: { en: "Grah Pravesh, Satyanarayan Puja" }, years_experience: 10 + i, languages: ["or", "hi"], kyc_status: "verified" },
  })));
  return (
    <PanditRequestsView
      temples={sampleTemples.map((t) => ({ id: t.id, name: t.name }))}
      templeId={templeId}
      requests={rows.filter((r) => r.temple_id === templeId)}
      onTemple={setTempleId}
      onDecide={(id, status) => setRows((list) => list.map((r) => (r.id === id ? { ...r, status } : r)))}
    />
  );
}

/** Server data: every decision is a request, and the server checks the caller's access to the temple. */
function ServerPanditRequests({ memberships }: { memberships: Membership[] }) {
  const allowed = useMemo(() => new Set(memberships.filter((m) => m.role !== "pandit").map((m) => m.temple_id)), [memberships]);
  const [temples, setTemples] = useState<Option[]>([]);
  const [templeId, setTempleId] = useState<string>("");
  const [requests, setRequests] = useState<Request[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const fail = (e: unknown) => setMessage(e instanceof ApiError ? e.message : "Something went wrong.");

  useEffect(() => {
    apiGet<{ id: string; name: { en: string } }[]>(ENDPOINTS.temples).then((list) => {
      const mine = list.filter((t) => allowed.has(t.id)).map((t) => ({ id: t.id, name: t.name.en }));
      setTemples(mine);
      setTempleId((current) => current || mine[0]?.id || "");
    }).catch(fail);
  }, [allowed]);

  const load = useCallback(() => {
    if (!templeId) return;
    apiGet<Request[]>(ENDPOINTS.panditRequests(templeId)).then((list) => { setRequests(list); setMessage(null); }).catch(fail);
  }, [templeId]);
  useEffect(load, [load]);

  return (
    <PanditRequestsView
      temples={temples}
      templeId={templeId}
      requests={requests.filter((r) => r.temple_id === templeId)}
      message={message}
      onTemple={setTempleId}
      onDecide={(id, status) => {
        setMessage(null);
        apiPost<Request[]>(ENDPOINTS.panditDecision(id), { status }).then(setRequests).catch((e: unknown) => { fail(e); load(); });
      }}
    />
  );
}

/** `memberships` is null on sample data and the signed-in person's temples on server data. */
export function PanditRequests({ memberships }: { memberships: Membership[] | null }) {
  return memberships ? <ServerPanditRequests memberships={memberships} /> : <SamplePanditRequests />;
}
