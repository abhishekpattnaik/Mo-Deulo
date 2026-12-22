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

/**
 * PLACEHOLDER: YouTube Data API v3 (roadmap Phase 4).
 * Needs YOUTUBE_API_KEY and approved channel ids. Implement `channelStatus`
 * by asking the API for the channel's live and upcoming broadcasts and
 * mapping the result to the five darshan states (docs/01 section 4b).
 */
const realYouTube: YouTubeProvider = {
  name: "youtube",
  async channelStatus() {
    throw new Error("YouTube polling is not implemented yet. Set YOUTUBE_PROVIDER=mock.");
  },
};

const PROVIDERS: Record<typeof env.YOUTUBE_PROVIDER, YouTubeProvider> = { mock: mockYouTube, youtube: realYouTube };
export const youtube: YouTubeProvider = PROVIDERS[env.YOUTUBE_PROVIDER];
