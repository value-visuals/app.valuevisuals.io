import { getApiUrl } from "@/lib/getApiUrl";
import { nextChartBoundary } from "@/lib/market/chartTime";

const recent = new Map<string, { value: unknown; expires: number }>();
const inflight = new Map<string, Promise<unknown>>();

export async function fetchPublicMarketApi<T>(
  path: string,
  timeoutMs = 8_000
): Promise<T> {
  if (
    !path.startsWith("/api/market/") &&
    !path.startsWith("/api/crypto/chart") &&
    !path.startsWith("/api/metals/chart")
  ) {
    throw new Error("Invalid public market endpoint");
  }

  const chart =
    path.startsWith("/api/crypto/chart") ||
    path.startsWith("/api/metals/chart") ||
    path.startsWith("/api/market/cap/chart");

  if (!chart) {
    const response = await fetch(`${getApiUrl()}${path}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      next: { revalidate: 30 },
    });

    if (!response.ok) {
      throw new Error(`Public market API returned ${response.status}`);
    }

    return response.json() as Promise<T>;
  }

  const cached = recent.get(path);

  if (cached && cached.expires > Date.now()) {
    return cached.value as T;
  }

  const existing = inflight.get(path);

  if (existing) {
    return existing as Promise<T>;
  }

  const startedAt = Date.now();

  const work = (async () => {
    const response = await fetch(`${getApiUrl()}${path}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Public market API returned ${response.status}`);
    }

    const value = await response.json();

    if (recent.size >= 100) {
      recent.delete(recent.keys().next().value!);
    }

    recent.set(path, {
      value,
      expires: Math.min(
        Date.now() + 15_000,
        nextChartBoundary(startedAt)
      ),
    });

    return value;
  })();

  inflight.set(path, work);

  try {
    return await work as T;
  } finally {
    inflight.delete(path);
  }
}