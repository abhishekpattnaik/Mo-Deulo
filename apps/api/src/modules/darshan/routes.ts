import type { FastifyInstance } from "fastify";
import { query } from "../../core/db.js";

export const DARSHAN_COLUMNS = "id, temple_id, title, state, scheduled_at, current_video_id as youtube_video_id, fallback_url";

export async function darshanRoutes(app: FastifyInstance) {
  /** GET /v1/temples/:id/darshans */
  app.get<{ Params: { id: string } }>("/temples/:id/darshans", async (request) =>
    (await query(
      `select ${DARSHAN_COLUMNS} from darshan_schedules where temple_id = $1
       order by (state = 'live') desc, scheduled_at nulls last`,
      [request.params.id],
    )).rows);
}
