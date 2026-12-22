import type { FastifyInstance } from "fastify";
import { requireUser } from "../../core/auth.js";
import { templePandits } from "../pandits/service.js";
import { followedTemples, requireFollower, setFollowing } from "./follows.js";

/** Following temples, and what following unlocks. Every route requires sign-in. */
export async function templeRoutes(app: FastifyInstance) {
  app.addHook("preHandler", requireUser);

  /** The temples the devotee follows. */
  app.get("/me/follows", async (request) => ({ temple_ids: await followedTemples(request.userId!) }));

  app.put<{ Params: { id: string } }>("/temples/:id/follow", (request) => setFollowing(request.userId!, request.params.id, true));
  app.delete<{ Params: { id: string } }>("/temples/:id/follow", (request) => setFollowing(request.userId!, request.params.id, false));

  /** A temple's available pandits: the ones its trust has approved. For its followers only. */
  app.get<{ Params: { id: string } }>("/temples/:id/pandits", async (request) => {
    await requireFollower(request.userId!, request.params.id);
    return templePandits(request.params.id);
  });
}
