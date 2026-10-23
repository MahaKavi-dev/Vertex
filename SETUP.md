# VERTEX setup

## Run the project

1. Install Node.js and npm.
2. Copy `.env.example` to `.env` and add the Supabase project URL and anon key.
3. Run `npm install`, then `npm run dev`.

## Sandbox and AI function

Apply all SQL files in `supabase/migrations` to the Supabase project. Deploy the `ai-explainer` Edge Function with JWT verification enabled. Configure the function secrets `APP_ORIGIN` (the exact deployed app origin), `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and one AI provider key (`SARVAM_API_KEY` or `OPENAI_API_KEY`). The function limits authenticated users to 10 requests per minute and rejects request bodies over 20 KB.

Sandbox scenes use the existing `experiments` table with `experiment_type = 'sandbox'`; its configuration JSON stores the versioned `SceneDocument`. The existing owner-based row policies protect scene access. Signed-in users can save scenes and load their saved scenes from the Sandbox page.

## External verification

The archive does not contain project credentials, so live Supabase deployment, real two-account isolation checks, and browser QA require the team’s configured project and accounts.
