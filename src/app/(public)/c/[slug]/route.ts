import { after, NextResponse, type NextRequest } from "next/server";
import { bumpMetric } from "@/lib/metrics/bump";
import { campaignTarget } from "@/lib/metrics/campaigns";

function isPrefetch(request: NextRequest): boolean {
  const purpose = request.headers.get("purpose")?.toLowerCase() ?? "";
  const secPurpose = request.headers.get("sec-purpose")?.toLowerCase() ?? "";
  return (
    purpose.includes("prefetch") ||
    secPurpose.includes("prefetch") ||
    request.headers.has("next-router-prefetch")
  );
}

function redirectResponse(request: NextRequest, target: string): NextResponse {
  const response = NextResponse.redirect(new URL(target, request.url), 307);
  response.headers.set("cache-control", "no-store");
  return response;
}

function notFoundResponse(): NextResponse {
  return new NextResponse(null, {
    status: 404,
    headers: { "cache-control": "no-store" },
  });
}

export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const target = campaignTarget(slug);

  if (!target) {
    return notFoundResponse();
  }

  if (!isPrefetch(request)) {
    after(async () => {
      await bumpMetric(`campaign:${slug}`);
    });
  }

  return redirectResponse(request, target);
}

export async function HEAD(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const target = campaignTarget(slug);

  if (!target) {
    return notFoundResponse();
  }

  return redirectResponse(request, target);
}
