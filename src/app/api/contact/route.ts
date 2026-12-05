import { NextResponse } from "next/server";

import { sendContactNotification } from "@/lib/email/provider";
import { verifyTurnstile } from "@/lib/security/turnstile";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

function trimField(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const name = trimField(payload?.name);
  const email = trimField(payload?.email);
  const subject = trimField(payload?.subject);
  const message = trimField(payload?.message);

  if (!name || !email.includes("@") || !subject || message.length < 10) {
    return NextResponse.json({ error: "Invalid contact payload." }, { status: 400 });
  }

  const verification = await verifyTurnstile(payload?.["cf-turnstile-response"], "contact");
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

  const { error } = await supabase.from("contact_messages").insert({
    name,
    email,
    subject,
    message,
    status: "new",
    source: "portfolio",
  });

  if (error) {
    return NextResponse.json({ error: "Could not save message." }, { status: 500 });
  }

  const emailResult = await sendContactNotification({ name, email, subject, message });

  return NextResponse.json({ ok: true, email: emailResult.status });
}
