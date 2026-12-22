/**
 * A temple's daily ritual times: what the alerts are planned from. Entered by
 * the temple's trust through the portal. Every change re-plans the alerts, so
 * devotees are never alerted for a time that has moved or gone.
 */
import { query } from "../../core/db.js";
import { AppError, notFound } from "../../core/errors.js";
import { planAlerts } from "./service.js";

export interface RitualInput {
  ritual_type: "aarti" | "live_chant";
  title: { en: string; or?: string; hi?: string };
  /** "HH:MM" in the temple's local time. */
  starts_at: string;
  /** 0 = Sunday … 6 = Saturday. */
  days_of_week: number[];
}

const COLUMNS = "id, temple_id, ritual_type, title, to_char(starts_at_local, 'HH24:MI') as starts_at, days_of_week, is_mock";
const UNIQUE_VIOLATION = "23505";

const clash = (error: unknown) =>
  (error as { code?: string }).code === UNIQUE_VIOLATION
    ? new AppError(409, "RITUAL_EXISTS", "This temple already has a ritual of that kind at that time.")
    : error;

const days = (list: number[]) => [...new Set(list)].sort();

export const listRituals = async (templeId: string) =>
  (await query(`select ${COLUMNS} from temple_ritual_schedules where temple_id = $1 order by starts_at_local, ritual_type`, [templeId])).rows;

/** The temple a ritual belongs to, so the caller's access can be checked before changing it. */
export async function ritualTemple(id: string): Promise<string> {
  const row = (await query<{ temple_id: string }>("select temple_id from temple_ritual_schedules where id::text = $1", [id])).rows[0];
  if (!row) throw notFound("That ritual");
  return row.temple_id;
}

export async function createRitual(templeId: string, input: RitualInput) {
  try {
    const { rows } = await query(
      `insert into temple_ritual_schedules (temple_id, ritual_type, title, starts_at_local, days_of_week)
       values ($1, $2, $3, $4, $5) returning ${COLUMNS}`,
      [templeId, input.ritual_type, JSON.stringify(input.title), input.starts_at, days(input.days_of_week)],
    );
    await planAlerts();
    return rows[0];
  } catch (error) {
    throw clash(error);
  }
}

/** Saving a ritual confirms it: a time that began as a sample stops being marked as one. */
export async function updateRitual(id: string, input: RitualInput) {
  try {
    const { rows } = await query(
      `update temple_ritual_schedules
       set ritual_type = $2, title = $3, starts_at_local = $4, days_of_week = $5, is_mock = false
       where id::text = $1 returning ${COLUMNS}`,
      [id, input.ritual_type, JSON.stringify(input.title), input.starts_at, days(input.days_of_week)],
    );
    if (!rows[0]) throw notFound("That ritual");
    await planAlerts();
    return rows[0];
  } catch (error) {
    throw clash(error);
  }
}

export async function deleteRitual(id: string) {
  const { rowCount } = await query("delete from temple_ritual_schedules where id::text = $1", [id]);
  if (!rowCount) throw notFound("That ritual");
  await planAlerts();
  return { ok: true };
}
