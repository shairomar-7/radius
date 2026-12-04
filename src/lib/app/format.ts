// Date/number formatting for the app. Always New York time, regardless of server/browser zone.

const TZ = "America/New_York";

const dayFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "long", month: "short", day: "numeric" });
const shortFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric" });
const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
const monthYearFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "long", year: "numeric" });

/** "Saturday, Dec 5" */
export const fmtDay = (iso: string) => dayFmt.format(new Date(iso));
/** "Dec 5" */
export const fmtShort = (iso: string) => shortFmt.format(new Date(iso));
/** "7:30 PM" */
export const fmtTime = (iso: string) => timeFmt.format(new Date(iso));
/** "August 2026" */
export const fmtMonthYear = (iso: string) => monthYearFmt.format(new Date(iso));

/** "4.9" / "—" */
export function fmtRating(r: number | string | null | undefined): string {
  if (r === null || r === undefined || r === "") return "—";
  const n = Number(r);
  return Number.isFinite(n) ? n.toFixed(1) : "—";
}

/** "1 review" / "34 reviews" */
export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
