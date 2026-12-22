/**
 * Activity: what has happened that concerns a devotee. Likes and comments on
 * their posts, new followers, a followed temple going live, and a decision on
 * their request to join a temple as a pandit.
 *
 * Rows are written here by the server and read only by the devotee they are for.
 */
import { SOCIAL, STORAGE } from "../../config/constants.js";
import { asUser, query } from "../../core/db.js";
import { storage } from "../../providers/storage/index.js";

export type NotificationKind = "like" | "comment" | "follow" | "temple_live" | "pandit_approved" | "pandit_rejected";

/** Records one item of activity. Nothing is recorded for someone's own action, or when there is nobody to tell. */
export async function notify(input: { userId: string | null; kind: NotificationKind; actorId?: string; templeId?: string; postId?: string }) {
  if (!input.userId || input.userId === input.actorId) return;
  // A like or a follow is announced once (unique indexes), however often it is undone and redone.
  await query(
    "insert into social_notifications (user_id, kind, actor_id, temple_id, post_id) values ($1, $2, $3, $4, $5) on conflict do nothing",
    [input.userId, input.kind, input.actorId ?? null, input.templeId ?? null, input.postId ?? null]);
}

/** Tells every follower of a temple that it has gone live. */
export const notifyFollowers = (templeId: string, kind: NotificationKind) =>
  query("insert into social_notifications (user_id, kind, temple_id) select f.user_id, $2, $1 from temple_follows f where f.temple_id = $1", [templeId, kind]);

/** The devotee's activity, newest first, with how many items are unread. */
export async function activity(userId: string) {
  const items = await asUser(userId, async (db) => (await db.query<{ actor: { avatar_path: string | null; [key: string]: unknown } | null }>(
    `select n.id, n.kind, n.post_id, n.temple_id, n.created_at, n.read_at is null as unread, t.name as temple_name,
            case when pr.user_id is null then null else jsonb_build_object('id', pr.user_id, 'display_name', pr.display_name, 'username', pr.username, 'avatar_path', pr.avatar_path) end as actor
     from social_notifications n
     left join public_profiles pr on pr.user_id = n.actor_id
     left join temples t on t.id = n.temple_id
     where n.user_id = $1 order by n.created_at desc limit ${SOCIAL.listSize}`, [userId])).rows);
  return {
    unread: await unreadCount(userId),
    items: items.map(({ actor, ...item }) => ({
      ...item,
      actor: actor ? (({ avatar_path, ...rest }) => ({ ...rest, avatar_url: avatar_path ? storage.publicUrl(STORAGE.avatarBucket, avatar_path) : null }))(actor) : null,
    })),
  };
}

export const unreadCount = async (userId: string) =>
  Number((await query<{ n: string }>("select count(*) as n from social_notifications where user_id = $1 and read_at is null", [userId])).rows[0]!.n);

/** Marks everything as read: called when the devotee opens their activity. */
export async function markAllRead(userId: string) {
  await query("update social_notifications set read_at = now() where user_id = $1 and read_at is null", [userId]);
  return { unread: 0 };
}
