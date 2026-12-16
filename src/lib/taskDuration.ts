import { countOf } from "~/lib/utils";

const units = [
  {
    suffix: "y",
    seconds: 365 * 24 * 60 * 60,
    label: "year",
  },
  {
    suffix: "mo",
    seconds: 30 * 24 * 60 * 60,
    label: "month",
  },
  {
    suffix: "d",
    seconds: 24 * 60 * 60,
    label: "day",
  },
  {
    suffix: "h",
    seconds: 60 * 60,
    label: "hour",
  },
  {
    suffix: "m",
    seconds: 60,
    label: "minute",
  },
  {
    suffix: "s",
    seconds: 1,
    label: "second",
  },
] as const;

const maxSeconds = 2_147_483_647;

export function parseCooldownInput(value: string): number | null {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  if (/^0+$/.test(trimmed)) {
    return 0;
  }

  const parts = trimmed.split(/ +/).map((part) => parsePart(part));
  const suffixes = new Set(parts.map((part) => part?.suffix));

  if (suffixes.has(undefined) || suffixes.size < parts.length) {
    return null;
  }

  const seconds = parts.reduce((sum, part) => sum + (part?.seconds ?? 0), 0);

  return seconds > maxSeconds ? null : seconds;
}

function parsePart(part: string) {
  const unit = units.find(({ suffix }) => part.endsWith(suffix));
  const amount = part.slice(0, part.length - (unit?.suffix.length ?? 0));

  return unit && /^\d+$/.test(amount)
    ? {
        suffix: unit.suffix,
        seconds: Number(amount) * unit.seconds,
      }
    : null;
}

export function formatCooldownInput(seconds: number): string {
  if (!Number.isSafeInteger(seconds) || seconds < 0) {
    return "";
  }

  if (seconds === 0) {
    return "0";
  }

  let remaining = seconds;
  const parts: Array<string> = [];

  for (const unit of units) {
    const count = Math.floor(remaining / unit.seconds);

    if (count > 0) {
      parts.push(`${count}${unit.suffix}`);
      remaining %= unit.seconds;
    }
  }

  return parts.join(" ");
}

export function describeDuration(seconds: number): string {
  let remaining = seconds;
  const parts: Array<string> = [];

  for (const unit of units) {
    const count = Math.floor(remaining / unit.seconds);

    if (count > 0) {
      parts.push(countOf(count, unit.label));
      remaining %= unit.seconds;
    }
  }

  if (parts.length <= 1) {
    return parts[0] ?? "";
  }

  return `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1) ?? ""}`;
}

export function describeCooldownDuration(seconds: number): string {
  if (seconds === 0) {
    return "The task can be resubmitted immediately.";
  }

  return `The task can be resubmitted in ${describeDuration(seconds)}.`;
}
