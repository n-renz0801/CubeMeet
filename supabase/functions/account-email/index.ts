import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import nodemailer from "npm:nodemailer@10.6.1";

// Called by the app in two situations (the optional `kind` field, default "signup_existing"):
// - signup_existing: right after a sign-up attempt. If a confirmed, non-deleted account already
//   uses the address, the owner gets "someone tried to sign up with your email".
// - forgot_username: from the "Find your username" screen. If such an account exists, its owner
//   gets the username.
// Either way: at most one email per address and kind per hour. The answer is ALWAYS the same
// {ok: true} after the same minimum time, and the email is sent in the background, so the caller
// cannot tell whether an account exists. Never log the address.

const KINDS = ["signup_existing", "forgot_username"] as const;
type Kind = (typeof KINDS)[number];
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

function buildMessage(kind: Kind, username: string) {
  const safe = escapeHtml(username);
  const wrap = (paragraphs: string[]) =>
    `<div style="font-family: Arial, Helvetica, sans-serif; font-size: 16px; line-height: 1.5; color: #111827;">\n${paragraphs
      .map((p) => `<p>${p}</p>`)
      .join("\n")}\n</div>`;

  if (kind === "forgot_username") {
    const subject = "Your CubeMeet username";
    const text = [
      "Hi,",
      "",
      "Someone asked for the username of the CubeMeet account that uses this email address.",
      `Your username is @${username}.`,
      "",
      "Log in with your username or email. If you also forgot your password, tap \u201CNeed help logging in?\u201D on the log-in screen to reset it.",
      "",
      "If it wasn\u2019t you, you can ignore this email. Nothing changed on your account.",
      "",
      "CubeMeet",
    ].join("\n");
    const html = wrap([
      "Hi,",
      `Someone asked for the username of the CubeMeet account that uses this email address. Your username is <strong>@${safe}</strong>.`,
      "Log in with your username or email. If you also forgot your password, tap \u201CNeed help logging in?\u201D on the log-in screen to reset it.",
      "If it wasn\u2019t you, you can ignore this email. Nothing changed on your account.",
      "CubeMeet",
    ]);
    return { subject, text, html };
  }

  const subject = "Someone tried to sign up with your CubeMeet email";
  const text = [
    "Hi,",
    "",
    "Someone just tried to create a CubeMeet account with this email address.",
    `You already have an account: your username is @${username}.`,
    "",
    "If it was you, you don\u2019t need a new account. Log in with your username or email, or tap \u201CNeed help logging in?\u201D on the log-in screen to reset your password.",
    "",
    "If it wasn\u2019t you, you can ignore this email. Nothing changed on your account.",
    "",
    "CubeMeet",
  ].join("\n");
  const html = wrap([
    "Hi,",
    `Someone just tried to create a CubeMeet account with this email address. You already have an account: your username is <strong>@${safe}</strong>.`,
    "If it was you, you don\u2019t need a new account. Log in with your username or email, or tap \u201CNeed help logging in?\u201D on the log-in screen to reset your password.",
    "If it wasn\u2019t you, you can ignore this email. Nothing changed on your account.",
    "CubeMeet",
  ]);
  return { subject, text, html };
}

async function sendAccountEmail(kind: Kind, to: string, username: string): Promise<void> {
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
    const message = buildMessage(kind, username);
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

    let input: { email?: unknown; kind?: unknown };
    try {
      input = await req.json();
    } catch {
      return Response.json({ error: "bad_request" }, { status: 400 });
    }
    const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
    if (email.length < 3 || email.length > 254 || !email.includes("@")) {
      return Response.json({ error: "bad_request" }, { status: 400 });
    }
    const kind: Kind | undefined =
      input.kind === undefined ? "signup_existing" : KINDS.find((k) => k === input.kind);
    if (!kind) {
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
          { p_email_hash: await sha256Hex(email), p_kind: kind },
        );
        if (claimError) {
          console.error("account-email: claim failed", claimError.code);
        } else if (claimed === true) {
          EdgeRuntime.waitUntil(sendAccountEmail(kind, email, username));
        }
      }
    } catch (error) {
      console.error("account-email: unexpected error", (error as Error)?.name ?? "unknown");
    }

    return await respondAfterDelay(startedAt);
  }),
};
