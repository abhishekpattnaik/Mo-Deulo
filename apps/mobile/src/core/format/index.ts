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
