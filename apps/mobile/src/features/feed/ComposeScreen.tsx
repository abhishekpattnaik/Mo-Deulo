import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { API, ROUTES, SOCIAL } from "@/config";
import { templeForCity, useFollowedTemples, useLocalized, useTemples } from "@/core/catalog";
import type { IconName } from "@/core/feature";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { Avatar, createPost, pickImages, takePhoto, useMyPublicProfile, type PickedImage } from "@/core/social";
import { useTheme } from "@/core/theme/ThemeProvider";
import { textStyle } from "@/core/theme/typography";
import { AppText, Button, Gradient, Notice, Pill, PressableScale, ScreenHeader, SectionTitle } from "@/core/ui";

const S = tokens.spacing;
const C = tokens.colors;
const THUMB = 104;
const MIN_HEIGHT = 120;
const REMOVE = 24;
const ICONS: Record<(typeof SOCIAL.categories)[number], IconName> = {
  darshan: "videocam-outline", festivals: "sparkles-outline", prasad: "restaurant-outline", shlokas: "book-outline", devotion: "heart-outline",
};

/** A square to add photos with: from the library, or with the camera. */
function AddTile({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors, accent } = useTheme();
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width: THUMB, height: THUMB, borderRadius: tokens.radius.button, borderWidth: 1.5, borderStyle: "dashed", borderColor: accent.accent_border, backgroundColor: accent.accent_soft_bg, alignItems: "center", justifyContent: "center", gap: S.xs, padding: S.xs }}>
      <Ionicons name={icon} size={THUMB / 4} color={accent.accent_primary} />
      <AppText variant="caption" tone="accent" style={{ textAlign: "center", color: colors.text_secondary }}>{label}</AppText>
    </PressableScale>
  );
}

/**
 * Writing a post: up to five photos, a caption, a kind, and a temple to tag.
 * The form stays above the keyboard. A post is shown under the devotee's
 * public name, so someone without a public profile is shown how to make one.
 */
export function ComposeScreen() {
  const { t } = useTranslation();
  const loc = useLocalized();
  const router = useRouter();
  const { colors } = useTheme();
  const { locale, cityId } = usePrefs();
  const profile = useMyPublicProfile();
  const allTemples = useTemples();
  const followed = useFollowedTemples();
  const [body, setBody] = useState("");
  const [images, setImages] = useState<PickedImage[]>([]);
  const [category, setCategory] = useState<string | null>(null);
  const [templeId, setTempleId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // Temples the devotee follows first, then their city's temple.
  const temples = useMemo(() => {
    const mine = allTemples.filter((temple) => followed.includes(temple.id));
    const local = templeForCity(cityId);
    return mine.some((temple) => temple.id === local.id) ? mine : [...mine, local];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allTemples, followed, cityId]);

  const room = SOCIAL.maxImages - images.length;
  const add = (picked: PickedImage[]) => setImages((now) => [...now, ...picked].slice(0, SOCIAL.maxImages));
  const send = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await createPost({ body: body.trim(), images, ...(category ? { category } : {}), ...(templeId ? { temple_id: templeId } : {}) });
      router.back();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  const blocked = !API.enabled ? t("feed.needsServer") : !profile ? t("feed.needsProfile") : null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <Gradient fill name="canvas" direction="vertical" />
      <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1 }}>
        <ScreenHeader title={t("feed.newPost")} />
        {blocked ? (
          <View style={{ padding: S.md, gap: S.md }}>
            <Notice tone="info" text={blocked} />
            {API.enabled ? <Button label={t("feed.createProfile")} onPress={() => router.replace(ROUTES.myPublicProfile)} /> : null}
          </View>
        ) : (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: S.md, gap: S.md }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm }}>
                {images.map((image, i) => (
                  <View key={image.uri}>
                    <Image source={{ uri: image.uri }} style={{ width: THUMB, height: THUMB, borderRadius: tokens.radius.button, backgroundColor: colors.bg_subtle }} />
                    <PressableScale
                      onPress={() => setImages((now) => now.filter((_, at) => at !== i))}
                      accessibilityRole="button" accessibilityLabel={t("feed.removePhoto")} hitSlop={S.sm}
                      style={{ position: "absolute", top: S.xs, right: S.xs, width: REMOVE, height: REMOVE, borderRadius: REMOVE / 2, alignItems: "center", justifyContent: "center", backgroundColor: C.tile_scrim }}
                    >
                      <Ionicons name="close" size={REMOVE - 8} color={C.on_dark} />
                    </PressableScale>
                    {i === 0 && images.length > 1 ? (
                      <View style={{ position: "absolute", left: S.xs, bottom: S.xs, backgroundColor: C.tile_scrim, borderRadius: tokens.radius.pill, paddingHorizontal: S.sm, paddingVertical: S.xxs }}>
                        <AppText variant="caption" tone="onDark">{t("feed.cover")}</AppText>
                      </View>
                    ) : null}
                  </View>
                ))}
                {room > 0 ? <AddTile icon="images-outline" label={t("feed.fromGallery")} onPress={() => void pickImages(room).then(add)} /> : null}
                {room > 0 ? <AddTile icon="camera-outline" label={t("feed.fromCamera")} onPress={() => void takePhoto().then((photo) => { if (photo) add([photo]); })} /> : null}
              </ScrollView>
              <AppText variant="caption" tone="muted">{t("feed.photoCount", { count: images.length, max: SOCIAL.maxImages })}</AppText>

              <View style={{ flexDirection: "row", gap: S.sm, backgroundColor: colors.bg_surface, borderRadius: tokens.radius.card, borderWidth: 1, borderColor: colors.border_parchment, padding: S.md }}>
                <Avatar name={profile!.display_name} url={profile!.avatar_url} />
                <TextInput
                  value={body} onChangeText={setBody} multiline maxLength={SOCIAL.postMaxLength}
                  placeholder={t("feed.composerPlaceholder")} placeholderTextColor={colors.text_muted} accessibilityLabel={t("feed.composerPlaceholder")}
                  style={[textStyle("body", locale), { flex: 1, minHeight: MIN_HEIGHT, color: colors.text_primary, textAlignVertical: "top", paddingTop: 0 }]}
                />
              </View>
              <AppText variant="caption" tone="muted" style={{ textAlign: "right" }}>{body.length}/{SOCIAL.postMaxLength} · {t("feed.hashtagHint")}</AppText>

              <SectionTitle title={t("feed.category")} />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
                {SOCIAL.categories.map((key) => (
                  <Pill key={key} icon={ICONS[key]} label={t(`post.categories.${key}`)} selected={category === key} onPress={() => setCategory(category === key ? null : key)} />
                ))}
              </View>

              <SectionTitle title={t("feed.tagTemple")} />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.sm }}>
                {temples.map((temple) => (
                  <Pill key={temple.id} icon="location-outline" label={loc(temple.name)} selected={templeId === temple.id} onPress={() => setTempleId(templeId === temple.id ? null : temple.id)} />
                ))}
              </View>

              {failed ? <Notice tone="error" text={t("feed.postFailed")} /> : null}
              <Button label={t("feed.post")} disabled={body.trim().length === 0} loading={busy} onPress={() => void send()} />
            </ScrollView>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </View>
  );
}
