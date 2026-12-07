import { createHmac, randomInt } from "node:crypto";
import { isIP } from "node:net";

import type { getSupabaseAdminClient } from "@/lib/supabase/server";

type AdminClient = NonNullable<ReturnType<typeof getSupabaseAdminClient>>;

export function requestClientKey(headers: Headers) {
  if (process.env.VERCEL !== "1") return "local";
  const address = headers.get("x-vercel-forwarded-for")?.trim();
  return address && isIP(address) ? address : "unknown";
}

export async function allowPortfolioRequest(
  supabase: AdminClient,
  scope: string,
  key: string,
  limit: number,
  windowSeconds: number,
) {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return "unavailable" as const;
  const bucket = createHmac("sha256", secret)
    .update(JSON.stringify([process.env.VERCEL_ENV ?? "local", scope, key]))
    .digest("hex");
  const { data, error } = await supabase.rpc("allow_portfolio_request", {
    p_key: bucket,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error || typeof data !== "boolean") return "unavailable" as const;
  // Keep short-lived buckets bounded without a scheduled job.
  if (randomInt(64) === 0) await supabase.rpc("purge_portfolio_rate_limits");
  return data ? "allowed" as const : "limited" as const;
}
