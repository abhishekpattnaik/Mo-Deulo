import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { usePrefs } from "@/state/prefs";
import { useTheme } from "@/theme/ThemeProvider";
import { fontFamily } from "@/theme/typography";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
const TABS: { name: string; key: string; icon: IconName; iconActive: IconName }[] = [
  { name: "index", key: "tabs.today", icon: "sunny-outline", iconActive: "sunny" },
  { name: "panji", key: "tabs.panji", icon: "calendar-outline", iconActive: "calendar" },
  { name: "darshan", key: "tabs.darshan", icon: "videocam-outline", iconActive: "videocam" },
  { name: "bookings", key: "tabs.bookings", icon: "receipt-outline", iconActive: "receipt" },
  { name: "settings", key: "tabs.settings", icon: "settings-outline", iconActive: "settings" },
];

export default function TabsLayout() {
  const { t } = useTranslation();
  const { locale } = usePrefs();
  const { colors, accent } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent.accent_primary, // active_tab_icon: lucky-tinted
        tabBarInactiveTintColor: colors.text_muted,
        tabBarStyle: { backgroundColor: colors.bg_surface, borderTopColor: colors.border_default },
        tabBarLabelStyle: { fontFamily: fontFamily(locale, "500"), fontSize: 11 },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.key),
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons name={focused ? tab.iconActive : tab.icon} color={color as string} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
