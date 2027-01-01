import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/getApiUrl";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);

    if (
      !body ||
      typeof body.email !== "string" ||
      body.email.length > 254 ||
      typeof body.turnstileToken !== "string" ||
      body.turnstileToken.length > 2048
    ) {
      return NextResponse.json(
        {
          error: "Valid email and verification are required",
        },
        {
          status: 400,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const upstream = await fetch(
      `${getApiUrl()}/api/auth/validate/signin`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: body.email,
          turnstileToken: body.turnstileToken,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      }
    );

    return new NextResponse(await upstream.text(), {
      status: upstream.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      {
        error: "Human verification is temporarily unavailable",
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}