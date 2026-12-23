import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

// Deletes the signed-in person's account (decisions section 5). Order matters: check the password,
// anonymize in the database, remove the stored pictures, then delete the Auth user. Every step after
// the password check is safe to repeat, so a half-finished deletion can be retried.

function json(body: unknown, status: number): Response {
  return Response.json(body, { status });
}

function serverError(step: string, detail?: unknown): Response {
  console.error(`delete-account: ${step}`, detail ?? "");
  return json({ error: "server_error" }, 500);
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

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

    const userId = ctx.userClaims?.id;
    if (!userId) return json({ error: "not_signed_in" }, 401);

    let input: { password?: unknown };
    try {
      input = await req.json();
    } catch {
      return json({ error: "bad_request" }, 400);
    }
    const password = typeof input?.password === "string" ? input.password : "";
    if (password.length < 1 || password.length > 72) return json({ error: "wrong_password" }, 403);

    const secretKey = getSecretKey();
    if (!secretKey) return serverError("secret key is not available");

    const { data: userData, error: userError } =
      await ctx.supabaseAdmin.auth.admin.getUserById(userId);
    const email = userData?.user?.email;
    if (userError || !email) return serverError("user lookup failed", userError?.status);

    // Same password check as the login function, so Auth's rate limit applies per person's IP.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: secretKey,
    };
    const forwarded = req.headers.get("x-forwarded-for");
    if (forwarded) headers["Sb-Forwarded-For"] = forwarded.split(",")[0].trim();
    const check = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers,
      body: JSON.stringify({ email, password }),
    });
    await check.body?.cancel();
    if (check.status === 429) return json({ error: "rate_limited" }, 429);
    if (check.status === 400 || check.status === 401) {
      return json({ error: "wrong_password" }, 403);
    }
    if (check.status !== 200) return serverError("password check failed", check.status);

    const { error: dataError } = await ctx.supabaseAdmin.rpc("delete_account_data", {
      p_user_id: userId,
    });
    if (dataError) {
      if (dataError.message === "owns_community" || dataError.message === "owns_cubemeet") {
        return json({ error: dataError.message }, 409);
      }
      return serverError("data step failed", dataError.code);
    }

    // Whole folders, so a retry and any older or unsent picture are covered too.
    for (const bucket of ["avatars", "feedback"]) {
      const storage = ctx.supabaseAdmin.storage.from(bucket);
      // A listing returns at most 100 files, so repeat until the folder is empty.
      for (let pass = 0; pass < 20; pass++) {
        const { data: files, error: listError } = await storage.list(userId);
        if (listError) return serverError(`${bucket} list failed`, listError.message);
        if (!files || files.length === 0) break;
        const { error: removeError } = await storage.remove(
          files.map((file: { name: string }) => `${userId}/${file.name}`),
        );
        if (removeError) return serverError(`${bucket} removal failed`, removeError.message);
      }
    }

    const { error: deleteError } = await ctx.supabaseAdmin.auth.admin.deleteUser(userId);
    if (deleteError) return serverError("auth user deletion failed", deleteError.status);

    return json({ deleted: true }, 200);
  }),
};
