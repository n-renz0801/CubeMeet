import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

const GENERIC_MESSAGE = "Invalid username/email or password.";
const DUMMY_EMAIL = "no-such-user@invalid.example";

function json(body: unknown, status: number): Response {
  return Response.json(body, { status });
}

function invalidCredentials(): Response {
  return json({ error: "invalid_credentials", message: GENERIC_MESSAGE }, 401);
}

const MIN_FAILURE_MS = 500;

// Every failed login takes at least MIN_FAILURE_MS, so response time does not reveal
// whether a username or email exists.
async function failAfterDelay(startedAt: number): Promise<Response> {
  const remaining = MIN_FAILURE_MS - (performance.now() - startedAt);
  if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
  return invalidCredentials();
}

function getSecretKey(): string | null {
  const plural = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (plural) {
    try {
      const keys = JSON.parse(plural);
      if (typeof keys?.default === "string") return keys.default;
    } catch {
      // fall through to the single-key variable
    }
  }
  return Deno.env.get("SUPABASE_SECRET_KEY") ?? null;
}

async function passwordLogin(
  email: string,
  password: string,
  secretKey: string,
  clientIp: string | null,
) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: secretKey,
  };
  if (clientIp) headers["Sb-Forwarded-For"] = clientIp;

  const res = await fetch(
    `${Deno.env.get("SUPABASE_URL")}/auth/v1/token?grant_type=password`,
    { method: "POST", headers, body: JSON.stringify({ email, password }) },
  );
  let body: Record<string, unknown> | null = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

export default {
  fetch: withSupabase({ auth: "publishable" }, async (req, ctx) => {
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    const startedAt = performance.now();

    let input: { identifier?: unknown; password?: unknown };
    try {
      input = await req.json();
    } catch {
      return json({ error: "bad_request" }, 400);
    }

    const identifier = typeof input.identifier === "string" ? input.identifier.trim() : "";
    const password = typeof input.password === "string" ? input.password : "";
    if (
      identifier.length < 1 || identifier.length > 254 ||
      password.length < 1 || password.length > 72
    ) {
      return await failAfterDelay(startedAt);
    }

    const secretKey = getSecretKey();
    if (!secretKey) {
      console.error("login: secret key is not available");
      return json({ error: "server_error" }, 500);
    }

    const forwarded = req.headers.get("x-forwarded-for");
    const clientIp = forwarded ? forwarded.split(",")[0].trim() : null;

    let email: string | null = null;
    if (identifier.includes("@")) {
      email = identifier.toLowerCase();
    } else {
      const { data: profile, error } = await ctx.supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("username", identifier.toLowerCase())
        .is("deleted_at", null)
        .maybeSingle();
      if (error) {
        console.error("login: profile lookup failed", error.code);
        return json({ error: "server_error" }, 500);
      }
      if (profile) {
        const { data: userData, error: userError } =
          await ctx.supabaseAdmin.auth.admin.getUserById(profile.id as string);
        if (userError) {
          console.error("login: user lookup failed", userError.status);
          return json({ error: "server_error" }, 500);
        }
        email = userData.user?.email ?? null;
      }
    }

    if (!email) {
      // Unknown username: do the same work as a real attempt, then answer the same way.
      await passwordLogin(DUMMY_EMAIL, password, secretKey, clientIp);
      return await failAfterDelay(startedAt);
    }

    const result = await passwordLogin(email, password, secretKey, clientIp);
    const code = typeof result.body?.error_code === "string" ? result.body.error_code : null;

    if (result.status === 200 && result.body) {
      const b = result.body;
      return json(
        {
          session: {
            access_token: b.access_token,
            refresh_token: b.refresh_token,
            expires_in: b.expires_in,
            expires_at: b.expires_at,
            token_type: b.token_type,
          },
        },
        200,
      );
    }
    if (result.status === 429 || code === "over_request_rate_limit") {
      return json({ error: "rate_limited", message: "Too many attempts. Try again in a few minutes." }, 429);
    }
    if (code === "email_not_confirmed") {
      // Reached only after Auth accepted the password, so the email may be returned to this person.
      return json({ error: "email_not_confirmed", message: "Please verify your email address before logging in.", email }, 403);
    }
    if (result.status === 400 || result.status === 401 || code === "invalid_credentials") {
      return await failAfterDelay(startedAt);
    }
    console.error("login: unexpected auth response", result.status, code);
    return json({ error: "server_error" }, 502);
  }),
};