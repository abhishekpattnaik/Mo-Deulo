import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { FORMAT } from "@/config";

/** ₹501 / ₹5,100 from paise. Decimals appear only when needed. */
export function formatMoney(paise: number): string {
  const rupees = paise / FORMAT.paisePerRupee;
  return `${FORMAT.currencySymbol}${rupees.toLocaleString(FORMAT.numberLocale, {
    minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
  })}`;
}

/** "7:00 pm" style clock time from an ISO timestamp. */
export const formatTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleTimeString(FORMAT.numberLocale, { hour: "numeric", minute: "2-digit" }) : "";

/** Local calendar-day key (YYYY-MM-DD) for a Date. */
export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** "YYYY-MM-DD" -> local Date (avoids the UTC shift of new Date(string)). */
export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Localised dates built from the translated weekday and month names. Stable until the language changes. */
export function useDateFormat() {
  const { t, i18n } = useTranslation();
  return useMemo(() => {
    const weekdays = t("weekdays", { returnObjects: true }) as string[];
    const short = t("weekdaysShort", { returnObjects: true }) as string[];
    const months = t("months", { returnObjects: true }) as string[];
    return {
      weekdays, short, months,
      full: (d: Date) => `${weekdays[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`,
      dateTime: (iso: string) => {
        const d = new Date(iso);
        return `${short[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} · ${formatTime(iso)}`;
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, i18n.language]);
}

/** 1248 -> "1,248". */
export const formatCount = (n: number) => n.toLocaleString(FORMAT.numberLocale);

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR, WEEK = 7 * DAY;

/**
 * How long ago something happened, the short way a feed shows it: "now",
 * "5m", "3h", "2d", then the date. The units come from the translations.
 */
export function useRelativeTime() {
  const { t, i18n } = useTranslation();
  return useMemo(() => {
    const months = t("months", { returnObjects: true }) as string[];
    return (iso: string): string => {
      const then = new Date(iso);
      const ago = Date.now() - then.getTime();
      if (ago < MINUTE) return t("time.now");
      if (ago < HOUR) return t("time.minutes", { count: Math.floor(ago / MINUTE) });
      if (ago < DAY) return t("time.hours", { count: Math.floor(ago / HOUR) });
      if (ago < WEEK) return t("time.days", { count: Math.floor(ago / DAY) });
      return `${then.getDate()} ${months[then.getMonth()]}`;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, i18n.language]);
}
