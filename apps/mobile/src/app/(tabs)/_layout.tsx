import { Ionicons } from "@expo/vector-icons";
import { NativeTabs } from "expo-router/native-tabs";
import React from "react";
import { useTranslation } from "react-i18next";
import { isFeatureEnabled, TAB_BAR, TABS } from "@/config";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { fontFamily } from "@/core/theme/typography";

/**
 * The bottom tabs, drawn by the phone's own tab bar: on an iPhone this is the
 * translucent glass bar with its sliding selection, and on Android the
 * Material one. Tabs come from TABS in config; a tab whose feature is
 * switched off is hidden.
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const { locale } = usePrefs();
  const { colors, accent } = useTheme();
  return (
    <NativeTabs
      tintColor={accent.accent_primary} // active_tab_icon: lucky-tinted
      iconColor={{ default: colors.text_muted, selected: accent.accent_primary }}
      labelStyle={{
        default: { fontFamily: fontFamily(locale, "500"), fontSize: TAB_BAR.labelFontSize, color: colors.text_muted },
        selected: { fontFamily: fontFamily(locale, "500"), fontSize: TAB_BAR.labelFontSize, color: accent.accent_primary },
      }}
      minimizeBehavior={TAB_BAR.minimizeBehavior}
    >
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name} hidden={tab.feature !== null && !isFeatureEnabled(tab.feature)}>
          <NativeTabs.Trigger.Label>{t(tab.labelKey)}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: tab.sf, selected: tab.sfActive }}
            src={{
              default: <NativeTabs.Trigger.VectorIcon family={Ionicons} name={tab.icon} />,
              selected: <NativeTabs.Trigger.VectorIcon family={Ionicons} name={tab.iconActive} />,
            }}
          />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
