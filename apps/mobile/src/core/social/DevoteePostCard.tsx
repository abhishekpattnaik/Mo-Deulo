import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Image, View } from "react-native";
import { useTranslation } from "react-i18next";
import type { DevoteePost } from "@modeula/shared-types";
import { tokens } from "@modeula/ui-tokens";
import { ROUTES, SOCIAL } from "@/config";
import { useDateFormat } from "@/core/format";
import { useTheme } from "@/core/theme/ThemeProvider";
import { AppText, Card, PressableScale } from "@/core/ui";
import { Avatar } from "./Avatar";
import { deletePost, likePost, reportPost } from "./state";

const S = tokens.spacing;
const ICON = 20;
const HIT_SLOP = 8;

/**
 * A post written by a devotee: who wrote it, the text and image, and what
 * the viewer can do with it. Anyone may like or report another's post; only
 * the author may delete their own.
 */
export const DevoteePostCard = React.memo(function DevoteePostCard({ post }: { post: DevoteePost }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { dateTime } = useDateFormat();
  const { colors, accent } = useTheme();
  // The like shows at once; the server's count replaces it when it answers.
  const [shown, setShown] = useState({ id: post.id, liked: post.liked, count: post.like_count });
  const [notice, setNotice] = useState<string | null>(null);
  const like = shown.id === post.id ? shown : { id: post.id, liked: post.liked, count: post.like_count };

  const toggleLike = async () => {
    const next = !like.liked;
    setShown({ id: post.id, liked: next, count: like.count + (next ? 1 : -1) });
    try {
      const now = await likePost(post.id, next);
      setShown({ id: post.id, liked: now.liked, count: now.like_count });
    } catch {
      setShown({ id: post.id, liked: like.liked, count: like.count });
      setNotice(t("social.failed"));
    }
  };
  const confirm = (title: string, body: string, label: string, action: () => Promise<void>, done?: string) =>
    Alert.alert(title, body, [
      { text: t("social.cancel"), style: "cancel" },
      { text: label, style: "destructive", onPress: () => { action().then(() => setNotice(done ?? null)).catch(() => setNotice(t("social.failed"))); } },
    ]);

  return (
    <Card style={{ gap: S.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
        <PressableScale
          onPress={() => router.navigate({ pathname: ROUTES.person, params: { userId: post.author.id } })}
          accessibilityRole="button"
          accessibilityLabel={post.author.display_name}
          style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: S.sm }}
        >
          <Avatar name={post.author.display_name} url={post.author.avatar_url} />
          <View style={{ flex: 1 }}>
            <AppText numberOfLines={1}>{post.author.display_name}</AppText>
            <AppText variant="caption" tone="muted">{dateTime(post.created_at)}</AppText>
          </View>
        </PressableScale>
      </View>

      <AppText>{post.body}</AppText>
      {post.image_url ? (
        <Image
          source={{ uri: post.image_url }}
          resizeMode="cover"
          style={{ width: "100%", aspectRatio: SOCIAL.postImageAspectRatio, borderRadius: tokens.radius.button, backgroundColor: colors.bg_subtle }}
        />
      ) : null}

      <View style={{ flexDirection: "row", alignItems: "center", gap: S.md }}>
        <PressableScale
          onPress={() => void toggleLike()}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={t(like.liked ? "social.liked" : "social.like")}
          accessibilityState={{ selected: like.liked }}
          style={{ flexDirection: "row", alignItems: "center", gap: S.xs }}
        >
          <Ionicons name={like.liked ? "heart" : "heart-outline"} size={ICON} color={like.liked ? accent.accent_primary : colors.text_muted} />
          <AppText variant="caption" tone={like.liked ? "accent" : "secondary"}>{like.count}</AppText>
        </PressableScale>
        <View style={{ flex: 1 }} />
        {post.mine ? (
          <PressableScale
            onPress={() => confirm(t("social.deleteTitle"), t("social.deleteBody"), t("social.delete"), () => deletePost(post.id))}
            hitSlop={HIT_SLOP} accessibilityRole="button" accessibilityLabel={t("social.delete")}
          >
            <AppText variant="caption" tone="secondary">{t("social.delete")}</AppText>
          </PressableScale>
        ) : (
          <PressableScale
            onPress={() => confirm(t("social.reportTitle"), t("social.reportBody"), t("social.report"), () => reportPost(post.id), t("social.reported"))}
            hitSlop={HIT_SLOP} accessibilityRole="button" accessibilityLabel={t("social.report")}
          >
            <AppText variant="caption" tone="secondary">{t("social.report")}</AppText>
          </PressableScale>
        )}
      </View>
      {notice ? <AppText variant="caption" tone="secondary">{notice}</AppText> : null}
    </Card>
  );
});
