/**
 * Returns true when request headers indicate a browser or Next.js router prefetch
 * so metrics counters ignore speculative fetches.
 */
export function isPrefetch(headers: Pick<Headers, "get" | "has">): boolean {
  const purpose = headers.get("purpose")?.toLowerCase() ?? "";
  const secPurpose = headers.get("sec-purpose")?.toLowerCase() ?? "";
  return (
    purpose.includes("prefetch") ||
    secPurpose.includes("prefetch") ||
    headers.has("next-router-prefetch")
  );
}
