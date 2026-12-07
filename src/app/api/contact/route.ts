import { NextResponse } from "next/server";

import { sendContactNotification } from "@/lib/email/provider";
import { parseContactInput, readContactBody } from "@/lib/security/contact-input";
import { allowPortfolioRequest, requestClientKey } from "@/lib/security/request-limits";
import { verifyTurnstile } from "@/lib/security/turnstile";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await readContactBody(request);
  if ("status" in body) {
    return NextResponse.json({ error: body.status === 413 ? "Message is too large." : "Invalid contact payload." }, { status: body.status });
  }
  const fields = parseContactInput(body.payload);
  if (!fields) return NextResponse.json({ error: "Check the email address and field lengths." }, { status: 400 });

  const token = (body.payload as Record<string, unknown>)["cf-turnstile-response"];
  const verification = await verifyTurnstile(token, "contact");
  if (verification !== "verified") {
    const unavailable = verification === "unavailable";
    return NextResponse.json({
      error: unavailable
        ? "Security check unavailable. Please try again later."
        : "Security check failed. Please try again.",
    }, { status: unavailable ? 503 : 403 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "Contact form unavailable." }, { status: 503 });
  }

  const limit = await allowPortfolioRequest(supabase, "contact-ip", requestClientKey(request.headers), 5, 900);
  const total = limit === "allowed" ? await allowPortfolioRequest(supabase, "contact-total", "all", 30, 3600) : limit;
  if (total === "unavailable") return NextResponse.json({ error: "Contact form unavailable." }, { status: 503 });
  if (total === "limited") {
    return NextResponse.json({ error: "Too many messages. Please try again later." }, { status: 429, headers: { "Retry-After": limit === "limited" ? "900" : "3600" } });
  }

  const { error } = await supabase.from("contact_messages").insert({
    ...fields,
    status: "new",
    source: "portfolio",
  });

  if (error) {
    return NextResponse.json({ error: "Could not save message." }, { status: 500 });
  }

  await sendContactNotification(fields);
  return NextResponse.json({ ok: true });
}
