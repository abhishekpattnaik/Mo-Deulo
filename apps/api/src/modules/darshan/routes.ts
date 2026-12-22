import type { FastifyInstance } from "fastify";
import { optionalUserId } from "../../core/auth.js";
import { query } from "../../core/db.js";
import { isFollowing } from "../temples/follows.js";

export const DARSHAN_COLUMNS = "id, temple_id, title, state, scheduled_at, current_video_id as youtube_video_id, fallback_url";

export async function darshanRoutes(app: FastifyInstance) {
  /**
   * GET /v1/temples/:id/darshans : the temple's darshan schedule. Everyone
   * sees what is scheduled; the video and its link are sent only to devotees
   * who follow the temple. For anyone else each entry is marked `locked`.
   */
  app.get<{ Params: { id: string } }>("/temples/:id/darshans", async (request) => {
    const { rows } = await query(
      `select ${DARSHAN_COLUMNS} from darshan_schedules where temple_id = $1
       order by (state = 'live') desc, scheduled_at nulls last`,
      [request.params.id],
    );
    if (await isFollowing(await optionalUserId(request), request.params.id)) return rows.map((row) => ({ ...row, locked: false }));
    return rows.map((row) => ({ ...row, youtube_video_id: null, fallback_url: null, locked: true }));
  });
}
