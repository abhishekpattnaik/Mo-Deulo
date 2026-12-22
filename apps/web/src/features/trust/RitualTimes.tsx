"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { DEFAULT_TEMPLE_ID, ENDPOINTS, RITUALS } from "@/config";
import { ApiError, apiDelete, apiGet, apiPost, apiPut } from "@/shared/api";
import { temples as sampleTemples } from "@/shared/catalog";
import { formatClock } from "@/shared/format";
import type { Membership } from "@/shared/StaffGate";
import { StatusPill } from "@/shared/StatusPill";
import { rituals as sampleRituals, type RitualRow } from "./data";

type Ritual = Omit<RitualRow, "temple_id">;
type RitualType = Ritual["ritual_type"];
interface Option { id: string; name: string }

/** The form's contents. `id` is null while adding a new ritual. */
interface Draft { id: string | null; ritual_type: RitualType; en: string; or: string; hi: string; starts_at: string; days: number[] }
/** What a save sends: the same shape the server expects. */
interface RitualInput { ritual_type: RitualType; title: Ritual["title"]; starts_at: string; days_of_week: number[] }

const ALL_DAYS = RITUALS.weekdays.map((_, i) => i);
const EMPTY: Draft = { id: null, ritual_type: RITUALS.types[0].value, en: "", or: "", hi: "", starts_at: RITUALS.defaultTime, days: ALL_DAYS };

const TYPE_LABEL = Object.fromEntries(RITUALS.types.map((t) => [t.value, t.label])) as Record<RitualType, string>;
const dayList = (days: number[]) =>
  days.length === ALL_DAYS.length ? "Every day" : [...days].sort().map((d) => RITUALS.weekdays[d]).join(", ");

const th = "px-3 py-2 text-left text-xs font-medium text-ink-3";
const td = "px-3 py-3 align-top text-sm";
const btn = "min-h-9 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold";
const field = "min-h-9 rounded-lg border border-line bg-surface px-2 text-sm";
const label = "flex flex-col gap-1 text-xs font-medium text-ink-2";

interface ViewProps {
  temples: Option[];
  templeId: string;
  rituals: Ritual[];
  message?: string | null;
  onTemple: (id: string) => void;
  /** Resolves to true when the ritual was saved, so the form can be cleared. */
  onSave: (id: string | null, input: RitualInput) => Promise<boolean>;
  onRemove: (id: string) => void;
}

/** The table of ritual times and the form that adds or changes one. It only displays what it is given. */
function RitualTimesView({ temples, templeId, rituals, message, onTemple, onSave, onRemove }: ViewProps) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const editing = draft.id !== null;

  const edit = (r: Ritual) =>
    setDraft({ id: r.id, ritual_type: r.ritual_type, en: r.title.en, or: r.title.or ?? "", hi: r.title.hi ?? "", starts_at: r.starts_at, days: r.days_of_week });

  const toggleDay = (day: number) =>
    set({ days: draft.days.includes(day) ? draft.days.filter((d) => d !== day) : [...draft.days, day] });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const title = { en: draft.en.trim(), ...(draft.or.trim() ? { or: draft.or.trim() } : {}), ...(draft.hi.trim() ? { hi: draft.hi.trim() } : {}) };
    const saved = await onSave(draft.id, { ritual_type: draft.ritual_type, title, starts_at: draft.starts_at, days_of_week: draft.days });
    setBusy(false);
    if (saved) setDraft(EMPTY);
  };

  const remove = (r: Ritual) => {
    if (!window.confirm(`Remove ${r.title.en} at ${formatClock(r.starts_at)}? Devotees will no longer be alerted for it.`)) return;
    if (draft.id === r.id) setDraft(EMPTY);
    onRemove(r.id);
  };

  return (
    <div className="flex flex-col gap-4">
      <label className={`${label} self-start`}>
        Temple
        <select className={field} value={templeId} onChange={(e) => { setDraft(EMPTY); onTemple(e.target.value); }}>
          {temples.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>

      {message && <p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{message}</p>}

      {rituals.some((r) => r.is_mock) && (
        <p className="rounded-lg bg-warning-soft p-3 text-sm text-warning">
          Times marked Sample were not entered by the temple. Change one and save it to confirm it, or remove it.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[820px] border-collapse">
          <thead className="border-b border-line bg-subtle">
            <tr>
              <th className={th}>Time</th>
              <th className={th}>Ritual</th>
              <th className={th}>Odia</th>
              <th className={th}>Hindi</th>
              <th className={th}>Kind</th>
              <th className={th}>Days</th>
              <th className={th}>Status</th>
              <th className={th}>Action</th>
            </tr>
          </thead>
          <tbody>
            {rituals.length === 0 && (
              <tr><td className={`${td} text-ink-2`} colSpan={8}>No ritual times yet. Add the first one below.</td></tr>
            )}
            {rituals.map((r) => (
              <tr key={r.id} className={`border-b border-line last:border-0 ${draft.id === r.id ? "bg-accent-soft" : ""}`}>
                <td className={`${td} whitespace-nowrap font-semibold tabular-nums`}>{formatClock(r.starts_at)}</td>
                <td className={td}>{r.title.en}</td>
                <td className={td}>{r.title.or || "—"}</td>
                <td className={td}>{r.title.hi || "—"}</td>
                <td className={td}>{TYPE_LABEL[r.ritual_type]}</td>
                <td className={td}>{dayList(r.days_of_week)}</td>
                <td className={td}><StatusPill label={r.is_mock ? "Sample" : "Confirmed"} tone={r.is_mock ? "warning" : "success"} /></td>
                <td className={td}>
                  <div className="flex gap-2">
                    <button className={`${btn} border-line bg-surface`} onClick={() => edit(r)}>Change</button>
                    <button className={`${btn} border-line bg-surface text-error`} onClick={() => remove(r)}>Remove</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4">
        <h2 className="text-base font-bold">{editing ? "Change ritual time" : "Add a ritual time"}</h2>
        <div className="flex flex-wrap gap-3">
          <label className={label}>
            Time
            <input className={field} type="time" required value={draft.starts_at} onChange={(e) => set({ starts_at: e.target.value })} />
          </label>
          <label className={label}>
            Kind
            <select className={field} value={draft.ritual_type} onChange={(e) => set({ ritual_type: e.target.value as RitualType })}>
              {RITUALS.types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <label className={`${label} min-w-48 flex-1`}>
            Name in English
            <input className={field} required maxLength={RITUALS.titleMaxLength} value={draft.en} onChange={(e) => set({ en: e.target.value })} />
          </label>
          <label className={`${label} min-w-48 flex-1`}>
            Name in Odia (optional)
            <input className={field} lang="or" maxLength={RITUALS.titleMaxLength} value={draft.or} onChange={(e) => set({ or: e.target.value })} />
          </label>
          <label className={`${label} min-w-48 flex-1`}>
            Name in Hindi (optional)
            <input className={field} lang="hi" maxLength={RITUALS.titleMaxLength} value={draft.hi} onChange={(e) => set({ hi: e.target.value })} />
          </label>
        </div>
        <fieldset className="flex flex-wrap items-center gap-3 text-sm">
          <legend className="mb-1 text-xs font-medium text-ink-2">Days</legend>
          {RITUALS.weekdays.map((name, day) => (
            <label key={name} className="flex items-center gap-1.5">
              <input type="checkbox" checked={draft.days.includes(day)} onChange={() => toggleDay(day)} />
              {name}
            </label>
          ))}
        </fieldset>
        <div className="flex items-center gap-2">
          <button type="submit" disabled={busy || draft.days.length === 0} className={`${btn} border-accent bg-accent text-on-dark disabled:opacity-50`}>
            {editing ? "Save changes" : "Add ritual time"}
          </button>
          {editing && <button type="button" className={`${btn} border-line bg-surface`} onClick={() => setDraft(EMPTY)}>Cancel</button>}
          {draft.days.length === 0 && <span className="text-sm text-error">Choose at least one day.</span>}
        </div>
      </form>
    </div>
  );
}

const byTime = (a: Ritual, b: Ritual) => a.starts_at.localeCompare(b.starts_at) || a.ritual_type.localeCompare(b.ritual_type);

/** Sample data: changes live in this browser tab only. */
function SampleRitualTimes() {
  const [rows, setRows] = useState<RitualRow[]>(sampleRituals);
  const [templeId, setTempleId] = useState<string>(DEFAULT_TEMPLE_ID);
  const [message, setMessage] = useState<string | null>(null);
  const mine = rows.filter((r) => r.temple_id === templeId);

  const save = async (id: string | null, input: RitualInput) => {
    if (mine.some((r) => r.id !== id && r.ritual_type === input.ritual_type && r.starts_at === input.starts_at)) {
      setMessage("This temple already has a ritual of that kind at that time.");
      return false;
    }
    setMessage(null);
    setRows((list) => {
      const saved = { ...input, id: id ?? `ritual-${list.length + 1}-${input.starts_at}`, temple_id: templeId as RitualRow["temple_id"], is_mock: false };
      return id ? list.map((r) => (r.id === id ? saved : r)) : [...list, saved];
    });
    return true;
  };

  return (
    <RitualTimesView
      temples={sampleTemples.map((t) => ({ id: t.id, name: t.name }))}
      templeId={templeId}
      rituals={[...mine].sort(byTime)}
      message={message}
      onTemple={(id) => { setMessage(null); setTempleId(id); }}
      onSave={save}
      onRemove={(id) => setRows((list) => list.filter((r) => r.id !== id))}
    />
  );
}

/** Server data: every change is a request, and the server checks the caller's access to the temple. */
function ServerRitualTimes({ memberships }: { memberships: Membership[] }) {
  const allowed = useMemo(() => new Set(memberships.filter((m) => m.role !== "pandit").map((m) => m.temple_id)), [memberships]);
  const [temples, setTemples] = useState<Option[]>([]);
  const [templeId, setTempleId] = useState<string>("");
  const [rituals, setRituals] = useState<Ritual[]>([]);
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
    apiGet<Ritual[]>(ENDPOINTS.rituals(templeId)).then((list) => { setRituals(list); setMessage(null); }).catch(fail);
  }, [templeId]);
  useEffect(load, [load]);

  const save = async (id: string | null, input: RitualInput) => {
    setMessage(null);
    try {
      const saved = id
        ? await apiPut<Ritual>(ENDPOINTS.ritual(id), input)
        : await apiPost<Ritual>(ENDPOINTS.ritualCreate, { temple_id: templeId, ...input });
      setRituals((list) => [...list.filter((r) => r.id !== saved.id), saved].sort(byTime));
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  };

  const remove = (id: string) => {
    setMessage(null);
    apiDelete(ENDPOINTS.ritual(id))
      .then(() => setRituals((list) => list.filter((r) => r.id !== id)))
      .catch((e: unknown) => { fail(e); load(); });
  };

  return (
    <RitualTimesView
      temples={temples}
      templeId={templeId}
      rituals={rituals}
      message={message}
      onTemple={setTempleId}
      onSave={save}
      onRemove={remove}
    />
  );
}

/** `memberships` is null on sample data and the signed-in person's temples on server data. */
export function RitualTimes({ memberships }: { memberships: Membership[] | null }) {
  return memberships ? <ServerRitualTimes memberships={memberships} /> : <SampleRitualTimes />;
}
