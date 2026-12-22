import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Image, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { API, ROUTES, SOCIAL } from "@/config";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { createPost, pickImage, useMyPublicProfile, type PickedImage } from "@/core/social";
import { useTheme } from "@/core/theme/ThemeProvider";
import { textStyle } from "@/core/theme/typography";
import { AppText, Button, Card, Notice } from "@/core/ui";

const S = tokens.spacing;
const MIN_HEIGHT = 88;
const PREVIEW = 96;

/**
 * The box to write a post: text and, if wanted, one photo. Posting needs a
 * public profile, because a post is shown under the devotee's public name;
 * someone without one is shown how to make it.
 */
export function Composer() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { locale } = usePrefs();
  const profile = useMyPublicProfile();
  const [body, setBody] = useState("");
  const [image, setImage] = useState<PickedImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!API.enabled) return <Notice tone="info" text={t("feed.needsServer")} />;
  if (!profile) {
    return (
      <Card variant="warm" style={{ gap: S.sm }}>
        <AppText tone="secondary">{t("feed.needsProfile")}</AppText>
        <Button label={t("feed.createProfile")} onPress={() => router.navigate(ROUTES.myPublicProfile)} />
      </Card>
    );
  }

  const send = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await createPost(body.trim(), image);
      setBody("");
      setImage(null);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={{ gap: S.sm }}>
      <TextInput
        value={body}
        onChangeText={setBody}
        placeholder={t("feed.composerPlaceholder")}
        placeholderTextColor={colors.text_muted}
        accessibilityLabel={t("feed.composerPlaceholder")}
        maxLength={SOCIAL.postMaxLength}
        multiline
        style={[textStyle("body", locale), { minHeight: MIN_HEIGHT, color: colors.text_primary, textAlignVertical: "top" }]}
      />
      {image ? (
        <Image source={{ uri: image.uri }} style={{ width: PREVIEW, height: PREVIEW, borderRadius: tokens.radius.button, backgroundColor: colors.bg_subtle }} />
      ) : null}
      <View style={{ gap: S.sm }}>
        <Button
          label={t(image ? "feed.removePhoto" : "feed.addPhoto")} variant="secondary"
          onPress={() => { if (image) setImage(null); else void pickImage().then((picked) => { if (picked) setImage(picked); }); }}
        />
        <Button label={t("feed.post")} disabled={body.trim().length === 0} loading={busy} onPress={() => void send()} />
      </View>
      {failed ? <AppText variant="caption" tone="error">{t("feed.postFailed")}</AppText> : null}
    </Card>
  );
}
