/**
 * The feed of temple posts. Screens read through these functions; the data
 * starts as bundled sample posts and is replaced by the server's
 * (GET /v1/feed) when one is configured.
 */
import { z } from "zod";
import { FeedPostSchema, type FeedPost } from "@modeula/shared-types";
import { ENDPOINTS } from "@/config";
import { onFollowsChanged } from "@/core/catalog";
import { createStore, syncDataset, useStore } from "@/core/data";

/** ⚠️ MOCK posts, shown only when no server is configured. */
const samplePosts: FeedPost[] = [
  {
    id: "sample-shloka", kind: "shloka", is_mock: true, publish_at: "2026-12-22T00:00:00+05:30", source: "Bhagavad Gita 2.47",
    verse: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥",
    title: { en: "Shloka of the day", or: "ଆଜିର ଶ୍ଳୋକ", hi: "आज का श्लोक" },
    body: {
      en: "You have a right to your work alone, never to its fruits. Let not the fruit of action be your motive, and do not cling to inaction.",
      or: "କର୍ମ କରିବାରେ ହିଁ ତୁମର ଅଧିକାର, ତାହାର ଫଳରେ କେବେ ନୁହେଁ। କର୍ମଫଳ ତୁମର ଉଦ୍ଦେଶ୍ୟ ନ ହେଉ, ଆଉ ଅକର୍ମରେ ମଧ୍ୟ ଆସକ୍ତି ନ ରହୁ।",
      hi: "तुम्हारा अधिकार केवल कर्म करने में है, उसके फल में कभी नहीं। कर्मफल तुम्हारा उद्देश्य न हो, और अकर्म में भी आसक्ति न हो।",
    },
  },
  {
    id: "sample-announcement", kind: "announcement", temple_id: "lingaraj", is_mock: true, publish_at: "2026-12-22T00:00:00+05:30",
    title: { en: "A note from the temple office", or: "ମନ୍ଦିର କାର୍ଯ୍ୟାଳୟରୁ ଏକ ସୂଚନା", hi: "मंदिर कार्यालय से एक सूचना" },
    body: {
      en: "This is a sample post. The temple trust will share its announcements here.",
      or: "ଏହା ଏକ ନମୁନା ପୋଷ୍ଟ। ମନ୍ଦିର ଟ୍ରଷ୍ଟ ଏଠାରେ ନିଜ ସୂଚନା ଦେବେ।",
      hi: "यह एक नमूना पोस्ट है। मंदिर ट्रस्ट अपनी सूचनाएं यहां साझा करेगा।",
    },
  },
];

const store = createStore<FeedPost[]>(samplePosts);

/** Subscribe a component to the feed; the list changes identity when new posts arrive. */
export const useFeed = () => useStore(store);

/**
 * Refreshes the feed from the server: the platform's posts and those of the
 * temples the devotee follows. An empty feed is a valid answer.
 */
export const syncFeed = () => syncDataset({ name: "feed", store, paths: [ENDPOINTS.feed], schema: z.array(FeedPostSchema), auth: true });

// Following or unfollowing a temple changes what the feed holds.
onFollowsChanged(() => void syncFeed());
