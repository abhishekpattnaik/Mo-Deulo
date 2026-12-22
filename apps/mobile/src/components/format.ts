import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { formatTime } from "./formatTime";

/** ₹501 / ₹5,100 from paise. Whole rupees only show decimals when needed. */
export function formatMoney(paise: number): string {
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2 })}`;
}

/** Localised dates built from the translated weekday/month names. */
export function useDateFormat() {
  const { t } = useTranslation();
  const weekdays = t("weekdays", { returnObjects: true }) as string[];
  const short = t("weekdaysShort", { returnObjects: true }) as string[];
  const months = t("months", { returnObjects: true }) as string[];
  const full = useCallback(
    (d: Date) => `${weekdays[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`,
    [weekdays, months],
  );
  const dateTime = useCallback(
    (iso: string) => { const d = new Date(iso); return `${short[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} · ${formatTime(iso)}`; },
    [short, months],
  );
  return { full, dateTime, short, months };
}
