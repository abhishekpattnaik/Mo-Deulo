import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { isFeatureEnabled, TAB_BAR, TABS } from "@/config";
import { usePrefs } from "@/core/prefs/PrefsProvider";
import { useTheme } from "@/core/theme/ThemeProvider";
import { fontFamily } from "@/core/theme/typography";

/** Tabs come from TABS in config. A tab whose feature is switched off is hidden. */
export default function TabsLayout() {
  const { t } = useTranslation();
  const { locale } = usePrefs();
  const { colors, accent } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Off-screen tabs stop re-rendering until they are shown again.
        freezeOnBlur: true,
        tabBarActiveTintColor: accent.accent_primary, // active_tab_icon: lucky-tinted
        tabBarInactiveTintColor: colors.text_muted,
        tabBarStyle: { backgroundColor: colors.bg_surface, borderTopColor: colors.border_default },
        tabBarLabelStyle: { fontFamily: fontFamily(locale, "500"), fontSize: TAB_BAR.labelFontSize },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.labelKey),
            href: tab.feature === null || isFeatureEnabled(tab.feature) ? undefined : null,
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons name={focused ? tab.iconActive : tab.icon} color={color as string} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
