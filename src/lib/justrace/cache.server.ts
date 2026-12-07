import { supabaseAdmin } from "@/integrations/supabase/client.server";

const KEY = "league";

export async function readCache<T>(): Promise<{ data: T; fetchedAt: string } | null> {
  const { data, error } = await supabaseAdmin.from("league_cache").select("data, fetched_at").eq("id", KEY).maybeSingle();
  if (error) { console.error("league cache read failed", error.message); return null; }
  return data ? { data: data.data as T, fetchedAt: data.fetched_at } : null;
}

export async function writeCache(value: unknown, fetchedAt: string) {
  const { error } = await supabaseAdmin.from("league_cache")
    .upsert({ id: KEY, data: value as never, fetched_at: fetchedAt });
  if (error) console.error("league cache write failed", error.message);
}
