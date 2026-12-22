import type { FastifyInstance } from "fastify";
import { FEED } from "../../config/constants.js";
import { optionalUserId } from "../../core/auth.js";
import { feedPosts } from "../social/posts.js";

export async function feedRoutes(app: FastifyInstance) {
  /**
   * GET /v1/feed : one feed, newest first. For everyone, the platform's posts.
   * For a signed-in devotee, also the posts of the temples they follow
   * (`type: "temple"`) and their own posts and those of the devotees they
   * follow (`type: "devotee"`).
   */
  app.get("/feed", async (request) => feedPosts(await optionalUserId(request), FEED.pageSize));
}
