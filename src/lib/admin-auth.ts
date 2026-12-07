import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

import { getSupabaseAdminClient } from "@/lib/supabase/server";

const otpCookie = "portfolio_admin_challenge";
const sessionCookie = "portfolio_admin_session";
const otpLifetime = 10 * 60;
const sessionLifetime = 30 * 24 * 60 * 60;

type AdminSession = { email: string; expiresAt: number };

function readSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  return secret && secret.length >= 32 ? secret : null;
}

export function hasAdminSessionSecret() {
  return readSecret() !== null;
}

export function isAdminEmail(email: string) {
  return Boolean(email) && (process.env.ADMIN_EMAILS ?? "").split(",")
    .some((allowed) => allowed.trim().toLowerCase() === email.toLowerCase());
}

function getSecret() {
  const secret = readSecret();
  if (!secret) throw new Error("Admin sign-in is unavailable.");
  return secret;
}

function sign(payload: string, secret: string, purpose: string) {
  return createHmac("sha256", secret).update(`${purpose}\0${payload}`).digest("base64url");
}

function encode(value: unknown, purpose: string) {
  const payload = Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${payload}.${sign(payload, getSecret(), purpose)}`;
}

function decodeSigned<T>(value: string | undefined, purpose: string): T | null {
  const secret = readSecret();
  if (!value || !secret) return null;
  const [payload, signature, extra] = value.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(payload, secret, purpose));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

function hashCode(email: string, id: string, code: string) {
  return sign(JSON.stringify([email.toLowerCase(), id, code]), getSecret(), "portfolio-otp");
}

function cookieOptions(maxAge: number) {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/admin", maxAge };
}

export function createOtpCode() {
  return String(randomInt(100000, 1000000));
}

export async function setAdminOtpChallenge(email: string, code: string) {
  const id = randomUUID();
  const digest = hashCode(email, id, code);
  const supabase = getSupabaseAdminClient();
  if (!supabase) throw new Error("Admin sign-in is unavailable.");
  const { error } = await supabase.rpc("create_portfolio_otp", { p_id: id, p_digest: digest });
  if (error) throw new Error("Admin sign-in is unavailable.");

  (await cookies()).set(otpCookie, encode(id, otpCookie), cookieOptions(otpLifetime));
}

export async function verifyAdminOtpChallenge(email: string, code: string) {
  const cookieStore = await cookies();
  const id = decodeSigned<string>(cookieStore.get(otpCookie)?.value, otpCookie);
  if (!id) return { ok: false as const, message: "Request a fresh code first." };

  const supabase = getSupabaseAdminClient();
  if (!supabase) throw new Error("Admin sign-in is unavailable.");
  const { data, error } = await supabase.rpc("consume_portfolio_otp", { p_id: id, p_digest: hashCode(email, id, code) });
  if (error) throw new Error("Admin sign-in is unavailable.");
  if (data !== true) return { ok: false as const, message: "That code is incorrect, expired, or out of attempts." };

  const session: AdminSession = { email, expiresAt: Date.now() + sessionLifetime * 1000 };
  cookieStore.set(otpCookie, "", cookieOptions(0));
  cookieStore.set(sessionCookie, encode(session, sessionCookie), cookieOptions(sessionLifetime));
  return { ok: true as const };
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const session = decodeSigned<AdminSession>(cookieStore.get(sessionCookie)?.value, sessionCookie);
  if (!session || Date.now() > session.expiresAt || !isAdminEmail(session.email)) return null;
  return session;
}

export async function requireAdminSession() {
  const session = await getAdminSession();
  if (!session) throw new Error("Your admin session expired. Sign in again.");
  return session;
}

export async function clearAdminAuthCookies() {
  const cookieStore = await cookies();
  cookieStore.set(otpCookie, "", cookieOptions(0));
  cookieStore.set(sessionCookie, "", cookieOptions(0));
}
