import React from "react";
import { View } from "react-native";
import { tokens } from "@modeula/ui-tokens";
import { APP } from "@/config";
import { AppText } from "./AppText";
import { Logo } from "./Logo";

const LOGO_SIZE = 24;

/** Official receipt and share-card footer. The text is the same in every language. */
export const BrandFooter = React.memo(function BrandFooter({ withLogo }: { withLogo?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tokens.spacing.sm }}>
      {withLogo && <Logo size={LOGO_SIZE} />}
      <AppText variant="caption" tone="muted" script="en">
        {APP.footerLatin} (<AppText variant="caption" tone="muted" script="or">{APP.footerOdia}</AppText>)
      </AppText>
    </View>
  );
});
