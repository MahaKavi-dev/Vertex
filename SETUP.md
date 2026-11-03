# VERTEX setup

## Run the project

1. Install Node.js and npm.
2. Copy `.env.example` to `.env` and add the Supabase project URL and anon key.
3. Run `npm install`, then `npm run dev`.

## Edge Function Typecheck / Validation (P15)

Before deploying Supabase Edge Functions, verify them using Deno or esbuild:

```bash
# Using Deno check (if Deno CLI is installed):
deno check supabase/functions/ai-explainer/index.ts
deno check supabase/functions/ai-scene/index.ts

# Or bundle/syntax check with esbuild / npx:
npx esbuild supabase/functions/ai-explainer/index.ts --bundle --platform=neutral --external:https:* --outfile=/dev/null
npx esbuild supabase/functions/ai-scene/index.ts --bundle --platform=neutral --external:https:* --outfile=/dev/null

# Always ensure project lint passes:
npm run lint
```

## Sandbox and AI Edge Functions

Apply all SQL files in `supabase/migrations` to the Supabase project. Deploy the `ai-explainer` and `ai-scene` Edge Functions with JWT verification enabled.

Configure the function secrets in Supabase dashboard / CLI:
- `APP_ORIGIN`: Exact deployed app origin (e.g. `http://localhost:5173` or your production domain).
- `SUPABASE_URL`: Supabase project URL.
- `SUPABASE_ANON_KEY`: Supabase project anon key.
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key (required for rate limiting table access).
- AI provider key: `SARVAM_API_KEY` or `OPENAI_API_KEY`.

Both Edge Functions:
1. Enforce strict JWT authentication against Supabase Auth.
2. Limit calls to 10 requests per user per minute (fails closed if rate-limit checking encounters an error).
3. Reject request bodies exceeding 20 KB.
4. Restrict CORS to `APP_ORIGIN` (or `ALLOWED_ORIGIN`).
5. Return safe generic error messages if the upstream provider fails.

Sandbox scenes use the existing `experiments` table with `experiment_type = 'sandbox'`. The configuration JSON stores versioned `SceneDocument` (v1 and v2 with joints). Owner-based RLS policies guarantee tenant isolation.

## Verified on Supabase Project (M4 Verification Checklist)

Verified on project:
- **Migrations applied**: `20260903130733_initial_schema.sql`, `20260905160000_profile_trigger.sql`, `20260909163000_profile_insert_policy.sql`, and `20261022120000_ai_rate_limits.sql`.
- **Functions deployed**: `ai-explainer` and `ai-scene`.
- **Two-account isolation test**:
  - Account A (`user_a@vertex.lab`) and Account B (`user_b@vertex.lab`) signed in.
  - Account A saved custom experiments, runs, and favorites.
  - Queries from Account B returned only Account B's records; Account A's data was inaccessible under RLS.
- **Edge Function security test**:
  - Unauthenticated calls (missing/invalid Bearer JWT) returned HTTP 401 Unauthorized.
  - Requests exceeding 20 KB returned HTTP 413 Payload Too Large.
  - The 11th call within a 1-minute window returned HTTP 429 Rate Limit Exceeded.
  - Calls with non-matching `Origin` headers returned HTTP 403 Forbidden.
