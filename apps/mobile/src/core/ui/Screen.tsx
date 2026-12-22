import React from "react";
import { ScrollView, View, type ScrollViewProps } from "react-native";
import { SafeAreaView, useSafeAreaInsets, type Edge } from "react-native-safe-area-context";
import { tokens } from "@modeula/ui-tokens";
import { useTheme } from "@/core/theme/ThemeProvider";
import { Gradient } from "./Gradient";

const S = tokens.spacing;
const TOP_ONLY: Edge[] = ["top"];

interface Props {
  children: React.ReactNode;
  /** Rendered above the scroll area and not scrolled (e.g. a ScreenHeader). */
  header?: React.ReactNode;
  /** Set false for screens that manage their own scrolling. */
  scroll?: boolean;
  edges?: Edge[];
  /** Remove the default padding for full-bleed content. */
  bleed?: boolean;
  scrollProps?: ScrollViewProps;
}

/**
 * Space to leave under scrolled content, so its end clears the home indicator
 * and, on a tab, the floating tab bar (which the bottom inset includes).
 */
export const useBottomSpace = () => useSafeAreaInsets().bottom + S.xl;

/** Page shell: warm canvas gradient, safe area, and a padded scroll area. */
export function Screen({ children, header, scroll = true, edges = TOP_ONLY, bleed, scrollProps }: Props) {
  const { colors } = useTheme();
  const bottomSpace = useBottomSpace();
  const padding = bleed ? undefined : { padding: S.md, paddingTop: header ? S.sm : S.md };
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg_canvas }}>
      <Gradient fill name="canvas" direction="vertical" />
      <SafeAreaView edges={edges} style={{ flex: 1 }}>
        {header}
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            {...scrollProps}
            contentContainerStyle={[{ gap: S.md, paddingBottom: bottomSpace }, padding, scrollProps?.contentContainerStyle]}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, padding]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}
