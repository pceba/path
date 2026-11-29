import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/session";

// Next 16 renamed the `middleware` file convention to `proxy` (same behaviour, Node.js runtime).
export function proxy(request: NextRequest) {
  return updateSession(request);
}

// Only account routes run auth logic; public content never touches Supabase.
export const config = { matcher: ["/cuenta/:path*"] };
