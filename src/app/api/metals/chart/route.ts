import { NextRequest } from "next/server";
import { readBearer } from "@/lib/auth/serverBearer";
import { getApiUrl } from "@/lib/getApiUrl";
import { normalizeChartRange, getProviderRange } from "@/lib/market/chartWindow";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function buildAuthHeaders(
  req: NextRequest
): Record<string, string> | null {
  const auth = readBearer(req);

  return auth
    ? {
        accept: "application/json",
        authorization: auth,
      }
    : null;
}

const BASE_BY_METAL: Record<string, "XAU" | "XAG" | "XPT" | "XPD"> = {
  gold: "XAU",
  silver: "XAG",
  platinum: "XPT",
  palladium: "XPD",
};

export async function GET(req: NextRequest) {
  try {
    const api = getApiUrl();
    const urlIn = new URL(req.url);
    const sp = urlIn.searchParams;

    const metal = (sp.get("metal") || "").toLowerCase();

    const base = (
      sp.get("base") ||
      BASE_BY_METAL[metal] ||
      "XAU"
    ).toUpperCase();

    const currency = (sp.get("currency") || "USD").toUpperCase();

    // Normalize the frontend range. Invalid ranges become 30d.
    const range = normalizeChartRange(sp.get("range"));

    /*
     * Preserve existing trading-session behavior:
     * 1d / 2d / 3d requests use the upstream 7d range so
     * weekend requests can still retrieve Friday's data.
     */
    const providerRange = getProviderRange(range);

    const url = new URL(`${api}/api/metals/chart`);

    url.searchParams.set("symbol", `${base}/${currency}`);
    url.searchParams.set("range", providerRange);

    // Preserve optional provider-specific parameters.
    for (const key of ["interval", "outputsize", "timezone", "order"]) {
      const value = sp.get(key);

      if (value) {
        url.searchParams.set(key, value);
      }
    }

    const authHeaders = buildAuthHeaders(req);

    if (!authHeaders) {
      return Response.json(
        { error: "Firebase authentication required" },
        { status: 401 }
      );
    }

    const response = await fetch(url.toString(), {
      method: "GET",
      cache: "no-store",
      headers: authHeaders,
    });

    const body = await response.text();

    // Preserve the backend's original market data and timestamps.
    return new Response(body, {
      status: response.status,
      headers: {
        "content-type":
          response.headers.get("content-type") || "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("metals/chart proxy error:", error);

    return new Response(
      JSON.stringify({ error: "Failed to load metals chart" }),
      {
        status: 500,
        headers: {
          "content-type": "application/json",
        },
      }
    );
  }
}