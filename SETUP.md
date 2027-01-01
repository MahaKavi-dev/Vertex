# VERTEX setup

## Run the project

1. Install Node.js and npm.
2. Copy `.env.example` to `.env` and add the Supabase project URL and anon key.
3. Run `npm install`, then `npm run dev`.

Vite reads these values when it starts. Restart the dev server after changing
`.env`; login will show a configuration error rather than redirecting to a
placeholder Supabase project when either value is missing.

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
- AI provider key: `SARVAM_API_KEY` or `OPENAI_API_KEY`.

Hosted Edge Functions receive `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEYS`, and
`SUPABASE_SECRET_KEYS` from Supabase. The functions use the publishable key to
validate the caller's JWT and the secret key for the server-side rate-limit RPC.
Do not create a `SUPABASE_SERVICE_ROLE_KEY` secret; it is the deprecated legacy
key. Never expose `SUPABASE_SECRET_KEYS` or any `sb_secret_...` key in browser
code, frontend `.env` files, logs, or source control.

Both Edge Functions:
1. Enforce strict JWT authentication against Supabase Auth.
2. Limit calls to 10 requests per user per minute (fails closed if rate-limit checking encounters an error).
3. Reject request bodies exceeding 20 KB.
4. Restrict CORS to `APP_ORIGIN` (or `ALLOWED_ORIGIN`).
5. Return safe generic error messages if the upstream provider fails.

Sandbox scenes use the existing `experiments` table with `experiment_type = 'sandbox'`. The configuration JSON stores versioned `SceneDocument` (v1 and v2 with joints). Owner-based RLS policies guarantee tenant isolation.

## Supabase Verification Status (M4)

**Verified on: 2026-12-30** against the staging project
`pmkmckdndhpuyoomgzus`. No credentials or personal account data are recorded here.

- All five migrations are applied and match the remote migration history.
- `ai-explainer` and `ai-scene` are deployed with JWT verification enabled.
- Unauthenticated POST requests to both functions returned HTTP 401.
- The 11th `ai-explainer` request in a one-minute window returned HTTP 429.
- Authenticated requests from `http://localhost:5173` to both functions returned
  HTTP 200 with the expected CORS origin.
- With two staging test accounts, account A received no rows when querying
  account B's profile, experiment, or run.
- Temporary experiment and run records used for the isolation check were deleted.
- The staging CORS origin is `http://localhost:5173`; the `SARVAM_API_KEY` is
  configured as a Supabase secret and is not stored in the repository.
