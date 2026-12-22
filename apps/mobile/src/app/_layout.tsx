import "@/core/i18n";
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
import React, { useCallback, useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { isFeatureEnabled } from "@/config";
import { PrefsProvider, usePrefs } from "@/core/prefs/PrefsProvider";
import { ThemeProvider } from "@/core/theme/ThemeProvider";
import { StartupAnimation } from "@/features/startup";
import { featureProviders, luckyColourSource } from "@/registry";

void SplashScreen.preventAutoHideAsync();

const STACK_OPTIONS = { headerShown: false } as const;
const ROOT_STYLE = { flex: 1 } as const;

/** Nests every enabled feature's provider, so the shell never names a feature's state. */
function FeatureProviders({ children }: { children: React.ReactNode }) {
  return featureProviders.reduceRight<React.ReactNode>((acc, Provider) => <Provider>{acc}</Provider>, children);
}

function Gate({ fontsReady }: { fontsReady: boolean }) {
  const { hydrated } = usePrefs();
  const ready = fontsReady && hydrated;
  useEffect(() => { if (ready) void SplashScreen.hideAsync(); }, [ready]);
  // Played once per cold start; the app renders underneath so it is ready when the intro fades out.
  const [introDone, setIntroDone] = useState(!isFeatureEnabled("startupAnimation"));
  const endIntro = useCallback(() => setIntroDone(true), []);
  if (!ready) return null;
  return (
    <ThemeProvider luckyColourSource={luckyColourSource}>
      <FeatureProviders>
        <StatusBar style="dark" />
        <Stack screenOptions={STACK_OPTIONS} />
        {!introDone && <StartupAnimation onDone={endIntro} />}
      </FeatureProviders>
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
    <GestureHandlerRootView style={ROOT_STYLE}>
      <SafeAreaProvider>
        <PrefsProvider>
          <Gate fontsReady={loaded || !!error} />
        </PrefsProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
