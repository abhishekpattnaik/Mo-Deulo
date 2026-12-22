/**
 * Following a temple. A devotee's follows decide what they receive from a
 * temple: its feed posts, its live darshan link, its ritual alerts and its
 * list of pandits. Each devotee reads and changes only their own follows.
 */
import { FOLLOWS } from "../../config/constants.js";
import { asUser, query } from "../../core/db.js";
import { AppError, notFound } from "../../core/errors.js";
import { planAlerts } from "../notifications/service.js";

export const followedTemples = (userId: string) =>
  asUser(userId, async (db) =>
    (await db.query<{ temple_id: string }>("select temple_id from temple_follows where user_id = $1 order by created_at, temple_id", [userId])).rows.map((r) => r.temple_id));

/** False for someone not signed in. */
export async function isFollowing(userId: string | undefined, templeId: string): Promise<boolean> {
  if (!userId) return false;
  return (await query("select 1 from temple_follows where user_id = $1 and temple_id = $2", [userId, templeId])).rowCount === 1;
}

/** Throws unless the devotee follows the temple. */
export async function requireFollower(userId: string, templeId: string) {
  if (!(await isFollowing(userId, templeId))) {
    throw new AppError(403, "FOLLOW_REQUIRED", "Follow this temple to unlock its live darshan, alerts and updates.");
  }
}

/** Follows or unfollows, then re-plans the devotee's alerts, which follow the same list. */
export async function setFollowing(userId: string, templeId: string, following: boolean) {
  if (!(await query("select 1 from temples where id = $1", [templeId])).rowCount) throw notFound("That temple");
  await asUser(userId, async (db) => {
    if (!following) return db.query("delete from temple_follows where user_id = $1 and temple_id = $2", [userId, templeId]);
    const count = Number((await db.query<{ n: string }>("select count(*) as n from temple_follows where user_id = $1", [userId])).rows[0]!.n);
    if (count >= FOLLOWS.maxTemples) throw new AppError(409, "TOO_MANY_FOLLOWS", `You can follow up to ${FOLLOWS.maxTemples} temples.`);
    return db.query("insert into temple_follows (user_id, temple_id) values ($1, $2) on conflict do nothing", [userId, templeId]);
  });
  await planAlerts(userId);
  return { temple_ids: await followedTemples(userId) };
}
