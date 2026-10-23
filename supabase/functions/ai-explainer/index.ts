import OpenAI from "https://deno.land/x/openai@v4.52.7/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const MAX_BODY_BYTES = 20 * 1024;
const OUTPUT_TOKEN_LIMIT = 800;
const corsHeaders = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") ?? "";
  const configuredOrigin = Deno.env.get("APP_ORIGIN")?.replace(/\/$/, "");
  const headers = corsHeaders(configuredOrigin && origin === configuredOrigin ? origin : "null");
  if (!configuredOrigin || origin !== configuredOrigin) return json({ error: "Origin is not allowed." }, 403, headers);
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, headers);

  try {
    const authorization = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !anonKey) {
      return json({ error: "Authentication is required." }, 401, headers);
    }
    const supabase = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } });
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return json({ error: "Authentication is required." }, 401, headers);

    const declaredLength = Number(req.headers.get("Content-Length") ?? 0);
    if (declaredLength > MAX_BODY_BYTES) return json({ error: "Request body exceeds 20 KB." }, 413, headers);
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (bytes.byteLength > MAX_BODY_BYTES) return json({ error: "Request body exceeds 20 KB." }, 413, headers);
    let body: Record<string, unknown>;
    try { body = JSON.parse(new TextDecoder().decode(bytes)); } catch { return json({ error: "Request body must be valid JSON." }, 400, headers); }
    const experiment = body.experiment;
    const result = body.result;
    if (!experiment || typeof experiment !== "object" || !result || typeof result !== "object") {
      return json({ error: "experiment and result are required." }, 400, headers);
    }
    const { data: allowed, error: rateError } = await supabase.rpc("consume_ai_explainer_rate_limit", { p_user_id: user.id });
    if (rateError) { console.error("Rate limit check failed", rateError.message); return json({ error: "AI service is temporarily unavailable." }, 503, headers); }
    if (!allowed) return json({ error: "Too many requests. Please wait a minute and try again." }, 429, headers);

    const experimentDetails = experiment as Record<string, unknown>;
    const safeExperiment = {
      ...experimentDetails,
      name: typeof experimentDetails.name === "string" ? experimentDetails.name.slice(0, 160) : "Physics experiment",
      description: typeof experimentDetails.description === "string" ? experimentDetails.description.slice(0, 600) : "",
    };
    const question = typeof body.question === "string" ? body.question.trim().slice(0, 2000) : "";
    const promptQuestion = question || "Explain the physics principles, behavior, and results observed in this experiment.";
    const systemPrompt = "You are an educational physics lab assistant. Be concise and structured. Use the provided experiment configuration and result as the source of truth. Never invent or modify measurements. Explain the physics concepts and formulas behind the result.";
    const userPrompt = `Answer this question about the experiment:\n\nQuestion:\n${promptQuestion}\n\nExperiment:\n${JSON.stringify(safeExperiment)}\n\nResult:\n${JSON.stringify(result)}`;
    const sarvamKey = Deno.env.get("SARVAM_API_KEY");
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!sarvamKey && !openaiKey) return json({ error: "AI provider credentials are not configured." }, 503, headers);
    let explanation = "";
    if (sarvamKey) {
      const response = await fetch("https://api.sarvam.ai/v1/chat/completions", {
        method: "POST", headers: { "Content-Type": "application/json", "api-subscription-key": sarvamKey },
        body: JSON.stringify({ model: "sarvam-105b", max_tokens: OUTPUT_TOKEN_LIMIT, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }] }),
      });
      if (!response.ok) { console.error("Sarvam provider returned", response.status); return json({ error: "AI provider request failed." }, 502, headers); }
      const data = await response.json(); explanation = data?.choices?.[0]?.message?.content?.trim() ?? "";
    } else {
      const openai = new OpenAI({ apiKey: openaiKey });
      const response = await openai.chat.completions.create({ model: "gpt-4o-mini", max_tokens: OUTPUT_TOKEN_LIMIT, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }] });
      explanation = response.choices[0]?.message?.content?.trim() ?? "";
    }
    return json({ explanation }, 200, headers);
  } catch (error) {
    console.error("AI explainer request failed", error instanceof Error ? error.message : "unknown error");
    return json({ error: "Failed to generate explanation. Please try again." }, 500, headers);
  }
});
