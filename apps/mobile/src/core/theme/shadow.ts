import { tokens, type ShadowName } from "@modeula/ui-tokens";

/** Cross-platform shadow from a token (iOS shadow props plus Android elevation). */
export function shadow(name: ShadowName) {
  const s = tokens.shadow[name];
  return {
    shadowColor: s.color,
    shadowOpacity: s.opacity,
    shadowRadius: s.radius,
    shadowOffset: { width: 0, height: s.offsetY },
    elevation: s.elevation,
  };
}
