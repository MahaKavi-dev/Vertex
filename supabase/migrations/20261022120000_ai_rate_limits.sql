-- Migration: ai_rate_limits
-- Purpose: Per-user rate limiting for the ai-explainer Edge Function.
-- Each row tracks how many calls a user made in a given 1-minute window.

CREATE TABLE IF NOT EXISTS public.ai_rate_limits (
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  window_start timestamptz NOT NULL,
  call_count  integer     NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, window_start)
);

-- RLS is enabled; no user policies are granted so users cannot manipulate counters.
-- The service role bypasses RLS and executes server-side operations securely.
ALTER TABLE public.ai_rate_limits ENABLE ROW LEVEL SECURITY;

-- Allow the service-role (Edge Function) to insert/update on behalf of any user.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_rate_limits TO service_role;

-- Atomic rate-limit increment helper function for Edge Functions
CREATE OR REPLACE FUNCTION public.increment_ai_rate_limit(
  p_user_id uuid,
  p_window_start timestamptz
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
BEGIN
  INSERT INTO public.ai_rate_limits (user_id, window_start, call_count)
  VALUES (p_user_id, p_window_start, 1)
  ON CONFLICT (user_id, window_start)
  DO UPDATE SET call_count = public.ai_rate_limits.call_count + 1
  RETURNING call_count INTO v_count;

  RETURN v_count;
END;
$$;

-- Revoke execute from public, anon, and authenticated users to prevent tampering
REVOKE ALL ON FUNCTION public.increment_ai_rate_limit(uuid, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_ai_rate_limit(uuid, timestamptz) TO service_role;
