import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { personPath, postPath } from "@/config";
import { shareCard } from "@/core/share";

/** A link that opens the app on one post. */
export const postLink = (postId: string) => Linking.createURL(postPath(postId));

export const copyPostLink = (postId: string) => Clipboard.setStringAsync(postLink(postId)).then(() => true).catch(() => false);

/** Opens the phone's share sheet with the post's first words and its link. */
export const sharePost = (postId: string, author: string, text: string) => shareCard(author, [text, postLink(postId)]);

/** Opens the phone's share sheet with a devotee's name, @username and a link to their page. */
export const shareProfile = (userId: string, name: string, username: string) => shareCard(name, [`@${username}`, Linking.createURL(personPath(userId))]);
