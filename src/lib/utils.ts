import { TZDate } from "@date-fns/tz";
import { clsx, type ClassValue } from "clsx";
import { format, formatRelative as formatRelativeTo, startOfMonth } from "date-fns";
import { enGB, type Locale } from "date-fns/locale";
import { twMerge } from "tailwind-merge";

const timeZone = "Europe/Tallinn";

export function cn(...inputs: Array<ClassValue>) {
  return twMerge(clsx(inputs));
}

export function formatDateTime(value: Date | string): string {
  return format(new TZDate(toDate(value), timeZone), "d. MMM yyyy HH:mm", { locale: enGB });
}

export function formatDate(value: Date | string): string {
  return format(new TZDate(toDate(value), timeZone), "d. MMM yyyy", { locale: enGB });
}

const relativeLocale: Locale = {
  ...enGB,
  formatRelative: (token, ...rest) =>
    token === "other" ? "d. MMM yyyy" : enGB.formatRelative(token, ...rest),
};

export function formatRelative(value: Date | string): string {
  return formatRelativeTo(new TZDate(toDate(value), timeZone), TZDate.tz(timeZone), {
    locale: relativeLocale,
  });
}

export function startOfMonthInTallinn(now: Date = new Date()): Date {
  return startOfMonth(new TZDate(now, timeZone));
}

export const countOf = (count: number, word: string): string =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

function toDate(value: Date | string): Date {
  return typeof value === "string" ? new Date(value) : value;
}
