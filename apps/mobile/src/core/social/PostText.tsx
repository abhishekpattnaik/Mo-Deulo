import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ROUTES, SEARCH_AT_PARAM, SEARCH_PARAM, SOCIAL, tagSearch } from "@/config";
import { AppText } from "@/core/ui";

/** A hashtag: letters of any script with their marks, digits and underscores. */
const HASHTAG = /(#[\p{L}\p{M}\p{N}_]+)/gu;
/** Roughly how many characters fit on the lines shown before "more". */
const CHARS_PER_LINE = 42;

/**
 * A caption: the author's name in bold, then the text with every #hashtag
 * tappable (it opens Search on that tag). Long captions are cut to a few
 * lines with "more".
 */
export const PostText = React.memo(function PostText({ name, text }: { name?: string; text: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const parts = useMemo(() => text.split(HASHTAG), [text]);
  const long = text.length > SOCIAL.captionLines * CHARS_PER_LINE || text.split("\n").length > SOCIAL.captionLines;
  return (
    <AppText numberOfLines={open || !long ? undefined : SOCIAL.captionLines} onPress={long && !open ? () => setOpen(true) : undefined}>
      {name ? <AppText variant="label">{name}  </AppText> : null}
      {parts.map((part, i) => (part.startsWith("#") && part.length > 1
        ? <AppText key={i} tone="accent" onPress={() => router.navigate({ pathname: ROUTES.search, params: { [SEARCH_PARAM]: tagSearch(part), [SEARCH_AT_PARAM]: String(Date.now()) } })}>{part}</AppText>
        : part))}
      {long && !open ? <AppText tone="muted">  {t("post.more")}</AppText> : null}
    </AppText>
  );
});
