import { readBearer } from "@/lib/auth/serverBearer";
import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/getApiUrl";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;
export const runtime = "nodejs";

async function getAuthHeader(req: Request) {
  return readBearer(req);
}

export async function POST(req: NextRequest) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const auth = await getAuthHeader(req);

  if (!auth) {
    return NextResponse.json(
      { error: "Firebase authentication required" },
      { status: 401 }
    );
  }

  headers.authorization = auth;

  const body = await req.text();

  const upstream = await fetch(
    `${getApiUrl()}/api/user/profile`,
    {
      method: "POST",
      headers,
      body,
      cache: "no-store",
    }
  );

  const text = await upstream.text();

  return new NextResponse(text, {
    status: upstream.status,
    headers: {
      "Content-Type":
        upstream.headers.get("Content-Type") ||
        "application/json",
    },
  });
}