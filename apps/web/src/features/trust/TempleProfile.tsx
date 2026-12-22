"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { DEFAULT_TEMPLE_ID, ENDPOINTS, TEMPLE } from "@/config";
import { ApiError, apiDelete, apiGet, apiPost, apiPut } from "@/shared/api";
import { temples as sampleTemples } from "@/shared/catalog";
import { toJpegBase64 } from "@/shared/image";
import type { Membership } from "@/shared/StaffGate";
import { StatusPill } from "@/shared/StatusPill";

type Text3 = { en: string; or?: string; hi?: string };
interface Photo { id: string; url: string; caption?: Text3 | null; is_cover: boolean }
interface Temple { id: string; city_id?: string; name: Text3; deity: Text3; tagline: Text3; about?: Text3 | null; photos: Photo[]; follower_count?: number }
interface Details { name: Text3; deity: Text3; tagline: Text3; about?: Text3; city_id?: string }
/** The live darshan link the trust has posted, if any. */
interface Live { title: Text3; state: string; youtube_video_id?: string | null; fallback_url?: string | null }
interface Option { id: string; name: string }

const FIELDS = [
  { key: "name", label: "Temple name", required: true, long: false },
  { key: "deity", label: "Presiding deity", required: true, long: false },
  { key: "tagline", label: "Short line (for example, the town)", required: true, long: false },
  { key: "about", label: "About the temple", required: false, long: true },
] as const;
type FieldKey = (typeof FIELDS)[number]["key"];
const LANGUAGES = [{ code: "en", label: "English" }, { code: "or", label: "Odia" }, { code: "hi", label: "Hindi" }] as const;
type Draft = Record<FieldKey, Record<(typeof LANGUAGES)[number]["code"], string>>;

const toDraft = (t: Temple): Draft =>
  Object.fromEntries(FIELDS.map((f) => [f.key, { en: t[f.key]?.en ?? "", or: t[f.key]?.or ?? "", hi: t[f.key]?.hi ?? "" }])) as Draft;

/** Blank translations are left out; a blank description is not sent at all. */
function toDetails(d: Draft): Details {
  const text3 = (v: Draft[FieldKey]): Text3 => ({ en: v.en.trim(), ...(v.or.trim() ? { or: v.or.trim() } : {}), ...(v.hi.trim() ? { hi: v.hi.trim() } : {}) });
  return { name: text3(d.name), deity: text3(d.deity), tagline: text3(d.tagline), ...(d.about.en.trim() ? { about: text3(d.about) } : {}) };
}

const btn = "min-h-9 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold";
const field = "min-h-9 rounded-lg border border-line bg-surface px-2 text-sm";
const label = "flex flex-col gap-1 text-xs font-medium text-ink-2";

interface ViewProps {
  temples: Option[];
  cities: Option[];
  temple: Temple | null;
  live: Live | null;
  message?: string | null;
  saved: boolean;
  onLive: (title: string, url: string) => Promise<boolean>;
  onEndLive: () => void;
  onTemple: (id: string) => void;
  onSave: (details: Details) => Promise<void>;
  onAddPhoto: (file: File, caption: string) => void;
  onCover: (photoId: string) => void;
  onRemovePhoto: (photoId: string) => void;
}

/** The details form and the photo grid. It only displays what it is given. */
function TempleProfileView({ temples, cities, temple, live, message, saved, onTemple, onSave, onAddPhoto, onCover, onRemovePhoto, onLive, onEndLive }: ViewProps) {
  return (
    <div className="flex flex-col gap-4">
      <label className={`${label} self-start`}>
        Temple
        <select className={field} value={temple?.id ?? ""} onChange={(e) => onTemple(e.target.value)}>
          {temples.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>

      {message && <p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{message}</p>}
      {/* Keyed by temple, so switching temple starts the form from that temple's own details. */}
      {temple && typeof temple.follower_count === "number" && (
        <p className="text-sm text-ink-2">{temple.follower_count} follower{temple.follower_count === 1 ? "" : "s"} in the app.</p>
      )}
      {temple && <LiveDarshan key={`live-${temple.id}`} live={live} onLive={onLive} onEndLive={onEndLive} />}
      {temple && <DetailsForm key={temple.id} temple={temple} cities={cities} saved={saved} onSave={onSave} />}
      {temple && <Photos temple={temple} onAddPhoto={onAddPhoto} onCover={onCover} onRemovePhoto={onRemovePhoto} />}
    </div>
  );
}

/** The live darshan link: followers of the temple see it as LIVE in the app the moment it is posted. */
function LiveDarshan({ live, onLive, onEndLive }: { live: Live | null; onLive: (title: string, url: string) => Promise<boolean>; onEndLive: () => void }) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const isLive = live?.state === "live";
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    if (await onLive(title.trim(), url.trim())) { setTitle(""); setUrl(""); }
    setBusy(false);
  };
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center gap-2">
        <h2 className="text-base font-bold">Live darshan</h2>
        {isLive && <StatusPill label="Live now" tone="error" />}
        {live && !isLive && <StatusPill label="Shown as a replay" tone="neutral" />}
      </div>
      {live ? (
        <p className="text-sm text-ink-2">
          {live.title.en}{live.fallback_url ? <> · <a className="text-accent underline" href={live.fallback_url} target="_blank" rel="noreferrer">{live.fallback_url}</a></> : null}
          {live.youtube_video_id ? "" : " (a channel link: it opens in YouTube, not inside the app)"}
        </p>
      ) : (
        <p className="text-sm text-ink-2">No link posted. Devotees who follow the temple see your link in the app, inside the official YouTube player.</p>
      )}
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <label className={label}>
          Title
          <input className={field} required maxLength={TEMPLE.nameMaxLength} placeholder="Sandhya Aarti" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className={`${label} min-w-72 flex-1`}>
          YouTube link
          <input className={field} required type="url" placeholder="https://www.youtube.com/watch?v=…" value={url} onChange={(e) => setUrl(e.target.value)} />
        </label>
        <button type="submit" disabled={busy} className={`${btn} border-accent bg-accent text-on-dark disabled:opacity-50`}>{isLive ? "Replace link" : "Go live"}</button>
        {isLive && <button type="button" className={`${btn} border-line bg-surface`} onClick={onEndLive}>End live</button>}
      </form>
    </section>
  );
}

function DetailsForm({ temple, cities, saved, onSave }: { temple: Temple; cities: Option[]; saved: boolean; onSave: (details: Details) => Promise<void> }) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(temple));
  const [cityId, setCityId] = useState(temple.city_id ?? "");
  const [busy, setBusy] = useState(false);
  const set = (key: FieldKey, code: "en" | "or" | "hi", value: string) => setDraft((d) => ({ ...d, [key]: { ...d[key], [code]: value } }));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    await onSave({ ...toDetails(draft), ...(cityId ? { city_id: cityId } : {}) });
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4">
      <h2 className="text-base font-bold">Details</h2>
      {cities.length > 0 && (
        <label className={`${label} self-start`}>
          City
          <select className={field} value={cityId} onChange={(e) => setCityId(e.target.value)}>
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      )}
      {FIELDS.map((f) => (
        <div key={f.key} className="grid gap-3 md:grid-cols-3">
          {LANGUAGES.map((lang) => {
            const props = {
              className: f.long ? `${field} min-h-28 py-2` : field,
              lang: lang.code,
              required: f.required && lang.code === "en",
              maxLength: f.long ? TEMPLE.aboutMaxLength : TEMPLE.nameMaxLength,
              value: draft[f.key][lang.code],
            };
            return (
              <label key={lang.code} className={label}>
                {f.label} · {lang.label}{f.required && lang.code === "en" ? "" : " (optional)"}
                {f.long
                  ? <textarea {...props} onChange={(e) => set(f.key, lang.code, e.target.value)} />
                  : <input {...props} onChange={(e) => set(f.key, lang.code, e.target.value)} />}
              </label>
            );
          })}
        </div>
      ))}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={busy} className={`${btn} border-accent bg-accent text-on-dark disabled:opacity-50`}>Save details</button>
        {saved && <StatusPill label="Saved. Devotees see this the next time the app refreshes." tone="success" />}
      </div>
    </form>
  );
}

function Photos({ temple, onAddPhoto, onCover, onRemovePhoto }: { temple: Temple; onAddPhoto: (file: File, caption: string) => void; onCover: (id: string) => void; onRemovePhoto: (id: string) => void }) {
  const [caption, setCaption] = useState("");
  const full = temple.photos.length >= TEMPLE.maxPhotos;
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4">
      <div>
        <h2 className="text-base font-bold">Photos</h2>
        <p className="text-sm text-ink-2">
          Up to {TEMPLE.maxPhotos}. The cover photo is shown wherever the temple appears in the app. Use only photos the temple has the right to share.
        </p>
      </div>

      {temple.photos.length === 0 && <p className="text-sm text-ink-2">No photos yet. The app shows a drawing of the temple until you add one.</p>}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {temple.photos.map((p) => (
          <li key={p.id} className="flex flex-col gap-2 rounded-xl border border-line p-2">
            {/* Addresses come from the storage service at run time, so the plain image element is used. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={p.caption?.en ?? "Temple photo"} className="aspect-[4/3] w-full rounded-lg object-cover" />
            <div className="flex min-h-5 items-center gap-2 text-xs text-ink-2">
              {p.is_cover && <StatusPill label="Cover" tone="success" />}
              <span className="truncate">{p.caption?.en}</span>
            </div>
            <div className="flex gap-2">
              {!p.is_cover && <button className={`${btn} border-line bg-surface`} onClick={() => onCover(p.id)}>Make cover</button>}
              <button
                className={`${btn} border-line bg-surface text-error`}
                onClick={() => { if (window.confirm("Remove this photo? It will disappear from the app.")) onRemovePhoto(p.id); }}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-end gap-3">
        <label className={`${label} min-w-64 flex-1`}>
          Caption for the next photo (optional)
          <input className={field} maxLength={TEMPLE.captionMaxLength} value={caption} onChange={(e) => setCaption(e.target.value)} />
        </label>
        <label className={`${btn} flex items-center border-accent bg-accent text-on-dark ${full ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
          Add a photo
          <input
            type="file" accept="image/*" className="sr-only" disabled={full} aria-label="Add a temple photo"
            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) { onAddPhoto(file, caption.trim()); setCaption(""); } }}
          />
        </label>
      </div>
    </section>
  );
}

/** Sample data: changes live in this browser tab only, and photos are shown from the chosen file without being uploaded. */
function SampleTempleProfile() {
  const [templeId, setTempleId] = useState<string>(DEFAULT_TEMPLE_ID);
  const [list, setList] = useState<Temple[]>(() => sampleTemples.map((t) => ({
    id: t.id, name: { en: t.name }, deity: { en: "Presiding deity (sample)" }, tagline: { en: `${t.city}, Odisha` }, photos: [],
  })));
  const [saved, setSaved] = useState(false);
  const [lives, setLives] = useState<Record<string, Live | null>>({});
  const change = (fn: (t: Temple) => Temple) => setList((all) => all.map((t) => (t.id === templeId ? fn(t) : t)));
  return (
    <TempleProfileView
      temples={list.map((t) => ({ id: t.id, name: t.name.en }))}
      cities={[]}
      temple={list.find((t) => t.id === templeId) ?? null}
      live={lives[templeId] ?? null}
      onLive={async (title, url) => { setLives((all) => ({ ...all, [templeId]: { title: { en: title }, state: "live", fallback_url: url } })); return true; }}
      onEndLive={() => setLives((all) => ({ ...all, [templeId]: null }))}
      saved={saved}
      onTemple={(id) => { setSaved(false); setTempleId(id); }}
      onSave={async (details) => { change((t) => ({ ...t, ...details, about: details.about ?? null })); setSaved(true); }}
      onAddPhoto={(file, caption) => change((t) => ({
        ...t, photos: [...t.photos, { id: `photo-${t.photos.length + 1}-${file.name}`, url: URL.createObjectURL(file), caption: caption ? { en: caption } : null, is_cover: t.photos.length === 0 }],
      }))}
      onCover={(id) => change((t) => ({ ...t, photos: t.photos.map((p) => ({ ...p, is_cover: p.id === id })) }))}
      onRemovePhoto={(id) => change((t) => {
        const rest = t.photos.filter((p) => p.id !== id);
        return { ...t, photos: rest.some((p) => p.is_cover) ? rest : rest.map((p, i) => ({ ...p, is_cover: i === 0 })) };
      })}
    />
  );
}

/** Server data: every change is a request, and the server checks the caller's access to the temple. */
function ServerTempleProfile({ memberships }: { memberships: Membership[] }) {
  const allowed = useMemo(() => new Set(memberships.filter((m) => m.role !== "pandit").map((m) => m.temple_id)), [memberships]);
  const [temples, setTemples] = useState<Option[]>([]);
  const [templeId, setTempleId] = useState<string>("");
  const [temple, setTemple] = useState<Temple | null>(null);
  const [cities, setCities] = useState<Option[]>([]);
  // Kept with the temple it belongs to, so one temple's link is never shown under another.
  const [live, setLive] = useState<{ templeId: string; live: Live | null }>({ templeId: "", live: null });
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const fail = (e: unknown) => setMessage(e instanceof ApiError ? e.message : "Something went wrong.");
  /** Every change answers with the temple as it now stands. */
  const show = (next: Temple) => { setTemple(next); setMessage(null); };

  useEffect(() => {
    apiGet<{ id: string; name: Text3 }[]>(ENDPOINTS.temples).then((list) => {
      const mine = list.filter((t) => allowed.has(t.id)).map((t) => ({ id: t.id, name: t.name.en }));
      setTemples(mine);
      setTempleId((current) => current || mine[0]?.id || "");
    }).catch(fail);
    apiGet<{ id: string; name: Text3 }[]>(ENDPOINTS.cities).then((list) => setCities(list.map((c) => ({ id: c.id, name: c.name.en })))).catch(() => {});
  }, [allowed]);

  const load = useCallback(() => {
    if (!templeId) return;
    apiGet<Temple>(ENDPOINTS.staffTemple(templeId)).then(show).catch(fail);
    apiGet<{ live: Live | null }>(ENDPOINTS.templeLive(templeId)).then((r) => setLive({ templeId, live: r.live })).catch(() => {});
  }, [templeId]);
  useEffect(load, [load]);

  const save = async (details: Details) => {
    setSaved(false);
    try {
      show(await apiPut<Temple>(ENDPOINTS.staffTemple(templeId), details));
      setSaved(true);
    } catch (e) {
      fail(e);
    }
  };
  const addPhoto = (file: File, caption: string) => {
    setMessage(null);
    toJpegBase64(file)
      .then((data) => apiPost<Temple>(ENDPOINTS.templePhotos(templeId), { content_type: "image/jpeg", data_base64: data, ...(caption ? { caption: { en: caption } } : {}) }))
      .then(show)
      .catch((e: unknown) => setMessage(e instanceof ApiError ? e.message : "That file could not be read as a photo."));
  };

  return (
    <TempleProfileView
      temples={temples}
      cities={cities}
      live={live.templeId === templeId ? live.live : null}
      onLive={async (title, url) => {
        try {
          const r = await apiPut<{ live: Live | null }>(ENDPOINTS.templeLive(templeId), { title: { en: title }, url });
          setLive({ templeId, live: r.live });
          setMessage(null);
          return true;
        } catch (e) {
          fail(e);
          return false;
        }
      }}
      onEndLive={() => { apiDelete<{ live: Live | null }>(ENDPOINTS.templeLive(templeId)).then((r) => setLive({ templeId, live: r.live })).catch(fail); }}
      // A temple still loading for another choice is not shown under the new one.
      temple={temple?.id === templeId ? temple : null}
      message={message}
      saved={saved}
      onTemple={(id) => { setSaved(false); setTempleId(id); }}
      onSave={save}
      onAddPhoto={addPhoto}
      onCover={(id) => { apiPut<Temple>(ENDPOINTS.templePhoto(id), { is_cover: true }).then(show).catch(fail); }}
      onRemovePhoto={(id) => { apiDelete<Temple>(ENDPOINTS.templePhoto(id)).then(show).catch((e: unknown) => { fail(e); load(); }); }}
    />
  );
}

/** `memberships` is null on sample data and the signed-in person's temples on server data. */
export function TempleProfile({ memberships }: { memberships: Membership[] | null }) {
  return memberships ? <ServerTempleProfile memberships={memberships} /> : <SampleTempleProfile />;
}
