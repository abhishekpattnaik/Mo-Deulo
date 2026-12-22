import { STORAGE } from "../../config/constants.js";
import { env } from "../../config/env.js";

/**
 * File storage, behind one interface. The adapter talks to Supabase Storage,
 * which runs in Docker in development and is the hosted service later; only
 * the URLs in .env differ.
 */
export interface StorageProvider {
  /** Saves a private file and returns its path within the bucket. */
  upload(bucket: string, path: string, bytes: Buffer, contentType: string): Promise<string>;
  /** A link to a private file that works for a short time, for the device that asked for it. */
  signedUrl(bucket: string, path: string): Promise<string | null>;
}

const auth = { authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };
const known = new Set<string>();

/** Private buckets are created the first time they are used. */
async function ensureBucket(bucket: string) {
  if (known.has(bucket)) return;
  const response = await fetch(`${env.SUPABASE_STORAGE_URL}/bucket`, {
    method: "POST", headers: { ...auth, "content-type": "application/json" }, body: JSON.stringify({ id: bucket, name: bucket, public: false }),
  });
  // 409: it is already there.
  if (!response.ok && response.status !== 409 && response.status !== 400) throw new Error(`Storage could not create the bucket (${response.status}).`);
  known.add(bucket);
}

export const storage: StorageProvider = {
  async upload(bucket, path, bytes, contentType) {
    await ensureBucket(bucket);
    const response = await fetch(`${env.SUPABASE_STORAGE_URL}/object/${bucket}/${path}`, {
      method: "POST", headers: { ...auth, "content-type": contentType, "x-upsert": "true" }, body: new Uint8Array(bytes),
    });
    if (!response.ok) throw new Error(`Storage refused the upload (${response.status}).`);
    return path;
  },
  async signedUrl(bucket, path) {
    const response = await fetch(`${env.SUPABASE_STORAGE_URL}/object/sign/${bucket}/${path}`, {
      method: "POST", headers: { ...auth, "content-type": "application/json" }, body: JSON.stringify({ expiresIn: STORAGE.signedUrlSeconds }),
    });
    if (!response.ok) return null;
    const { signedURL } = (await response.json()) as { signedURL?: string };
    // The link is opened by the phone, so it uses the address the phone can reach.
    return signedURL ? `${env.SUPABASE_STORAGE_PUBLIC_URL}${signedURL}` : null;
  },
};
