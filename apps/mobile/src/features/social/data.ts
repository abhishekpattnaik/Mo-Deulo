/** Other devotees: the directory and one devotee's public page. Fetched when a screen opens; nothing is kept. */
import { z } from "zod";
import { DevoteePostSchema, PublicProfileSchema, type DevoteePost, type PublicProfile } from "@modeula/shared-types";
import { ENDPOINTS } from "@/config";
import { apiGet, dropNulls } from "@/core/data";

export interface PersonPage { profile: PublicProfile; posts: DevoteePost[] }
const Page = z.object({ profile: PublicProfileSchema, posts: z.array(DevoteePostSchema) });

export const findPeople = async (search: string): Promise<PublicProfile[]> =>
  z.array(PublicProfileSchema).parse(dropNulls(await apiGet<unknown>(ENDPOINTS.people(search), { auth: true })));

export const fetchPerson = async (userId: string): Promise<PersonPage> =>
  Page.parse(dropNulls(await apiGet<unknown>(ENDPOINTS.person(userId), { auth: true })));
