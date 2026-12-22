/**
 * A pandit's own profile and their requests to temples. Kept on the server:
 * a temple's trust has to see the profile to decide a request.
 */
import { z } from "zod";
import { PanditProfileSchema, PanditRequestSchema, type Locale, type PanditProfile, type PanditRequest } from "@modeula/shared-types";
import { ENDPOINTS } from "@/config";
import { apiDelete, apiGet, apiPost, apiPut, dropNulls } from "@/core/data";

export interface MyPandit { profile: PanditProfile | null; requests: PanditRequest[] }
export interface PanditForm { name: string; speciality: string; years: string; languages: Locale[]; bio: string }

const Reply = z.object({ profile: PanditProfileSchema.optional(), requests: z.array(PanditRequestSchema) });
const read = (raw: unknown): MyPandit => {
  const reply = Reply.parse(dropNulls(raw));
  return { profile: reply.profile ?? null, requests: reply.requests };
};

export const fetchMyPandit = async () => read(await apiGet<unknown>(ENDPOINTS.myPandit, { auth: true }));

export const saveMyPandit = async (form: PanditForm) =>
  read(await apiPut<unknown>(ENDPOINTS.myPandit, {
    name: { en: form.name.trim() },
    speciality: { en: form.speciality.trim() },
    years_experience: Number(form.years),
    languages: form.languages,
    ...(form.bio.trim() ? { bio: { en: form.bio.trim() } } : {}),
  }, { auth: true }));

export const askTemple = async (templeId: string) => read(await apiPost<unknown>(ENDPOINTS.myPanditRequests, { temple_id: templeId }, { auth: true }));
export const withdraw = async (requestId: string) => read(await apiDelete<unknown>(ENDPOINTS.myPanditRequest(requestId), { auth: true }));
