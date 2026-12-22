import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { SOCIAL, STORAGE } from "../../config/constants.js";
import { requireUser } from "../../core/auth.js";
import { badRequest } from "../../core/errors.js";
import {
  createPost, deleteMyProfile, deletePost, findPeople, following, myProfile, person, reportPost, saveMyProfile, setFollowingPerson, setLiked, setMyAvatar,
} from "./service.js";

const text = (max: number) => z.string().trim().min(1).max(max);
const Image = z.object({ content_type: z.string().min(1), data_base64: z.string().min(1) });
const ProfileBody = z.object({ display_name: text(SOCIAL.displayNameMaxLength), bio: text(SOCIAL.bioMaxLength).optional(), city_id: z.string().min(1).optional() });
const PostBody = z.object({ body: text(SOCIAL.postMaxLength), image: Image.optional() });
type Id = { Params: { id: string } };

/** The devotee social layer. Every route requires sign-in. */
export async function socialRoutes(app: FastifyInstance) {
  app.addHook("preHandler", requireUser);

  // ---- My public profile ----
  app.get("/me/social", (request) => myProfile(request.userId!));
  app.put("/me/social", async (request) => {
    const body = ProfileBody.safeParse(request.body);
    if (!body.success) throw badRequest("A public profile needs a display name.");
    return saveMyProfile(request.userId!, body.data);
  });
  app.delete("/me/social", (request) => deleteMyProfile(request.userId!));
  app.put("/me/social/avatar", { bodyLimit: STORAGE.proofBodyLimit }, async (request) => {
    const body = Image.safeParse(request.body);
    if (!body.success) throw badRequest("A photo is required.");
    return setMyAvatar(request.userId!, body.data);
  });
  app.delete("/me/social/avatar", (request) => setMyAvatar(request.userId!, null));

  // ---- Other devotees ----
  app.get<{ Querystring: { q?: string } }>("/people", (request) => findPeople(request.userId!, request.query.q));
  app.get<Id>("/people/:id", (request) => person(request.userId!, request.params.id));
  app.get("/me/following", async (request) => ({ user_ids: await following(request.userId!) }));
  app.put<Id>("/people/:id/follow", (request) => setFollowingPerson(request.userId!, request.params.id, true));
  app.delete<Id>("/people/:id/follow", (request) => setFollowingPerson(request.userId!, request.params.id, false));

  // ---- Posts ----
  app.post("/posts", { bodyLimit: STORAGE.proofBodyLimit }, async (request, reply) => {
    const body = PostBody.safeParse(request.body);
    if (!body.success) throw badRequest("A post needs some text.");
    return reply.code(201).send(await createPost(request.userId!, body.data));
  });
  app.delete<Id>("/posts/:id", (request) => deletePost(request.userId!, request.params.id));
  app.put<Id>("/posts/:id/like", (request) => setLiked(request.userId!, request.params.id, true));
  app.delete<Id>("/posts/:id/like", (request) => setLiked(request.userId!, request.params.id, false));
  app.post<Id>("/posts/:id/report", async (request) => {
    const body = z.object({ reason: text(SOCIAL.reasonMaxLength).optional() }).safeParse(request.body ?? {});
    if (!body.success) throw badRequest("The reason is too long.");
    return reportPost(request.userId!, request.params.id, body.data.reason);
  });
}
