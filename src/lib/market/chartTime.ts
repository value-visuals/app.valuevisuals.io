export const CHART_REFRESH_MS = 300_000;

export function nextChartBoundary(now = Date.now()): number {
  return now + CHART_REFRESH_MS - (now % CHART_REFRESH_MS);
}

export function parseChartTimestamp(value: unknown): number {
  if (value instanceof Date) return value.getTime();

  if (typeof value === "string") {
    const raw = value.trim();

    if (!raw) return NaN;

    if (/^-?\d+(?:\.\d+)?$/.test(raw)) {
      return parseChartTimestamp(Number(raw));
    }

    const utc = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(raw)
      ? `${raw.replace(" ", "T")}Z`
      : raw;

    return Date.parse(utc);
  }

  if (typeof value !== "number" || !Number.isFinite(value)) {
    return NaN;
  }

  return Math.abs(value) < 100_000_000_000
    ? value * 1000
    : value;
}

function format(
  value: unknown,
  options: Intl.DateTimeFormatOptions,
  timeZone?: string
): string {
  const timestamp = parseChartTimestamp(value);

  if (!Number.isFinite(new Date(timestamp).getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(undefined, {
    ...options,
    timeZone,
  }).format(timestamp);
}

export function formatChartTimestamp(
  value: unknown,
  timeZone?: string
): string {
  return format(value, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }, timeZone);
}

export function formatChartAxis(
  value: unknown,
  days: number,
  timeZone?: string
): string {
  return format(value, days <= 1
    ? {
        hour: "numeric",
        minute: "2-digit",
      }
    : days <= 3
      ? {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }
      : {
          month: "short",
          day: "numeric",
        },
    timeZone
  );
}

export function formatDisplayDate(
  value: unknown,
  timeZone?: string
): string {
  const dateOnly =
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.trim());

  return format(value, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }, dateOnly ? "UTC" : timeZone);
}