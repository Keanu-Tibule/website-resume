type TurnstileAction = "contact" | "admin_otp";

export async function verifyTurnstile(token: unknown, action: TurnstileAction) {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const hostnames = (process.env.TURNSTILE_HOSTNAMES ?? "")
    .split(",")
    .map((hostname) => hostname.trim().toLowerCase())
    .filter(Boolean);

  if (!secret || hostnames.length === 0) {
    return "unavailable";
  }

  if (typeof token !== "string" || !token || token.length > 2048) {
    return "invalid";
  }

  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return "unavailable";
    }

    const result = await response.json();
    if (
      result?.success === true &&
      result.action === action &&
      typeof result.hostname === "string" &&
      hostnames.includes(result.hostname.toLowerCase())
    ) {
      return "verified";
    }

    return "invalid";
  } catch {
    return "unavailable";
  }
}
