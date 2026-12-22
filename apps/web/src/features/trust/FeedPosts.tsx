"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { DEFAULT_TEMPLE_ID, ENDPOINTS, FEED } from "@/config";
import { ApiError, apiDelete, apiGet, apiPost, apiPut } from "@/shared/api";
import { temples as sampleTemples } from "@/shared/catalog";
import { formatDateTime, formatDay, fromInputTime, toInputTime } from "@/shared/format";
import { toJpegBase64 } from "@/shared/image";
import type { Membership } from "@/shared/StaffGate";
import { StatusPill, type StatusTone } from "@/shared/StatusPill";
import { feedPosts as samplePosts, type FeedRow } from "./data";

type Kind = FeedRow["kind"];
type Text3 = FeedRow["title"];
interface Option { id: string; name: string }

/** The form's contents. `id` is null while writing a new post. */
interface Draft {
  id: string | null; kind: Kind;
  titleEn: string; titleOr: string; titleHi: string;
  bodyEn: string; bodyOr: string; bodyHi: string;
  verse: string; source: string; eventDate: string; darshanId: string; publishAt: string; expiresAt: string;
  /** Photos already on the post (when changing one), and photos chosen now. Choosing any replaces the ones already there. */
  existing: string[]; chosen: ChosenPhoto[]; removePhotos: boolean;
}
/** A photo picked in this browser, already shrunk, with a preview to show. */
interface ChosenPhoto { name: string; data_base64: string; preview: string }
/** What a save sends: the shape the server expects. */
interface PostInput {
  kind: Kind; title: Text3; body: Text3;
  verse?: string; source?: string; event_date?: string; darshan_id?: string; publish_at?: string; expires_at?: string;
  /** Left out to keep a post's photos as they are; a list (even an empty one) replaces them. */
  images?: { content_type: string; data_base64: string }[];
}

const EMPTY: Draft = {
  id: null, kind: FEED.kinds[0].value, titleEn: "", titleOr: "", titleHi: "", bodyEn: "", bodyOr: "", bodyHi: "",
  verse: "", source: "", eventDate: "", darshanId: "", publishAt: "", expiresAt: "",
  existing: [], chosen: [], removePhotos: false,
};
const KIND_LABEL = Object.fromEntries(FEED.kinds.map((k) => [k.value, k.label])) as Record<Kind, string>;

const text3 = (en: string, or: string, hi: string): Text3 =>
  ({ en: en.trim(), ...(or.trim() ? { or: or.trim() } : {}), ...(hi.trim() ? { hi: hi.trim() } : {}) });

/** Only the fields that belong to the post's kind are sent, so a leftover value from another kind is never saved. */
const toInput = (d: Draft): PostInput => ({
  kind: d.kind,
  title: text3(d.titleEn, d.titleOr, d.titleHi),
  body: text3(d.bodyEn, d.bodyOr, d.bodyHi),
  ...(d.kind === "shloka" && d.verse.trim() ? { verse: d.verse.trim() } : {}),
  ...(d.kind === "shloka" && d.source.trim() ? { source: d.source.trim() } : {}),
  ...(d.kind === "festival" && d.eventDate ? { event_date: d.eventDate } : {}),
  ...(d.kind === "darshan" && d.darshanId ? { darshan_id: d.darshanId } : {}),
  ...(d.publishAt ? { publish_at: fromInputTime(d.publishAt) } : {}),
  ...(d.expiresAt ? { expires_at: fromInputTime(d.expiresAt) } : {}),
  ...(d.chosen.length > 0 ? { images: d.chosen.map((photo) => ({ content_type: "image/jpeg", data_base64: photo.data_base64 })) } : d.removePhotos ? { images: [] } : {}),
});

const toDraft = (p: FeedRow): Draft => ({
  id: p.id, kind: p.kind,
  titleEn: p.title.en, titleOr: p.title.or ?? "", titleHi: p.title.hi ?? "",
  bodyEn: p.body.en, bodyOr: p.body.or ?? "", bodyHi: p.body.hi ?? "",
  verse: p.verse ?? "", source: p.source ?? "", eventDate: p.event_date ?? "", darshanId: p.darshan_id ?? "",
  publishAt: toInputTime(p.publish_at), expiresAt: p.expires_at ? toInputTime(p.expires_at) : "",
  existing: p.images ?? [], chosen: [], removePhotos: false,
});

/** A post due within this long counts as live: the server's clock and the browser's are never exactly equal. */
const CLOCK_SLACK_MS = 60_000;

/** Where a post is in its life, worked out from its times. */
function status(p: FeedRow, now: number): { label: string; tone: StatusTone } {
  if (Date.parse(p.publish_at) > now + CLOCK_SLACK_MS) return { label: "Scheduled", tone: "warning" };
  if (p.expires_at && Date.parse(p.expires_at) <= now) return { label: "Ended", tone: "neutral" };
  return { label: "Live", tone: "success" };
}

const th = "px-3 py-2 text-left text-xs font-medium text-ink-3";
const td = "px-3 py-3 align-top text-sm";
const btn = "min-h-9 whitespace-nowrap rounded-lg border px-3 text-sm font-semibold";
const field = "min-h-9 rounded-lg border border-line bg-surface px-2 text-sm";
const area = `${field} min-h-20 py-2`;
const label = "flex flex-col gap-1 text-xs font-medium text-ink-2";

interface ViewProps {
  scopes: Option[];
  scopeId: string;
  posts: FeedRow[];
  darshans: Option[];
  message?: string | null;
  onScope: (id: string) => void;
  /** Resolves to true when the post was saved, so the form can be cleared. */
  onSave: (id: string | null, input: PostInput) => Promise<boolean>;
  onRemove: (id: string) => void;
}

/** The list of posts and the form that writes or changes one. It only displays what it is given. */
function FeedPostsView({ scopes, scopeId, posts, darshans, message, onScope, onSave, onRemove }: ViewProps) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  // The present moment, for labelling posts as scheduled, live or ended. Kept current while the page is open.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_SLACK_MS);
    return () => clearInterval(timer);
  }, []);
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const editing = draft.id !== null;
  const room = FEED.maxImages - draft.chosen.length;

  /** Shrinks the chosen files in the browser and adds them, up to the most a post may carry. */
  const addPhotos = async (files: File[]) => {
    const photos: ChosenPhoto[] = [];
    for (const file of files.slice(0, room)) {
      const data_base64 = await toJpegBase64(file);
      photos.push({ name: file.name, data_base64, preview: `data:image/jpeg;base64,${data_base64}` });
    }
    setDraft((d) => ({ ...d, removePhotos: false, chosen: [...d.chosen, ...photos].slice(0, FEED.maxImages) }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const saved = await onSave(draft.id, toInput(draft));
    setBusy(false);
    setNow(Date.now());
    if (saved) setDraft(EMPTY);
  };

  const remove = (p: FeedRow) => {
    if (!window.confirm(`Remove "${p.title.en}"? It will disappear from the app.`)) return;
    if (draft.id === p.id) setDraft(EMPTY);
    onRemove(p.id);
  };

  return (
    <div className="flex flex-col gap-4">
      <label className={`${label} self-start`}>
        Posting for
        <select className={field} value={scopeId} onChange={(e) => { setDraft(EMPTY); onScope(e.target.value); }}>
          {scopes.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>

      {message && <p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{message}</p>}

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[820px] border-collapse">
          <thead className="border-b border-line bg-subtle">
            <tr>
              <th className={th}>Kind</th>
              <th className={th}>Post</th>
              <th className={th}>Shown from</th>
              <th className={th}>Until</th>
              <th className={th}>Status</th>
              <th className={th}>Action</th>
            </tr>
          </thead>
          <tbody>
            {posts.length === 0 && <tr><td className={`${td} text-ink-2`} colSpan={6}>No posts yet. Write the first one below.</td></tr>}
            {posts.map((p) => {
              const s = status(p, now);
              return (
                <tr key={p.id} className={`border-b border-line last:border-0 ${draft.id === p.id ? "bg-accent-soft" : ""}`}>
                  <td className={`${td} whitespace-nowrap`}>{KIND_LABEL[p.kind]}</td>
                  <td className={td}>
                    <div className="flex gap-3">
                      {p.images?.[0] && (
                        // eslint-disable-next-line @next/next/no-img-element -- the photo is served by the storage service, not by this site
                        <img src={p.images[0]} alt="" className="h-12 w-12 flex-none rounded-lg object-cover" />
                      )}
                      <div>
                        <div className="font-semibold">{p.title.en}</div>
                        <div className="line-clamp-2 text-xs text-ink-3">{p.body.en}</div>
                        {p.event_date && <div className="text-xs text-accent">{formatDay(p.event_date)}</div>}
                        {(p.images?.length ?? 0) > 0 && <div className="text-xs text-ink-3">{p.images!.length} {p.images!.length === 1 ? "photo" : "photos"}</div>}
                      </div>
                    </div>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(p.publish_at)}</td>
                  <td className={`${td} whitespace-nowrap`}>{p.expires_at ? formatDateTime(p.expires_at) : "—"}</td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-1">
                      <StatusPill label={s.label} tone={s.tone} />
                      {p.is_mock && <StatusPill label="Sample" tone="warning" />}
                    </div>
                  </td>
                  <td className={td}>
                    <div className="flex gap-2">
                      <button className={`${btn} border-line bg-surface`} onClick={() => setDraft(toDraft(p))}>Change</button>
                      <button className={`${btn} border-line bg-surface text-error`} onClick={() => remove(p)}>Remove</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4">
        <h2 className="text-base font-bold">{editing ? "Change post" : "Write a post"}</h2>
        <div className="flex flex-wrap gap-3">
          <label className={label}>
            Kind
            <select className={field} value={draft.kind} onChange={(e) => set({ kind: e.target.value as Kind })}>
              {FEED.kinds.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
            </select>
          </label>
          {draft.kind === "festival" && (
            <label className={label}>
              Festival day
              <input className={field} type="date" value={draft.eventDate} onChange={(e) => set({ eventDate: e.target.value })} />
            </label>
          )}
          {draft.kind === "darshan" && (
            <label className={label}>
              Darshan to point at (optional)
              <select className={field} value={draft.darshanId} onChange={(e) => set({ darshanId: e.target.value })}>
                <option value="">None</option>
                {darshans.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
          )}
          <label className={label}>
            Show from (blank = now)
            <input className={field} type="datetime-local" value={draft.publishAt} onChange={(e) => set({ publishAt: e.target.value })} />
          </label>
          <label className={label}>
            Show until (optional)
            <input className={field} type="datetime-local" value={draft.expiresAt} onChange={(e) => set({ expiresAt: e.target.value })} />
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <label className={label}>
            Title in English
            <input className={field} required maxLength={FEED.titleMaxLength} value={draft.titleEn} onChange={(e) => set({ titleEn: e.target.value })} />
          </label>
          <label className={label}>
            Title in Odia (optional)
            <input className={field} lang="or" maxLength={FEED.titleMaxLength} value={draft.titleOr} onChange={(e) => set({ titleOr: e.target.value })} />
          </label>
          <label className={label}>
            Title in Hindi (optional)
            <input className={field} lang="hi" maxLength={FEED.titleMaxLength} value={draft.titleHi} onChange={(e) => set({ titleHi: e.target.value })} />
          </label>
        </div>

        {draft.kind === "shloka" && (
          <div className="grid gap-3 md:grid-cols-3">
            <label className={`${label} md:col-span-2`}>
              Verse, in its own script
              <textarea className={area} maxLength={FEED.verseMaxLength} value={draft.verse} onChange={(e) => set({ verse: e.target.value })} />
            </label>
            <label className={label}>
              Source (e.g. Bhagavad Gita 2.47)
              <input className={field} maxLength={FEED.sourceMaxLength} value={draft.source} onChange={(e) => set({ source: e.target.value })} />
            </label>
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-3">
          <label className={label}>
            {draft.kind === "shloka" ? "Meaning in English" : "Text in English"}
            <textarea className={area} required maxLength={FEED.bodyMaxLength} value={draft.bodyEn} onChange={(e) => set({ bodyEn: e.target.value })} />
          </label>
          <label className={label}>
            {draft.kind === "shloka" ? "Meaning in Odia (optional)" : "Text in Odia (optional)"}
            <textarea className={area} lang="or" maxLength={FEED.bodyMaxLength} value={draft.bodyOr} onChange={(e) => set({ bodyOr: e.target.value })} />
          </label>
          <label className={label}>
            {draft.kind === "shloka" ? "Meaning in Hindi (optional)" : "Text in Hindi (optional)"}
            <textarea className={area} lang="hi" maxLength={FEED.bodyMaxLength} value={draft.bodyHi} onChange={(e) => set({ bodyHi: e.target.value })} />
          </label>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-xs font-medium text-ink-2">Photos (optional, up to {FEED.maxImages})</legend>
          <p className="text-xs text-ink-3">
            Devotees swipe through them in the order shown; the first is the cover. Use only photos the temple has the right to share.
            {editing && draft.existing.length > 0 && draft.chosen.length === 0 && !draft.removePhotos ? " Choosing new photos replaces the ones below." : ""}
          </p>
          <div className="flex flex-wrap gap-2">
            {draft.chosen.map((photo, i) => (
              <div key={`${photo.name}-${i}`} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- a preview of a file chosen in this browser */}
                <img src={photo.preview} alt={`Chosen photo ${i + 1}`} className="h-24 w-24 rounded-lg object-cover" />
                <button
                  type="button" aria-label={`Remove chosen photo ${i + 1}`}
                  className="absolute right-1 top-1 h-6 w-6 rounded-full bg-ink text-xs font-bold text-on-dark"
                  onClick={() => setDraft((d) => ({ ...d, chosen: d.chosen.filter((_, at) => at !== i) }))}
                >
                  ×
                </button>
                {i === 0 && <span className="absolute bottom-1 left-1 rounded-full bg-ink px-2 text-[10px] font-semibold text-on-dark">Cover</span>}
              </div>
            ))}
            {draft.chosen.length === 0 && !draft.removePhotos && draft.existing.map((url, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- the photo is served by the storage service, not by this site
              <img key={url} src={url} alt={`Photo ${i + 1} on this post`} className="h-24 w-24 rounded-lg object-cover" />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className={`${btn} inline-flex cursor-pointer items-center border-line bg-surface ${room <= 0 ? "opacity-50" : ""}`}>
              Add photos
              <input
                type="file" accept="image/*" multiple className="sr-only" disabled={room <= 0} aria-label="Add photos to the post"
                onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; if (files.length) void addPhotos(files); }}
              />
            </label>
            {editing && draft.existing.length > 0 && draft.chosen.length === 0 && (
              <button type="button" className={`${btn} border-line bg-surface ${draft.removePhotos ? "" : "text-error"}`} onClick={() => set({ removePhotos: !draft.removePhotos })}>
                {draft.removePhotos ? "Keep the photos" : "Remove the photos"}
              </button>
            )}
            <span className="text-xs text-ink-3">{draft.chosen.length} of {FEED.maxImages} chosen</span>
          </div>
        </fieldset>

        <div className="flex items-center gap-2">
          <button type="submit" disabled={busy} className={`${btn} border-accent bg-accent text-on-dark disabled:opacity-50`}>
            {editing ? "Save changes" : "Publish post"}
          </button>
          {editing && <button type="button" className={`${btn} border-line bg-surface`} onClick={() => setDraft(EMPTY)}>Cancel</button>}
          <span className="text-xs text-ink-3">Devotees who use the app in Odia or Hindi see the English text where a translation is left blank.</span>
        </div>
      </form>
    </div>
  );
}

const newest = (a: FeedRow, b: FeedRow) => b.publish_at.localeCompare(a.publish_at);

/** Sample data: changes live in this browser tab only. */
function SampleFeedPosts() {
  const [rows, setRows] = useState<FeedRow[]>(samplePosts);
  const [scopeId, setScopeId] = useState<string>(DEFAULT_TEMPLE_ID);
  const templeId = scopeId === FEED.platform.id ? null : scopeId;
  const save = async (id: string | null, input: PostInput) => {
    setRows((list) => {
      const old = list.find((r) => r.id === id);
      const { images, ...rest } = input;
      // On sample data a chosen photo is shown straight from the browser; nothing is uploaded.
      const photos = images ? images.map((photo) => `data:${photo.content_type};base64,${photo.data_base64}`) : old?.images ?? [];
      const saved: FeedRow = { ...rest, id: id ?? `post-${list.length + 1}-${input.title.en}`, temple_id: templeId, publish_at: input.publish_at ?? old?.publish_at ?? list[0]?.publish_at ?? "", is_mock: false, images: photos };
      return id ? list.map((r) => (r.id === id ? saved : r)) : [saved, ...list];
    });
    return true;
  };
  return (
    <FeedPostsView
      scopes={[...sampleTemples.map((t) => ({ id: t.id, name: t.name })), FEED.platform]}
      scopeId={scopeId}
      posts={rows.filter((r) => r.temple_id === templeId).sort(newest)}
      darshans={[]}
      onScope={setScopeId}
      onSave={save}
      onRemove={(id) => setRows((list) => list.filter((r) => r.id !== id))}
    />
  );
}

/** Server data: every change is a request, and the server checks who may post for the temple or the platform. */
function ServerFeedPosts({ memberships }: { memberships: Membership[] }) {
  const allowed = useMemo(() => new Set(memberships.filter((m) => m.role !== "pandit").map((m) => m.temple_id)), [memberships]);
  const admin = useMemo(() => memberships.some((m) => m.role === "admin"), [memberships]);
  const [scopes, setScopes] = useState<Option[]>([]);
  const [scopeId, setScopeId] = useState<string>("");
  const [posts, setPosts] = useState<FeedRow[]>([]);
  // Kept with the temple they belong to, so another temple's darshans are never offered while its own load.
  const [darshans, setDarshans] = useState<{ scopeId: string; list: Option[] }>({ scopeId: "", list: [] });
  const [message, setMessage] = useState<string | null>(null);

  const fail = (e: unknown) => setMessage(e instanceof ApiError ? e.message : "Something went wrong.");

  useEffect(() => {
    apiGet<{ id: string; name: { en: string } }[]>(ENDPOINTS.temples).then((list) => {
      const mine = list.filter((t) => allowed.has(t.id)).map((t) => ({ id: t.id, name: t.name.en }));
      const all = admin ? [...mine, FEED.platform] : mine;
      setScopes(all);
      setScopeId((current) => current || all[0]?.id || "");
    }).catch(fail);
  }, [allowed, admin]);

  const load = useCallback(() => {
    if (!scopeId) return;
    apiGet<FeedRow[]>(ENDPOINTS.staffFeed(scopeId)).then((list) => { setPosts(list); setMessage(null); }).catch(fail);
    if (scopeId !== FEED.platform.id) {
      apiGet<{ id: string; title: { en: string } }[]>(ENDPOINTS.darshans(scopeId))
        .then((list) => setDarshans({ scopeId, list: list.map((d) => ({ id: d.id, name: d.title.en })) }))
        .catch(() => setDarshans({ scopeId, list: [] }));
    }
  }, [scopeId]);
  useEffect(load, [load]);

  const save = async (id: string | null, input: PostInput) => {
    setMessage(null);
    try {
      const saved = id
        ? await apiPut<FeedRow>(ENDPOINTS.staffPost(id), input)
        : await apiPost<FeedRow>(ENDPOINTS.staffFeedCreate, { temple_id: scopeId, ...input });
      setPosts((list) => [...list.filter((p) => p.id !== saved.id), saved].sort(newest));
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  };

  const remove = (id: string) => {
    setMessage(null);
    apiDelete(ENDPOINTS.staffPost(id))
      .then(() => setPosts((list) => list.filter((p) => p.id !== id)))
      .catch((e: unknown) => { fail(e); load(); });
  };

  return (
    <FeedPostsView scopes={scopes} scopeId={scopeId} posts={posts} darshans={darshans.scopeId === scopeId ? darshans.list : []} message={message} onScope={setScopeId} onSave={save} onRemove={remove} />
  );
}

/** `memberships` is null on sample data and the signed-in person's temples on server data. */
export function FeedPosts({ memberships }: { memberships: Membership[] | null }) {
  return memberships ? <ServerFeedPosts memberships={memberships} /> : <SampleFeedPosts />;
}
