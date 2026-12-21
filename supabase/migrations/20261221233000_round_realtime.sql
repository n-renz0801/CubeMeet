-- Live round results (Phase 8 slice 8c): Realtime only watches tables that are in the
-- supabase_realtime publication. The select policies on both tables still limit what arrives.
alter publication supabase_realtime add table public.cubemeet_solves;
alter publication supabase_realtime add table public.cubemeet_round_entries;
