import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import nodemailer from "npm:nodemailer@10.6.1";

// Called by the app right after a sign-up attempt. If a confirmed, non-deleted account already
// uses the address, the owner gets one email ("someone tried to sign up with your email"),
// at most once per hour per address. The answer is ALWAYS the same {ok: true} after the same
// minimum time, and the email is sent in the background, so the caller cannot tell whether an
// account exists. Never log the address.

const KIND = "signup_existing";
const MIN_RESPONSE_MS = 600;

function ok(): Response {
  return Response.json({ ok: true }, { status: 200 });
}

async function respondAfterDelay(startedAt: number): Promise<Response> {
  const remaining = MIN_RESPONSE_MS - (performance.now() - startedAt);
  if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
  return ok();
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildMessage(username: string) {
  const subject = "Someone tried to sign up with your CubeMeet email";
  const text = [
    "Hi,",
    "",
    "Someone just tried to create a CubeMeet account with this email address.",
    `You already have an account: your username is @${username}.`,
    "",
    "If it was you, you don’t need a new account. Log in with your username or email, or tap “Need help logging in?” on the log-in screen to reset your password.",
    "",
    "If it wasn’t you, you can ignore this email. Nothing changed on your account.",
    "",
    "CubeMeet",
  ].join("\n");
  const safe = escapeHtml(username);
  const html = `<div style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; line-height: 1.5; color: #111827;">
<p>Hi,</p>
<p>Someone just tried to create a CubeMeet account with this email address. You already have an account: your username is <strong>@${safe}</strong>.</p>
<p>If it was you, you don’t need a new account. Log in with your username or email, or tap “Need help logging in?” on the log-in screen to reset your password.</p>
<p>If it wasn’t you, you can ignore this email. Nothing changed on your account.</p>
<p>CubeMeet</p>
</div>`;
  return { subject, text, html };
}

async function sendExistingAccountEmail(to: string, username: string): Promise<void> {
  const user = Deno.env.get("SMTP_USER");
  const pass = Deno.env.get("SMTP_PASS");
  const host = Deno.env.get("SMTP_HOST") ?? "smtp.gmail.com";
  const port = Number(Deno.env.get("SMTP_PORT") ?? "465");
  const secure = (Deno.env.get("SMTP_SECURE") ?? (port === 465 ? "true" : "false")) === "true";
  if (!user || !pass) {
    console.error("account-email: SMTP_USER or SMTP_PASS is not set, no email sent");
    return;
  }
  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    const message = buildMessage(username);
    await transporter.sendMail({
      from: `"CubeMeet" <${Deno.env.get("SMTP_FROM") ?? user}>`,
      to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  } catch (error) {
    // Log only the error kind: the message can contain the address.
    const code = (error as { code?: string })?.code ?? (error as Error)?.name ?? "unknown";
    console.error("account-email: send failed", code);
  }
}

export default {
  fetch: withSupabase({ auth: "publishable" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return Response.json({ error: "method_not_allowed" }, { status: 405 });
    }
    const startedAt = performance.now();

    let input: { email?: unknown };
    try {
      input = await req.json();
    } catch {
      return Response.json({ error: "bad_request" }, { status: 400 });
    }
    const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
    if (email.length < 3 || email.length > 254 || !email.includes("@")) {
      return Response.json({ error: "bad_request" }, { status: 400 });
    }

    try {
      const { data: username, error } = await ctx.supabaseAdmin.rpc("account_for_email", {
        p_email: email,
      });
      if (error) {
        console.error("account-email: lookup failed", error.code);
      } else if (typeof username === "string" && username.length > 0) {
        const { data: claimed, error: claimError } = await ctx.supabaseAdmin.rpc(
          "claim_account_email",
          { p_email_hash: await sha256Hex(email), p_kind: KIND },
        );
        if (claimError) {
          console.error("account-email: claim failed", claimError.code);
        } else if (claimed === true) {
          EdgeRuntime.waitUntil(sendExistingAccountEmail(email, username));
        }
      }
    } catch (error) {
      console.error("account-email: unexpected error", (error as Error)?.name ?? "unknown");
    }

    return await respondAfterDelay(startedAt);
  }),
};
