import type { FastifyInstance } from "fastify";
import { FEED } from "../../config/constants.js";
import { optionalUserId } from "../../core/auth.js";
import { feedPosts } from "../social/service.js";
import { feedFor } from "./service.js";

export async function feedRoutes(app: FastifyInstance) {
  /**
   * GET /v1/feed : one feed, newest first. For everyone, the platform's posts.
   * For a signed-in devotee, also the posts of the temples they follow
   * (`type: "temple"`) and their own posts and those of the devotees they
   * follow (`type: "devotee"`).
   */
  app.get("/feed", async (request) => {
    const userId = await optionalUserId(request);
    const temple = (await feedFor(userId)).map((post) => ({ type: "temple" as const, ...post }));
    if (!userId) return temple;
    const devotee = await feedPosts(userId);
    // A temple post is dated by when it was published, a devotee's by when it was written.
    const at = (post: object) => {
      const { publish_at, created_at } = post as { publish_at?: string | Date; created_at?: string | Date };
      return new Date(publish_at ?? created_at ?? 0).getTime();
    };
    return [...temple, ...devotee].sort((a, b) => at(b) - at(a)).slice(0, FEED.pageSize);
  });
}
