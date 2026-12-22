import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BOOKING } from "@/config";
import { AppText } from "@/core/ui";

const pad = (n: number) => String(Math.max(0, n)).padStart(2, "0");

/**
 * Ticking "slot held for mm:ss" line. It owns its own timer, so only this
 * line re-renders each second, not the whole checkout screen.
 */
export const HoldCountdown = React.memo(function HoldCountdown({ reservedAt, onExpire }: { reservedAt: number; onExpire: () => void }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(Date.now());
  const msLeft = reservedAt + BOOKING.holdMs - now;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), BOOKING.countdownTickMs);
    return () => clearInterval(id);
  }, []);

  useEffect(() => { if (msLeft <= 0) onExpire(); }, [msLeft, onExpire]);

  if (msLeft <= 0) return null;
  const time = `${pad(Math.floor(msLeft / 60_000))}:${pad(Math.floor((msLeft % 60_000) / 1000))}`;
  return (
    <AppText variant="caption" tone="secondary" style={{ textAlign: "center", fontVariant: ["tabular-nums"] }}>
      {t("booking.checkout.holdTimer", { time })}
    </AppText>
  );
});
