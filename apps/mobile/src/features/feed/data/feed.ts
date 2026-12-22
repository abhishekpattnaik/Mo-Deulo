/**
 * The feed: posts from the temples and devotees someone follows, the bar of
 * circles above it, and a few suggested posts for when it runs short.
 * Screens read through these functions; the feed starts as bundled sample
 * posts and is replaced by the server's when one is configured.
 */
import { z } from "zod";
import { PostSchema, type FeedBar, type Post } from "@modeula/shared-types";
import { API, DEFAULTS, ENDPOINTS } from "@/config";
import { onFollowsChanged } from "@/core/catalog";
import { createStore, syncDataset, useStore } from "@/core/data";
import { fetchExplore, fetchFeedBar, onSocialChanged } from "@/core/social";

const platform = { kind: "platform" as const, id: "platform", name: { en: "Mo Deula", or: "ମୋ ଦେଉଳ", hi: "मो देउल" }, display_name: "Mo Deula", verified: true };
const blank = { images: [], hashtags: [], like_count: 0, comment_count: 0, liked: false, bookmarked: false, mine: false, is_mock: true };

/** ⚠️ MOCK posts, shown only when no server is configured. */
const samplePosts: Post[] = [
  {
    ...blank, type: "temple", id: "sample-shloka", kind: "shloka", category: "shlokas", at: "2026-12-22T00:00:00+05:30", author: platform, source: "Bhagavad Gita 2.47",
    verse: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥",
    title: { en: "Shloka of the day", or: "ଆଜିର ଶ୍ଳୋକ", hi: "आज का श्लोक" },
    caption: {
      en: "You have a right to your work alone, never to its fruits. Let not the fruit of action be your motive, and do not cling to inaction.",
      or: "କର୍ମ କରିବାରେ ହିଁ ତୁମର ଅଧିକାର, ତାହାର ଫଳରେ କେବେ ନୁହେଁ। କର୍ମଫଳ ତୁମର ଉଦ୍ଦେଶ୍ୟ ନ ହେଉ, ଆଉ ଅକର୍ମରେ ମଧ୍ୟ ଆସକ୍ତି ନ ରହୁ।",
      hi: "तुम्हारा अधिकार केवल कर्म करने में है, उसके फल में कभी नहीं। कर्मफल तुम्हारा उद्देश्य न हो, और अकर्म में भी आसक्ति न हो।",
    },
  },
  {
    ...blank, type: "temple", id: "sample-announcement", kind: "announcement", at: "2026-12-22T00:00:00+05:30", author: platform,
    title: { en: "A note from the temple office", or: "ମନ୍ଦିର କାର୍ଯ୍ୟାଳୟରୁ ଏକ ସୂଚନା", hi: "मंदिर कार्यालय से एक सूचना" },
    caption: {
      en: "This is a sample post. Temples you follow will share their announcements, festivals and darshan here.",
      or: "ଏହା ଏକ ନମୁନା ପୋଷ୍ଟ। ଆପଣ ଅନୁସରଣ କରୁଥିବା ମନ୍ଦିର ଏଠାରେ ସୂଚନା, ପର୍ବ ଓ ଦର୍ଶନ ଦେବେ।",
      hi: "यह एक नमूना पोस्ट है। जिन मंदिरों को आप फ़ॉलो करते हैं वे यहां सूचनाएं, पर्व और दर्शन साझा करेंगे।",
    },
  },
];

const store = createStore<Post[]>(samplePosts);
/** False until the first answer from the server, so the screen can show placeholders instead of stale samples. */
const ready = createStore(!API.enabled);
const bar = createStore<FeedBar>({ temples: [], people: [] });
const suggested = createStore<Post[]>([]);

/** Subscribe a component to the feed; the list changes identity when new posts arrive. */
export const useFeed = () => useStore(store);
export const useFeedReady = () => useStore(ready);
export const useFeedBar = () => useStore(bar);
export const useSuggested = () => useStore(suggested);

/**
 * Refreshes the feed from the server: the platform's posts, those of the
 * temples the devotee follows, and the posts of the devotees they follow
 * along with their own. An empty feed is a valid answer.
 */
export async function syncFeed(context?: { cityId: string }) {
  await syncDataset({ name: "feed.v2", store, paths: [ENDPOINTS.feed], schema: z.array(PostSchema), auth: true });
  ready.set(true);
  if (!API.enabled) return;
  // The circles above the feed and the suggestions below it; either may fail without spoiling the feed.
  await Promise.allSettled([
    fetchFeedBar().then((next) => bar.set(next)),
    fetchExplore(null, context?.cityId ?? lastCity).then((posts) => suggested.set(posts)),
  ]);
  if (context) lastCity = context.cityId;
}
let lastCity: string = DEFAULTS.cityId;

// What the feed holds changes when the devotee follows or unfollows a temple or a devotee,
// and when a post is written, deleted or reported.
onFollowsChanged(() => void syncFeed());
onSocialChanged(() => void syncFeed());
