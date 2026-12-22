import { useRouter } from "expo-router";
import React, { type ComponentType } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { tokens } from "@modeula/ui-tokens";
import { isFeatureEnabled, ROUTES } from "@/config";
import type { QuickAction } from "@/core/feature";
import { useDateFormat } from "@/core/format";
import { openSheet, useUnreadActivity } from "@/core/social";
import { FadeIn, HeaderBar, IconButton, Logo, Screen, SectionTitle } from "@/core/ui";
import { LuckyColourCard } from "./components/LuckyColourCard";
import { QuickActions } from "./components/QuickActions";
import { TempleCard } from "./components/TempleCard";

const S = tokens.spacing;
const LOGO = 40;

interface Props {
  /** The main cards, contributed by enabled features and already in order: darshan, Panji, sevas, needs. */
  first: ComponentType[];
  /** The cards shown below the shortcuts. */
  more: ComponentType[];
  /** Shortcut tiles contributed by enabled features. */
  quickActions: QuickAction[];
}

/**
 * The Dashboard: the first tab. It owns the header, the shortcuts, the
 * temples card and the lucky colour card, and shows whatever cards the app
 * shell hands it. It knows nothing about the features behind them.
 */
export function TodayScreen({ first, more, quickActions }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const fmt = useDateFormat();
  const unread = useUnreadActivity();
  const header = (
    <HeaderBar
      left={<Logo size={LOGO} />}
      title={t("app.name")}
      subtitle={fmt.full(new Date())}
      right={(
        <>
          {isFeatureEnabled("social") ? <IconButton icon="notifications-outline" label={t("today.activity")} dot={unread > 0} onPress={() => openSheet({ kind: "activity" })} /> : null}
          {isFeatureEnabled("settings") ? <IconButton icon="settings-outline" label={t("tabs.settings")} onPress={() => router.navigate(ROUTES.settings)} /> : null}
        </>
      )}
    />
  );
  return (
    <Screen header={header}>
      {first.map((Card, i) => <FadeIn key={i} index={i}><Card /></FadeIn>)}
      {quickActions.length > 0 ? (
        <FadeIn index={first.length}>
          <View style={{ gap: S.sm }}>
            <SectionTitle title={t("today.shortcuts")} />
            <QuickActions actions={quickActions} />
          </View>
        </FadeIn>
      ) : null}
      <FadeIn index={first.length + 1}><TempleCard /></FadeIn>
      {more.map((Card, i) => <FadeIn key={i} index={first.length + 2 + i}><Card /></FadeIn>)}
      <FadeIn index={first.length + more.length + 2}><LuckyColourCard /></FadeIn>
    </Screen>
  );
}
