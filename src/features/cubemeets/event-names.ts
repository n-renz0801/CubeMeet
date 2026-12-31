import { supabase } from "@/lib/supabase";

export type EventName = { code: string; name: string };

// The catalog hardly ever changes, and several parts of a page need it at once.
const GOOD_FOR_MS = 10 * 60_000;
let reading: { at: number; result: Promise<EventName[] | null> } | null = null;

async function read(): Promise<EventName[] | null> {
  const { data, error } = await supabase
    .from("event_catalog")
    .select("code, name")
    .order("sort_order");
  return error ? null : data;
}

// Every event, also the ones no longer offered, in catalog order. Null when it can't be read; then the next
// one who asks tries again.
export function fetchEventNames(): Promise<EventName[] | null> {
  if (reading !== null && Date.now() - reading.at < GOOD_FOR_MS) return reading.result;
  const mine = { at: Date.now(), result: read().catch(() => null) };
  reading = mine;
  void mine.result.then((events) => {
    if ((events === null || events.length === 0) && reading === mine) reading = null;
  });
  return mine.result;
}
