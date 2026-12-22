import "@/i18n";
import {
  NotoSansDevanagari_400Regular, NotoSansDevanagari_500Medium, NotoSansDevanagari_600SemiBold, NotoSansDevanagari_700Bold,
} from "@expo-google-fonts/noto-sans-devanagari";
import {
  NotoSansOriya_400Regular, NotoSansOriya_500Medium, NotoSansOriya_600SemiBold, NotoSansOriya_700Bold,
} from "@expo-google-fonts/noto-sans-oriya";
import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StartupAnimation } from "@/components/StartupAnimation";
import { BookingProvider } from "@/state/booking";
import { PrefsProvider, usePrefs } from "@/state/prefs";
import { ThemeProvider } from "@/theme/ThemeProvider";

void SplashScreen.preventAutoHideAsync();

function Gate({ fontsReady }: { fontsReady: boolean }) {
  const { hydrated } = usePrefs();
  const ready = fontsReady && hydrated;
  useEffect(() => { if (ready) void SplashScreen.hideAsync(); }, [ready]);
  // Played once per cold start; the app renders underneath so it is ready when the intro fades out.
  const [introDone, setIntroDone] = useState(false);
  if (!ready) return null;
  return (
    <ThemeProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
      {!introDone && <StartupAnimation onDone={() => setIntroDone(true)} />}
    </ThemeProvider>
  );
}

export default function RootLayout() {
  // Fonts are bundled into the app binary, so all three scripts render offline.
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold,
    NotoSansOriya_400Regular, NotoSansOriya_500Medium, NotoSansOriya_600SemiBold, NotoSansOriya_700Bold,
    NotoSansDevanagari_400Regular, NotoSansDevanagari_500Medium, NotoSansDevanagari_600SemiBold, NotoSansDevanagari_700Bold,
  });
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PrefsProvider>
          <BookingProvider>
            <Gate fontsReady={loaded || !!error} />
          </BookingProvider>
        </PrefsProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
