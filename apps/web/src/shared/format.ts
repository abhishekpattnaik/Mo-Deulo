import { FORMAT } from "@/config";

/** ₹501 / ₹5,100 from paise. */
export function formatMoney(paise: number): string {
  const rupees = paise / FORMAT.paisePerRupee;
  const [whole, fraction] = rupees.toFixed(Number.isInteger(rupees) ? 0 : 2).split(".");
  // Indian grouping (12,34,567), done by hand for the same server/browser reason as the dates below.
  const grouped = whole.length > 3
    ? `${whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${whole.slice(-3)}`
    : whole;
  return `${FORMAT.currencySymbol}${grouped}${fraction ? `.${fraction}` : ""}`;
}

// Dates are formatted by hand, in India time, instead of with Intl: the server and
// the browser ship different locale data, and any difference breaks hydration.
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** A Date whose UTC fields read as India time. */
const ist = (iso: string) => new Date(new Date(iso).getTime() + FORMAT.timeZoneOffsetMs);

export function formatTime(iso: string): string {
  const d = ist(iso);
  const h = d.getUTCHours();
  return `${h % 12 === 0 ? 12 : h % 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** A timestamp as the value of a date-and-time input, in India time ("2026-12-23T06:00"). */
export const toInputTime = (iso: string) => ist(iso).toISOString().slice(0, 16);
/** The reverse: what was typed into a date-and-time input, read as India time. */
export const fromInputTime = (value: string) => `${value}:00${FORMAT.timeZoneSuffix}`;

/** "6:30 PM" from a "18:30" clock time. */
export function formatClock(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "Wednesday, 23 December 2026" from "2026-12-23". */
export function formatDay(isoDate: string): string {
  const d = ist(`${isoDate}T00:00:00${FORMAT.timeZoneSuffix}`);
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "23 Dec, 7:00 PM" */
export function formatDateTime(iso: string): string {
  const d = ist(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}, ${formatTime(iso)}`;
}
