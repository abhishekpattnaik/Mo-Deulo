import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { assertAdmin, assertTempleRole, requireStaff } from "../../core/auth.js";
import { createPost, deletePost, postTemple, staffList, updatePost } from "../feed/service.js";
import { ALERTS, FEED, LIVE_DARSHAN, SOCIAL, STORAGE, TEMPLE } from "../../config/constants.js";
import { badRequest } from "../../core/errors.js";
import { decideRequest, requestsFor, requestTempleOf, templePandits } from "../pandits/service.js";
import { decideReports, reportQueue } from "../social/service.js";
import { addPhoto, endLive, getLive, getTemple, photoTemple, removePhoto, setLive, updatePhoto, updateTemple } from "../temples/service.js";
import { createRitual, deleteRitual, listRituals, ritualTemple, updateRitual } from "../notifications/rituals.js";
import { attachProof, bookingTemple, decideStream, markRefunded, reconciliation, streams, transition, worklist, type StaffAction } from "./service.js";

const WorklistQuery = z.object({ temple_id: z.string().min(1), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
const ActionBody = z.object({ action: z.enum(["accept", "assign", "unassign", "complete", "miss"]), pandit_id: z.string().optional() });
const DecisionBody = z.object({ status: z.enum(["approved", "rejected"]) });
const TRUST_ROLES = ["admin", "trust"] as const;

const RitualName = z.string().trim().min(1).max(ALERTS.ritualTitleMaxLength);
const RitualBody = z.object({
  ritual_type: z.enum(["aarti", "live_chant"]),
  title: z.object({ en: RitualName, or: RitualName.optional(), hi: RitualName.optional() }),
  starts_at: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  days_of_week: z.array(z.number().int().min(0).max(6)).min(1).max(7),
});
const text = (max: number) => z.string().trim().min(1).max(max);
const localized = (max: number) => z.object({ en: text(max), or: text(max).optional(), hi: text(max).optional() });
const PostBody = z.object({
  kind: z.enum(["announcement", "festival", "shloka", "darshan"]),
  title: localized(FEED.titleMaxLength),
  body: localized(FEED.bodyMaxLength),
  verse: text(FEED.verseMaxLength).optional(),
  source: text(FEED.sourceMaxLength).optional(),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  darshan_id: z.string().min(1).optional(),
  publish_at: z.string().datetime({ offset: true }).optional(),
  expires_at: z.string().datetime({ offset: true }).optional(),
  images: z.array(z.object({ content_type: z.string().min(1), data_base64: z.string().min(1) })).max(SOCIAL.maxImages).optional(),
});
const POST_HELP = "A post needs a kind, and a title and text in English.";
/** In the feed endpoints this stands for "from the platform", which only an admin may post. */
const PLATFORM = "platform";

const TempleBody = z.object({
  name: localized(TEMPLE.nameMaxLength),
  deity: localized(TEMPLE.nameMaxLength),
  tagline: localized(TEMPLE.nameMaxLength),
  about: localized(TEMPLE.aboutMaxLength).optional(),
  city_id: z.string().min(1).optional(),
});
const LiveBody = z.object({ title: localized(LIVE_DARSHAN.titleMaxLength), url: z.string().trim().min(1).max(500) });
const PhotoBody = z.object({ content_type: z.string().min(1), data_base64: z.string().min(1), caption: localized(TEMPLE.captionMaxLength).optional() });
const PhotoChange = z.object({ is_cover: z.literal(true).optional(), caption: localized(TEMPLE.captionMaxLength).nullable().optional() });

const RITUAL_HELP = "A ritual needs a kind, an English name, a time (HH:MM) and at least one day.";

/** Portal endpoints. Every route requires a staff sign-in; each checks the caller's role for the temple concerned. */
export async function staffRoutes(app: FastifyInstance) {
  app.addHook("preHandler", requireStaff);

  /** Who is signed in, and which temples they may work on. */
  app.get("/staff/me", async (request) => ({ user_id: request.userId, memberships: request.memberships }));

  // ---- Temple trust (Tier 2) ----
  app.get("/staff/worklist", async (request) => {
    const q = WorklistQuery.safeParse(request.query);
    if (!q.success) throw badRequest("temple_id and date (YYYY-MM-DD) are required.");
    assertTempleRole(request, q.data.temple_id, [...TRUST_ROLES]);
    return worklist(q.data.temple_id, q.data.date);
  });

  app.post<{ Params: { id: string } }>("/staff/bookings/:id/fulfilment", async (request) => {
    const body = ActionBody.safeParse(request.body);
    if (!body.success) throw badRequest("A valid action is required.");
    assertTempleRole(request, await bookingTemple(request.params.id), [...TRUST_ROLES]);
    return transition(request.params.id, body.data.action as StaffAction, request.userId!, body.data.pandit_id);
  });

  /** Attaches a photo to a completed ritual. The body carries the image as base64, so this route accepts a larger request. */
  app.post<{ Params: { id: string } }>("/staff/bookings/:id/proof", { bodyLimit: STORAGE.proofBodyLimit }, async (request) => {
    const body = z.object({ content_type: z.string().min(1), data_base64: z.string().min(1) }).safeParse(request.body);
    if (!body.success) throw badRequest("A photo is required.");
    assertTempleRole(request, await bookingTemple(request.params.id), [...TRUST_ROLES]);
    return attachProof(request.params.id, body.data.content_type, body.data.data_base64);
  });

  /** The temple's ritual times, which the devotees' alerts are planned from. */
  app.get<{ Querystring: { temple_id?: string } }>("/staff/rituals", async (request) => {
    const templeId = request.query.temple_id;
    if (!templeId) throw badRequest("temple_id is required.");
    assertTempleRole(request, templeId, [...TRUST_ROLES]);
    return listRituals(templeId);
  });

  app.post("/staff/rituals", async (request, reply) => {
    const body = RitualBody.extend({ temple_id: z.string().min(1) }).safeParse(request.body);
    if (!body.success) throw badRequest(RITUAL_HELP);
    const { temple_id, ...ritual } = body.data;
    assertTempleRole(request, temple_id, [...TRUST_ROLES]);
    return reply.code(201).send(await createRitual(temple_id, ritual));
  });

  app.put<{ Params: { id: string } }>("/staff/rituals/:id", async (request) => {
    const body = RitualBody.safeParse(request.body);
    if (!body.success) throw badRequest(RITUAL_HELP);
    assertTempleRole(request, await ritualTemple(request.params.id), [...TRUST_ROLES]);
    return updateRitual(request.params.id, body.data);
  });

  app.delete<{ Params: { id: string } }>("/staff/rituals/:id", async (request) => {
    assertTempleRole(request, await ritualTemple(request.params.id), [...TRUST_ROLES]);
    return deleteRitual(request.params.id);
  });

  // ---- The temple's own page: details and photos ----
  app.get<{ Params: { id: string } }>("/staff/temples/:id", async (request) => {
    assertTempleRole(request, request.params.id, [...TRUST_ROLES]);
    return getTemple(request.params.id);
  });

  app.put<{ Params: { id: string } }>("/staff/temples/:id", async (request) => {
    assertTempleRole(request, request.params.id, [...TRUST_ROLES]);
    const body = TempleBody.safeParse(request.body);
    if (!body.success) throw badRequest("A temple needs a name, a deity and a short line, each at least in English.");
    return updateTemple(request.params.id, body.data);
  });

  app.post<{ Params: { id: string } }>("/staff/temples/:id/photos", { bodyLimit: STORAGE.proofBodyLimit }, async (request, reply) => {
    assertTempleRole(request, request.params.id, [...TRUST_ROLES]);
    const body = PhotoBody.safeParse(request.body);
    if (!body.success) throw badRequest("A photo is required.");
    return reply.code(201).send(await addPhoto(request.params.id, { contentType: body.data.content_type, dataBase64: body.data.data_base64, caption: body.data.caption }, request.userId!));
  });

  app.put<{ Params: { id: string } }>("/staff/temple-photos/:id", async (request) => {
    assertTempleRole(request, await photoTemple(request.params.id), [...TRUST_ROLES]);
    const body = PhotoChange.safeParse(request.body);
    if (!body.success) throw badRequest("Send is_cover: true, a caption, or both.");
    return updatePhoto(request.params.id, body.data);
  });

  app.delete<{ Params: { id: string } }>("/staff/temple-photos/:id", async (request) => {
    assertTempleRole(request, await photoTemple(request.params.id), [...TRUST_ROLES]);
    return removePhoto(request.params.id);
  });

  // ---- Live darshan: the link a trust posts for its followers ----
  app.get<{ Params: { id: string } }>("/staff/temples/:id/live", async (request) => {
    assertTempleRole(request, request.params.id, [...TRUST_ROLES]);
    return { live: await getLive(request.params.id) };
  });

  app.put<{ Params: { id: string } }>("/staff/temples/:id/live", async (request) => {
    assertTempleRole(request, request.params.id, [...TRUST_ROLES]);
    const body = LiveBody.safeParse(request.body);
    if (!body.success) throw badRequest("A title in English and a YouTube link are required.");
    return { live: await setLive(request.params.id, body.data) };
  });

  app.delete<{ Params: { id: string } }>("/staff/temples/:id/live", async (request) => {
    assertTempleRole(request, request.params.id, [...TRUST_ROLES]);
    return { live: await endLive(request.params.id) };
  });

  // ---- Pandits: who serves the temple, and the requests to join it ----
  /** The temple's approved pandits, for assigning bookings. */
  app.get<{ Querystring: { temple_id?: string } }>("/staff/pandits", async (request) => {
    const templeId = request.query.temple_id;
    if (!templeId) throw badRequest("temple_id is required.");
    assertTempleRole(request, templeId, [...TRUST_ROLES]);
    return templePandits(templeId);
  });

  app.get<{ Querystring: { temple_id?: string } }>("/staff/pandit-requests", async (request) => {
    const templeId = request.query.temple_id;
    if (!templeId) throw badRequest("temple_id is required.");
    assertTempleRole(request, templeId, [...TRUST_ROLES]);
    return requestsFor(templeId);
  });

  app.post<{ Params: { id: string } }>("/staff/pandit-requests/:id/decision", async (request) => {
    const body = DecisionBody.safeParse(request.body);
    if (!body.success) throw badRequest("status must be approved or rejected.");
    assertTempleRole(request, await requestTempleOf(request.params.id), [...TRUST_ROLES]);
    return decideRequest(request.params.id, body.data.status, request.userId!);
  });

  // ---- The feed: a trust posts for its temple, an admin may also post for the platform ----
  /** Throws unless the caller may post for this temple (or, for null, for the platform). */
  const assertMayPost = (request: Parameters<typeof assertAdmin>[0], templeId: string | null) =>
    templeId === null ? assertAdmin(request) : assertTempleRole(request, templeId, [...TRUST_ROLES]);
  const scope = (templeId?: string) => (templeId === PLATFORM ? null : templeId);

  app.get<{ Querystring: { temple_id?: string } }>("/staff/feed", async (request) => {
    const templeId = scope(request.query.temple_id);
    if (templeId === undefined) throw badRequest("temple_id is required.");
    assertMayPost(request, templeId);
    return staffList(templeId);
  });

  app.post("/staff/feed", { bodyLimit: SOCIAL.postBodyLimit }, async (request, reply) => {
    const body = PostBody.extend({ temple_id: z.string().min(1) }).safeParse(request.body);
    if (!body.success) throw badRequest(POST_HELP);
    const { temple_id, ...post } = body.data;
    const templeId = scope(temple_id) ?? null;
    assertMayPost(request, templeId);
    return reply.code(201).send(await createPost(templeId, post, request.userId!));
  });

  app.put<{ Params: { id: string } }>("/staff/feed/:id", { bodyLimit: SOCIAL.postBodyLimit }, async (request) => {
    const body = PostBody.safeParse(request.body);
    if (!body.success) throw badRequest(POST_HELP);
    assertMayPost(request, await postTemple(request.params.id));
    return updatePost(request.params.id, body.data);
  });

  app.delete<{ Params: { id: string } }>("/staff/feed/:id", async (request) => {
    assertMayPost(request, await postTemple(request.params.id));
    return deletePost(request.params.id);
  });

  // ---- Platform admin (Tier 1) ----
  app.get("/staff/streams", async (request) => { assertAdmin(request); return streams(); });

  app.post<{ Params: { id: string } }>("/staff/streams/:id/decision", async (request) => {
    assertAdmin(request);
    const body = DecisionBody.safeParse(request.body);
    if (!body.success) throw badRequest("status must be approved or rejected.");
    return decideStream(request.params.id, body.data.status, request.userId!);
  });

  /** Devotee posts that have been reported, for an admin to remove or leave up. */
  app.get("/staff/reports", async (request) => { assertAdmin(request); return reportQueue(); });

  app.post<{ Params: { id: string } }>("/staff/reports/:id/decision", async (request) => {
    assertAdmin(request);
    const body = z.object({ action: z.enum(["remove", "dismiss"]) }).safeParse(request.body);
    if (!body.success) throw badRequest("action must be remove or dismiss.");
    return decideReports(request.params.id, body.data.action, request.userId!);
  });

  app.get("/staff/reconciliation", async (request) => { assertAdmin(request); return reconciliation(); });

  app.post<{ Params: { id: string } }>("/staff/bookings/:id/refunded", async (request) => {
    assertAdmin(request);
    return markRefunded(request.params.id, request.userId!);
  });
}
