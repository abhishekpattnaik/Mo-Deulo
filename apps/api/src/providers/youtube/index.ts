import { YOUTUBE } from "../../config/constants.js";
import { env } from "../../config/env.js";

export interface ChannelLiveStatus {
  state: "upcoming" | "awaiting_broadcast" | "live" | "replay" | "unavailable";
  videoId?: string;
  scheduledAt?: string;
}

/** Live-broadcast lookup for a channel, behind one interface. YOUTUBE_PROVIDER picks the adapter. */
export interface YouTubeProvider {
  readonly name: string;
  /** Returns null when the status could not be determined (quota, network): keep the last known state. */
  channelStatus(channelId: string): Promise<ChannelLiveStatus | null>;
}

/** Development: reports nothing, so seeded darshan states stay as they are. */
const mockYouTube: YouTubeProvider = {
  name: "mock",
  async channelStatus() { return null; },
};

/** One search of a channel's videos by broadcast state. Returns the first video id, or null if there is none. */
async function findBroadcast(channelId: string, eventType: "live" | "upcoming"): Promise<string | null> {
  const url = new URL(YOUTUBE.searchUrl);
  url.search = new URLSearchParams({
    part: "id", channelId, eventType, type: "video", order: "date", maxResults: "1", key: env.YOUTUBE_API_KEY ?? "",
  }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(YOUTUBE.timeoutMs) });
  if (!response.ok) throw new Error(`YouTube answered ${response.status}`);
  const body = (await response.json()) as { items?: { id?: { videoId?: string } }[] };
  return body.items?.[0]?.id?.videoId ?? null;
}

/**
 * YouTube Data API v3. Asks whether the channel is live now, and if not
 * whether a broadcast is scheduled. Needs YOUTUBE_API_KEY and real, approved
 * channel ids.
 *
 * ⚠️ Written from the API's documentation and NOT yet run against YouTube:
 * no key has been supplied. Each call here is a `search.list` request, which
 * costs 100 quota units, so the polling interval must be set with the daily
 * quota in mind before this is switched on.
 */
const realYouTube: YouTubeProvider = {
  name: "youtube",
  async channelStatus(channelId) {
    if (!env.YOUTUBE_API_KEY) return null;
    try {
      const live = await findBroadcast(channelId, "live");
      if (live) return { state: "live", videoId: live };
      const upcoming = await findBroadcast(channelId, "upcoming");
      if (upcoming) return { state: "upcoming", videoId: upcoming };
      return null; // nothing live or scheduled: leave the schedule as the trust set it
    } catch (error) {
      console.error(`[youtube] could not read channel ${channelId}: ${error instanceof Error ? error.message : error}`);
      return null; // stale or over quota: keep the last known state
    }
  },
};

const PROVIDERS: Record<typeof env.YOUTUBE_PROVIDER, YouTubeProvider> = { mock: mockYouTube, youtube: realYouTube };
export const youtube: YouTubeProvider = PROVIDERS[env.YOUTUBE_PROVIDER];
