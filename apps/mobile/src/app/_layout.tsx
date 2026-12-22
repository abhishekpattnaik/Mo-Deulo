import "@/core/i18n";
import {
  NotoSansDevanagari_400Regular, NotoSansDevanagari_500Medium, NotoSansDevanagari_600SemiBold, NotoSansDevanagari_700Bold,
} from "@expo-google-fonts/noto-sans-devanagari";
import {
  NotoSansOriya_400Regular, NotoSansOriya_500Medium, NotoSansOriya_600SemiBold, NotoSansOriya_700Bold,
} from "@expo-google-fonts/noto-sans-oriya";
import { PlayfairDisplay_700Bold } from "@expo-google-fonts/playfair-display";
import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { API, DEFAULTS, isFeatureEnabled } from "@/config";
import { syncCatalog } from "@/core/catalog";
import { PrefsProvider, usePrefs } from "@/core/prefs/PrefsProvider";
import { ThemeProvider } from "@/core/theme/ThemeProvider";
import { StartupAnimation } from "@/features/startup";
import { featureProviders, luckyColourSource, overlays, syncFeatures, useLuckyColourVersion } from "@/registry";

void SplashScreen.preventAutoHideAsync();

const STACK_OPTIONS = { headerShown: false } as const;
const ROOT_STYLE = { flex: 1 } as const;

/** Nests every enabled feature's provider, so the shell never names a feature's state. */
function FeatureProviders({ children }: { children: React.ReactNode }) {
  return featureProviders.reduceRight<React.ReactNode>((acc, Provider) => <Provider>{acc}</Provider>, children);
}

/**
 * Keeps server data fresh: on start, when the city changes, and when the app
 * returns to the foreground after a while. Screens already show bundled or
 * saved data, so nothing waits on this.
 */
function useDataSync(ready: boolean, cityId: string) {
  const lastSync = useRef(0);
  useEffect(() => {
    if (!ready) return;
    const run = async () => {
      lastSync.current = Date.now();
      await syncCatalog(); // temples first: other datasets are fetched per temple
      // Also loads each feature's saved on-device data, so it runs with or without a server.
      await syncFeatures({ cityId });
    };
    void run();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && API.enabled && Date.now() - lastSync.current > API.staleAfterMs) void run();
    });
    return () => subscription.remove();
  }, [ready, cityId]);
}

function Gate({ fontsReady }: { fontsReady: boolean }) {
  const { hydrated, cityId } = usePrefs();
  const luckyColourVersion = useLuckyColourVersion();
  const ready = fontsReady && hydrated;
  useDataSync(ready, cityId ?? DEFAULTS.cityId);
  useEffect(() => { if (ready) void SplashScreen.hideAsync(); }, [ready]);
  // Played once per cold start; the app renders underneath so it is ready when the intro fades out.
  const [introDone, setIntroDone] = useState(!isFeatureEnabled("startupAnimation"));
  const endIntro = useCallback(() => setIntroDone(true), []);
  if (!ready) return null;
  return (
    <ThemeProvider luckyColourSource={luckyColourSource} luckyColourVersion={luckyColourVersion}>
      <FeatureProviders>
        <StatusBar style="dark" />
        <Stack screenOptions={STACK_OPTIONS} />
        {overlays.map((Overlay, i) => <Overlay key={i} />)}
        {!introDone && <StartupAnimation onDone={endIntro} />}
      </FeatureProviders>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  // Fonts are bundled into the app binary, so all three scripts render offline.
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold,
    PlayfairDisplay_700Bold,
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
