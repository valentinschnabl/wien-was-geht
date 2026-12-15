/**
 * Calendar logic in Vienna time, independent of the machine's timezone.
 *
 * The server (Vercel, UTC) and every visitor's browser must agree on what
 * "today", "tomorrow", "all-day" and "20:00" mean, otherwise the server HTML
 * and the first browser render differ (React hydration error) and visitors
 * outside Austria see wrong days and times.
 */
export const VIENNA_TZ = "Europe/Vienna";

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: VIENNA_TZ,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  second: "numeric",
  hourCycle: "h23",
});

export interface ViennaParts {
  year: number;
  month: number; // 1–12
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function viennaParts(date: Date): ViennaParts {
  const get = (type: string) =>
    Number(partsFormatter.formatToParts(date).find((p) => p.type === type)?.value ?? 0);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

/** Vienna's UTC offset (ms) at the given instant: +1h in winter, +2h in summer. */
function viennaOffsetMs(date: Date): number {
  const p = viennaParts(date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** The instant of a Vienna wall-clock time (handles DST). */
function fromViennaWallClock(year: number, month: number, day: number, h: number, m: number, s: number, ms: number): Date {
  const guess = Date.UTC(year, month - 1, day, h, m, s, ms);
  const first = guess - viennaOffsetMs(new Date(guess));
  // Second pass corrects guesses that land on the other side of a DST switch
  return new Date(guess - viennaOffsetMs(new Date(first)));
}

/** 00:00:00.000 in Vienna on the day of `date`, shifted by `offsetDays`. */
export function viennaDayStart(date: Date, offsetDays = 0): Date {
  const p = viennaParts(date);
  const day = new Date(Date.UTC(p.year, p.month - 1, p.day + offsetDays));
  return fromViennaWallClock(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), 0, 0, 0, 0);
}

/** 23:59:59.999 in Vienna on the day of `date`, shifted by `offsetDays`. */
export function viennaDayEnd(date: Date, offsetDays = 0): Date {
  return new Date(viennaDayStart(date, offsetDays + 1).getTime() - 1);
}

export function isSameViennaDay(a: Date, b: Date): boolean {
  const pa = viennaParts(a);
  const pb = viennaParts(b);
  return pa.year === pb.year && pa.month === pb.month && pa.day === pb.day;
}

/** Starts at 00:00 Vienna and ends at 23:59 (or has no end): an all-day listing. */
export function isViennaAllDay(start: Date, end: Date | null): boolean {
  const s = viennaParts(start);
  if (s.hour !== 0 || s.minute !== 0) return false;
  if (!end) return true;
  const e = viennaParts(end);
  return e.hour === 23 && e.minute === 59;
}

export function formatViennaTime(date: Date, locale: string): string {
  return date.toLocaleTimeString(locale, {
    timeZone: VIENNA_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatViennaDate(date: Date, locale: string, withYear: boolean): string {
  return date.toLocaleDateString(locale, {
    timeZone: VIENNA_TZ,
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" as const } : {}),
  });
}

/** "15. Dez. 2026, 20:00 – 23:00", "15. Dez. 2026" (all-day) or "12. Dez. – 18. Jan. 2027". */
export function formatEventDateRange(
  startStr: string | null | undefined,
  endStr: string | null | undefined,
  lang: "de" | "en"
): string {
  if (!startStr) return "";

  const start = new Date(startStr);
  const end = endStr ? new Date(endStr) : null;
  const locale = lang === "de" ? "de-AT" : "en-US";

  if (!end || isSameViennaDay(start, end)) {
    const dateFormatted = formatViennaDate(start, locale, true);
    if (!end) {
      return `${dateFormatted}, ${formatViennaTime(start, locale)}`;
    }
    if (isViennaAllDay(start, end)) {
      return dateFormatted;
    }
    return `${dateFormatted}, ${formatViennaTime(start, locale)} – ${formatViennaTime(end, locale)}`;
  }

  // Multi-day event
  const sameYear = viennaParts(start).year === viennaParts(end).year;
  return `${formatViennaDate(start, locale, !sameYear)} – ${formatViennaDate(end, locale, true)}`;
}
