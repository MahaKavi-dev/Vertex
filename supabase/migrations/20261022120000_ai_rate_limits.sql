-- Migration: ai_rate_limits
-- Purpose: Per-user rate limiting for the ai-explainer Edge Function.
-- Each row tracks how many calls a user made in a given 1-minute window.

CREATE TABLE IF NOT EXISTS public.ai_rate_limits (
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  window_start timestamptz NOT NULL,
  call_count  integer     NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, window_start)
);

-- Only the authenticated user may read / write their own rows.
ALTER TABLE public.ai_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own rate limit records"
  ON public.ai_rate_limits
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow the service-role (Edge Function) to insert/update on behalf of any user.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_rate_limits TO service_role;

-- Atomic rate-limit increment helper function for the ai-explainer Edge Function
CREATE OR REPLACE FUNCTION public.increment_ai_rate_limit(
  p_user_id uuid,
  p_window_start timestamptz
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count integer;
BEGIN
  INSERT INTO public.ai_rate_limits (user_id, window_start, call_count)
  VALUES (p_user_id, p_window_start, 1)
  ON CONFLICT (user_id, window_start)
  DO UPDATE SET call_count = ai_rate_limits.call_count + 1
  RETURNING call_count INTO v_count;

  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_ai_rate_limit(uuid, timestamptz) TO service_role;
