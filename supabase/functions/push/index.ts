import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

// Sends phone notifications. The database calls it (trigger `notifications_push`) with the ids of new
// rows in `notifications`; nobody else can, because it asks for the secret of its own, PUSH_SECRET,
// which stands in Vault as `push_secret`. Expo passes the messages on to Google, which brings them to
// the phones. The answer goes out at once; the sending happens after it. Never log a token or a name.

// Another address only for tests on this computer.
const EXPO = Deno.env.get("EXPO_PUSH_URL") ?? "https://exp.host/--/api/v2/push";
// The most Expo takes in one request.
const BATCH = 100;
const TRIES = 3;
const HOUR = 3600;

type Row = {
  token: string;
  notification_id: string;
  type: string;
  cubemeet_id: string;
  cubemeet_name: string;
  event_code: string | null;
  event_name: string | null;
  actor_name: string | null;
  start_date: string | null;
  place: string | null;
};
type Ticket = { status?: string; id?: string; details?: { error?: string } };
type Admin = {
  rpc: (
    name: string,
    args?: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { code?: string } | null }>;
};

async function digest(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

// Takes equally long for every wrong secret.
async function isSecret(given: string | null): Promise<boolean> {
  const secret = Deno.env.get("PUSH_SECRET");
  if (!secret || !given) return false;
  const [a, b] = await Promise.all([digest(given), digest(secret)]);
  let differs = 0;
  for (let i = 0; i < a.length; i++) differs |= a[i] ^ b[i];
  return differs === 0;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2027-01-09" is "Sat 9 Jan".
function dayOf(date: string | null): string | null {
  if (!date) return null;
  const day = new Date(date + "T00:00:00Z");
  if (Number.isNaN(day.getTime())) return null;
  return `${DAYS[day.getUTCDay()]} ${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]}`;
}

// The channels are made by the app (src/features/notifications/push.android.ts). Android shows nothing
// for a channel it does not know, so the names must stay the same.
function messageOf(row: Row) {
  const own = {
    to: row.token,
    data: {
      notificationId: row.notification_id,
      cubemeetId: row.cubemeet_id,
      eventCode: row.type === "event_ended" ? row.event_code : null,
    },
  };
  if (row.type === "cubemeet_created") {
    const about = [row.cubemeet_name, dayOf(row.start_date), row.place].filter(Boolean).join(", ");
    return {
      ...own,
      title: row.actor_name ? `${row.actor_name} made a Cubemeet` : "A new Cubemeet",
      body: `${about}. Are you in?`,
      channelId: "new-cubemeets",
      ttl: 72 * HOUR,
    };
  }
  if (row.type === "cubemeet_invitation_received") {
    return {
      ...own,
      title: `${row.actor_name ?? "Someone"} invited you`,
      body: [row.event_name, row.cubemeet_name].filter(Boolean).join(", "),
      channelId: "new-cubemeets",
      ttl: 72 * HOUR,
    };
  }
  const yours = { ...own, channelId: "your-cubemeets", priority: "high", sound: "default" };
  if (row.type === "cubemeet_started") {
    return { ...yours, title: `${row.cubemeet_name} has started`, ttl: 12 * HOUR };
  }
  return {
    ...yours,
    title: `${row.event_name ?? "An event"} has ended`,
    body: `${row.cubemeet_name}. Tap to see the rankings.`,
    ttl: 24 * HOUR,
  };
}

// Tries again when Expo is busy or out of reach. Null: it did not work.
async function ask(path: string, body: unknown): Promise<unknown> {
  for (let attempt = 1; attempt <= TRIES; attempt++) {
    let problem: string;
    try {
      const response = await fetch(EXPO + path, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
      });
      if (response.ok) return (await response.json())?.data ?? null;
      problem = String(response.status);
      await response.body?.cancel();
      if (response.status !== 429 && response.status < 500) {
        console.error("push: refused", path, problem);
        return null;
      }
    } catch (error) {
      problem = (error as Error)?.name ?? "unknown";
    }
    console.error("push: failed", path, problem, "try", attempt);
    if (attempt < TRIES) await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
  }
  return null;
}

// True for a phone that is gone. Other errors (a wrong key at Expo, for example) are only logged.
function isGone(answer: Ticket | undefined): boolean {
  if (answer?.status !== "error") return false;
  const reason = answer.details?.error ?? "unknown";
  if (reason === "DeviceNotRegistered") return true;
  console.error("push: not delivered", reason);
  return false;
}

async function call(admin: Admin, name: string, args?: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await admin.rpc(name, args);
  if (error) console.error("push: database", name, error.code ?? "unknown");
  return error ? null : data;
}

async function send(admin: Admin, ids: string[]): Promise<void> {
  const rows = ((await call(admin, "claim_push_messages", { p_ids: ids })) ?? []) as Row[];
  for (let from = 0; from < rows.length; from += BATCH) {
    const batch = rows.slice(from, from + BATCH);
    const tickets = (await ask("/send", batch.map(messageOf))) as Ticket[] | null;
    if (!Array.isArray(tickets)) continue;
    const gone = batch.filter((_, i) => isGone(tickets[i])).map((row) => row.token);
    const sent = batch.flatMap((row, i) =>
      tickets[i]?.status === "ok" && tickets[i].id ? [{ token: row.token, id: tickets[i].id }] : [],
    );
    if (gone.length > 0) await call(admin, "forget_push_devices", { p_tokens: gone });
    if (sent.length > 0) {
      await call(admin, "save_push_tickets", {
        p_tokens: sent.map(({ token }) => token),
        p_tickets: sent.map(({ id }) => id),
      });
    }
  }
}

// What became of the messages before: Expo only knows some minutes later.
async function checkEarlier(admin: Admin): Promise<void> {
  const due = ((await call(admin, "take_push_tickets")) ?? []) as {
    token: string;
    ticket_id: string;
  }[];
  if (due.length === 0) return;
  const receipts = (await ask("/getReceipts", {
    ids: due.map(({ ticket_id }) => ticket_id),
  })) as Record<string, Ticket> | null;
  if (!receipts) return;
  const gone = due.filter(({ ticket_id }) => isGone(receipts[ticket_id])).map(({ token }) => token);
  if (gone.length > 0) await call(admin, "forget_push_devices", { p_tokens: gone });
}

export default {
  fetch: withSupabase({ auth: "none" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return Response.json({ error: "method_not_allowed" }, { status: 405 });
    }
    if (!(await isSecret(req.headers.get("x-push-secret")))) {
      return Response.json({ error: "not_allowed" }, { status: 401 });
    }

    let ids: unknown;
    try {
      ids = (await req.json())?.ids;
    } catch {
      return Response.json({ error: "bad_request" }, { status: 400 });
    }
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
      return Response.json({ error: "bad_request" }, { status: 400 });
    }

    const admin = ctx.supabaseAdmin as unknown as Admin;
    // The old tickets first: sending writes new ones over them.
    EdgeRuntime.waitUntil(
      checkEarlier(admin)
        .then(() => send(admin, ids))
        .catch((error) => {
          console.error("push: unexpected error", (error as Error)?.name ?? "unknown");
        }),
    );
    return Response.json({ ok: true }, { status: 202 });
  }),
};
