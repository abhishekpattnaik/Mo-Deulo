import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { SOCIAL, STORAGE } from "../../config/constants.js";
import { requireUser } from "../../core/auth.js";
import { badRequest } from "../../core/errors.js";
import { explore, postsWithTag, search } from "./explore.js";
import { activity, markAllRead } from "./notifications.js";
import { addComment, comments, createPost, deleteComment, deletePost, likers, post, postsOfTemple, savedPosts, setBookmarked, setLiked } from "./posts.js";
import {
  connections, deleteMyProfile, feedBar, findPeople, following, myProfile, person, reportPost, saveMyProfile, setFollowingPerson, setMyAvatar,
} from "./service.js";

const text = (max: number) => z.string().trim().min(1).max(max);
const Image = z.object({ content_type: z.string().min(1), data_base64: z.string().min(1) });
const ProfileBody = z.object({
  display_name: text(SOCIAL.displayNameMaxLength),
  username: z.string().trim().toLowerCase().regex(SOCIAL.usernamePattern),
  bio: text(SOCIAL.bioMaxLength).optional(),
  city_id: z.string().min(1).optional(),
});
const PostBody = z.object({
  body: text(SOCIAL.postMaxLength),
  images: z.array(Image).max(SOCIAL.maxImages).optional(),
  /** The single-image form of earlier builds. */
  image: Image.optional(),
  category: z.enum(SOCIAL.categories).optional(),
  temple_id: z.string().min(1).optional(),
});
type Id = { Params: { id: string } };

/** The devotee social layer. Every route requires sign-in. */
export async function socialRoutes(app: FastifyInstance) {
  app.addHook("preHandler", requireUser);

  // ---- My public profile ----
  app.get("/me/social", (request) => myProfile(request.userId!));
  app.put("/me/social", async (request) => {
    const body = ProfileBody.safeParse(request.body);
    if (!body.success) throw badRequest("A public profile needs a name and a username of 3 to 24 letters, digits, dots or underscores.");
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
  app.get<Id>("/people/:id/followers", (request) => connections(request.userId!, request.params.id, "followers"));
  app.get<Id>("/people/:id/following", (request) => connections(request.userId!, request.params.id, "following"));
  app.get("/me/following", async (request) => ({ user_ids: await following(request.userId!) }));
  app.put<Id>("/people/:id/follow", (request) => setFollowingPerson(request.userId!, request.params.id, true));
  app.delete<Id>("/people/:id/follow", (request) => setFollowingPerson(request.userId!, request.params.id, false));

  // ---- Posts ----
  app.post("/posts", { bodyLimit: SOCIAL.postBodyLimit }, async (request, reply) => {
    const body = PostBody.safeParse(request.body);
    if (!body.success) throw badRequest(`A post needs some text, and may carry up to ${SOCIAL.maxImages} photos.`);
    const { image, images, ...rest } = body.data;
    return reply.code(201).send(await createPost(request.userId!, { ...rest, images: images ?? (image ? [image] : []) }));
  });
  app.get<Id>("/posts/:id", (request) => post(request.userId!, request.params.id));
  app.delete<Id>("/posts/:id", (request) => deletePost(request.userId!, request.params.id));
  app.put<Id>("/posts/:id/like", (request) => setLiked(request.userId!, request.params.id, true));
  app.delete<Id>("/posts/:id/like", (request) => setLiked(request.userId!, request.params.id, false));
  app.get<Id>("/posts/:id/likes", (request) => likers(request.userId!, request.params.id));
  app.put<Id>("/posts/:id/bookmark", (request) => setBookmarked(request.userId!, request.params.id, true));
  app.delete<Id>("/posts/:id/bookmark", (request) => setBookmarked(request.userId!, request.params.id, false));
  app.get<Id>("/posts/:id/comments", (request) => comments(request.userId!, request.params.id));
  app.post<Id>("/posts/:id/comments", async (request, reply) => {
    const body = z.object({ body: text(SOCIAL.commentMaxLength) }).safeParse(request.body);
    if (!body.success) throw badRequest("A comment needs some text.");
    return reply.code(201).send(await addComment(request.userId!, request.params.id, body.data.body));
  });
  app.delete<Id>("/comments/:id", (request) => deleteComment(request.userId!, request.params.id));
  app.post<Id>("/posts/:id/report", async (request) => {
    const body = z.object({ reason: text(SOCIAL.reasonMaxLength).optional() }).safeParse(request.body ?? {});
    if (!body.success) throw badRequest("The reason is too long.");
    return reportPost(request.userId!, request.params.id, body.data.reason);
  });

  // ---- What the devotee saved, what a temple posted, and the bar at the top of the feed ----
  app.get("/me/saved", (request) => savedPosts(request.userId!));
  app.get<Id>("/temples/:id/posts", (request) => postsOfTemple(request.userId!, request.params.id));
  app.get("/feed/bar", (request) => feedBar(request.userId!));

  // ---- Search and Explore ----
  app.get<{ Querystring: { category?: string; city_id?: string } }>("/explore", (request) => {
    const category = SOCIAL.categories.find((c) => c === request.query.category);
    return explore(request.userId!, { category, cityId: request.query.city_id || undefined });
  });
  app.get<{ Querystring: { q?: string } }>("/search", (request) => search(request.userId!, request.query.q ?? ""));
  app.get<{ Params: { tag: string } }>("/tags/:tag/posts", (request) => postsWithTag(request.userId!, request.params.tag));

  // ---- Activity ----
  app.get("/me/activity", (request) => activity(request.userId!));
  app.post("/me/activity/read", (request) => markAllRead(request.userId!));
}
