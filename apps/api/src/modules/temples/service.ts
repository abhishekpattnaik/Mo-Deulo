/**
 * A temple's own page: its names, its description and its photos. Devotees
 * read it with the catalogue; the temple's trust edits it in the portal.
 */
import { randomUUID } from "node:crypto";
import { STORAGE } from "../../config/constants.js";
import { query, tx } from "../../core/db.js";
import { AppError, badRequest, notFound } from "../../core/errors.js";
import { storage } from "../../providers/storage/index.js";

type Localized = { en: string; or?: string; hi?: string };
export interface TempleDetails { name: Localized; deity: Localized; tagline: Localized; about?: Localized }
interface PhotoRow { id: string; temple_id: string; path: string; caption: Localized | null; is_cover: boolean }

const withUrl = ({ path, temple_id: _temple, ...photo }: PhotoRow) => ({ ...photo, url: storage.publicUrl(STORAGE.templeBucket, path) });

const photosOf = async (templeIds: string[]) =>
  (await query<PhotoRow>(
    `select id, temple_id, path, caption, is_cover from temple_photos where temple_id = any($1::text[])
     order by is_cover desc, sort_order, created_at`, [templeIds])).rows;

/** Every temple with its page, as the app shows it: the cover first among its photos. */
export async function listTemples() {
  const temples = (await query<{ id: string }>(
    "select id, city_id, name, deity, tagline, about, image_key, lat, lng, is_flagship from temples order by id")).rows;
  const photos = await photosOf(temples.map((t) => t.id));
  return temples.map((temple) => {
    const mine = photos.filter((p) => p.temple_id === temple.id).map(withUrl);
    return { ...temple, cover_url: mine.find((p) => p.is_cover)?.url ?? null, photos: mine };
  });
}

export async function getTemple(templeId: string) {
  const temple = (await listTemples()).find((t) => t.id === templeId);
  if (!temple) throw notFound("That temple");
  return temple;
}

export async function updateTemple(templeId: string, details: TempleDetails) {
  const { rowCount } = await query(
    "update temples set name = $2, deity = $3, tagline = $4, about = $5, updated_at = now() where id = $1",
    [templeId, JSON.stringify(details.name), JSON.stringify(details.deity), JSON.stringify(details.tagline), details.about ? JSON.stringify(details.about) : null],
  );
  if (!rowCount) throw notFound("That temple");
  return getTemple(templeId);
}

/** Adds a photo to the temple's page. The first photo becomes the cover. */
export async function addPhoto(templeId: string, input: { contentType: string; dataBase64: string; caption?: Localized }, actorId: string) {
  const extension = STORAGE.proofTypes[input.contentType];
  if (!extension) throw badRequest("The photo must be a JPEG, PNG or WebP image.");
  const bytes = Buffer.from(input.dataBase64, "base64");
  if (bytes.length === 0 || bytes.length > STORAGE.proofMaxBytes) throw badRequest("The photo is empty or too large.");

  const count = Number((await query<{ n: string }>("select count(*) as n from temple_photos where temple_id = $1", [templeId])).rows[0]!.n);
  if (count >= STORAGE.maxTemplePhotos) throw new AppError(409, "TOO_MANY_PHOTOS", `A temple can keep up to ${STORAGE.maxTemplePhotos} photos. Remove one first.`);

  const path = await storage.upload(STORAGE.templeBucket, `${templeId}/${randomUUID()}.${extension}`, bytes, input.contentType);
  await query(
    "insert into temple_photos (temple_id, path, caption, is_cover, sort_order, created_by) values ($1, $2, $3, $4, $5, $6)",
    [templeId, path, input.caption ? JSON.stringify(input.caption) : null, count === 0, count, actorId],
  );
  return getTemple(templeId);
}

/** The temple a photo belongs to, so the caller's access can be checked before changing it. */
export async function photoTemple(photoId: string): Promise<string> {
  const row = (await query<{ temple_id: string }>("select temple_id from temple_photos where id::text = $1", [photoId])).rows[0];
  if (!row) throw notFound("That photo");
  return row.temple_id;
}

/** Makes a photo the cover, or changes its caption. */
export async function updatePhoto(photoId: string, change: { is_cover?: true; caption?: Localized | null }) {
  const templeId = await photoTemple(photoId);
  await tx(async (db) => {
    if (change.is_cover) {
      await db.query("update temple_photos set is_cover = false where temple_id = $1 and is_cover", [templeId]);
      await db.query("update temple_photos set is_cover = true where id::text = $1", [photoId]);
    }
    if (change.caption !== undefined) {
      await db.query("update temple_photos set caption = $2 where id::text = $1", [photoId, change.caption ? JSON.stringify(change.caption) : null]);
    }
  });
  return getTemple(templeId);
}

/** Removes a photo and its file. If it was the cover, the next photo takes its place. */
export async function removePhoto(photoId: string) {
  const templeId = await photoTemple(photoId);
  const gone = (await query<{ path: string; is_cover: boolean }>("delete from temple_photos where id::text = $1 returning path, is_cover", [photoId])).rows[0]!;
  await storage.remove(STORAGE.templeBucket, gone.path);
  if (gone.is_cover) {
    await query(
      `update temple_photos set is_cover = true
       where id = (select id from temple_photos where temple_id = $1 order by sort_order, created_at limit 1)`, [templeId]);
  }
  return getTemple(templeId);
}
