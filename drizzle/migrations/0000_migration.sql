CREATE TABLE public.league_cache (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.league_cache TO service_role;
ALTER TABLE public.league_cache ENABLE ROW LEVEL SECURITY;