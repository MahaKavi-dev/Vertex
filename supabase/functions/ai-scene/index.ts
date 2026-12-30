/**
 * ai-scene Edge Function — M4 Week 3 version.
 *
 * Security & Reliability:
 *  - Verifies caller's JWT against Supabase Auth.
 *  - Per-user rate limiting (10 calls/min) via increment_ai_rate_limit RPC. Fails closed.
 *  - Enforces 20 KB maximum request body size.
 *  - Restricts CORS to the origin configured in APP_ORIGIN (or ALLOWED_ORIGIN).
 *  - Generic safe error messages returned to clients on provider failure (details logged on server).
 *  - Returns parsed scene JSON only (no executable code).
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { extractJsonObject } from "../_shared/sceneJson.ts";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const MAX_BODY_BYTES = 20_480; // 20 KB
const OUTPUT_TOKEN_LIMIT = 1200;
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX_CALLS = 10;
const MAX_PROMPT_LEN = 500;

// ---------------------------------------------------------------------------
// CORS helper
// ---------------------------------------------------------------------------
function getCorsHeaders(origin: string): Record<string, string> {
  const configuredOrigin = (Deno.env.get("APP_ORIGIN") ?? Deno.env.get("ALLOWED_ORIGIN"))?.replace(/\/$/, "");
  const isAllowed = configuredOrigin ? origin === configuredOrigin : true;
  const allowOrigin = isAllowed && origin ? origin : (configuredOrigin ?? "*");

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}


function isFiniteVector3(value: unknown): value is [number, number, number] {
  return Array.isArray(value) && value.length === 3 && value.every((part) => typeof part === "number" && Number.isFinite(part));
}

function getDefaultApiKey(environmentName: string): string | undefined {
  const rawKeys = Deno.env.get(environmentName);
  if (!rawKeys) return undefined;

  let keys: unknown;
  try {
    keys = JSON.parse(rawKeys);
  } catch (error) {
    console.error(`${environmentName} is not valid JSON:`, error);
    throw new Error(`${environmentName} must contain a JSON key map.`, { cause: error });
  }

  if (!keys || typeof keys !== "object" || Array.isArray(keys)) {
    throw new Error(`${environmentName} must contain a JSON key map.`);
  }
  const defaultKey = (keys as Record<string, unknown>).default;
  if (typeof defaultKey !== "string" || !defaultKey) {
    throw new Error(`${environmentName} must contain a non-empty default key.`);
  }
  return defaultKey;
}

function isValidSceneDocument(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const scene = value as Record<string, unknown>;
  if (scene.version !== 1 || typeof scene.gravity !== "number" || !Number.isFinite(scene.gravity) || scene.gravity < 0 || scene.gravity > 30) return false;
  if (!Array.isArray(scene.objects) || scene.objects.length > 50) return false;
  const ids = new Set<string>();
  return scene.objects.every((candidate) => {
    if (!candidate || typeof candidate !== "object") return false;
    const object = candidate as Record<string, unknown>;
    if (typeof object.id !== "string" || !object.id || ids.has(object.id)) return false;
    ids.add(object.id);
    if (!["ball", "box", "ramp", "platform", "wall"].includes(String(object.type))) return false;
    const position = object.position;
    const rotation = object.rotation;
    const size = object.size;
    const initialVelocity = object.initialVelocity;
    if (!isFiniteVector3(position) || !isFiniteVector3(rotation) || !isFiniteVector3(size) || !isFiniteVector3(initialVelocity)) return false;
    if (!size.every((part) => part > 0 && part <= 100)) return false;
    if (typeof object.mass !== "number" || !Number.isFinite(object.mass) || object.mass <= 0 || object.mass > 10_000) return false;
    if (typeof object.isStatic !== "boolean") return false;
    if (typeof object.friction !== "number" || !Number.isFinite(object.friction) || object.friction < 0 || object.friction > 2) return false;
    if (typeof object.restitution !== "number" || !Number.isFinite(object.restitution) || object.restitution < 0 || object.restitution > 1) return false;
    return typeof object.color === "string" && /^#[\da-f]{6}$/i.test(object.color);
  });
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  headers: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}

// ---------------------------------------------------------------------------
// Main Handler
// ---------------------------------------------------------------------------
Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") ?? "";
  const headers = getCorsHeaders(origin);

  // Preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405, headers);
  }

  // ── 1. Verify Origin (if APP_ORIGIN / ALLOWED_ORIGIN configured) ──────────
  const configuredOrigin = (Deno.env.get("APP_ORIGIN") ?? Deno.env.get("ALLOWED_ORIGIN"))?.replace(/\/$/, "");
  if (configuredOrigin && origin && origin !== configuredOrigin) {
    return jsonResponse({ error: "Origin is not allowed." }, 403, headers);
  }

  // ── 2. Verify JWT ─────────────────────────────────────────────────────────
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return jsonResponse({ error: "Missing or invalid Authorization header" }, 401, headers);
  }
  const jwt = authHeader.slice(7);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  let supabaseSecretKey: string | undefined;
  let supabasePublishableKey: string | undefined;
  try {
    supabaseSecretKey = getDefaultApiKey("SUPABASE_SECRET_KEYS");
    supabasePublishableKey = getDefaultApiKey("SUPABASE_PUBLISHABLE_KEYS");
  } catch (error) {
    console.error("Supabase API key configuration is invalid:", error);
    return jsonResponse({ error: "Supabase service unavailable" }, 500, headers);
  }

  if (!supabaseUrl || !supabaseSecretKey || !supabasePublishableKey) {
    console.error("Supabase environment configuration missing");
    return jsonResponse({ error: "Supabase service unavailable" }, 500, headers);
  }

  // Authenticate user with their JWT
  const userClient = createClient(supabaseUrl, supabasePublishableKey, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });

  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) {
    return jsonResponse({ error: "Unauthorized – invalid or expired token" }, 401, headers);
  }

  const userId = user.id;

  // ── 3. Check request body size ────────────────────────────────────────────
  const contentLength = req.headers.get("content-length");
  if (contentLength && parseInt(contentLength, 10) > MAX_BODY_BYTES) {
    return jsonResponse({ error: `Request body too large (max ${MAX_BODY_BYTES} bytes)` }, 413, headers);
  }

  const rawBody = await req.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: `Request body too large (max ${MAX_BODY_BYTES} bytes)` }, 413, headers);
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400, headers);
  }

  const promptText = typeof body.prompt === "string" ? body.prompt.trim().slice(0, MAX_PROMPT_LEN) : "";
  if (!promptText) {
    return jsonResponse({ error: "Prompt is required." }, 400, headers);
  }

  // ── 4. Rate limiting (fail closed) ────────────────────────────────────────
  const serviceClient = createClient(supabaseUrl, supabaseSecretKey);
  const windowStart = new Date(
    Math.floor(Date.now() / RATE_LIMIT_WINDOW_MS) * RATE_LIMIT_WINDOW_MS
  ).toISOString();

  const { data: rpcCount, error: rpcError } = await serviceClient.rpc(
    "increment_ai_rate_limit",
    { p_user_id: userId, p_window_start: windowStart }
  );

  if (rpcError || typeof rpcCount !== "number") {
    console.error("Rate limit check failed (failing closed):", rpcError);
    return jsonResponse({ error: "Rate limit verification failed. Please try again later." }, 500, headers);
  }

  const callCount = rpcCount;
  if (callCount > RATE_LIMIT_MAX_CALLS) {
    return jsonResponse(
      { error: `Rate limit exceeded. Maximum ${RATE_LIMIT_MAX_CALLS} requests per minute.` },
      429,
      headers
    );
  }

  // ── 5. AI provider query ──────────────────────────────────────────────────
  const sarvamKey = Deno.env.get("SARVAM_API_KEY");
  const openaiKey = Deno.env.get("OPENAI_API_KEY");

  if (!sarvamKey && !openaiKey) {
    console.error("No AI provider key configured (SARVAM_API_KEY or OPENAI_API_KEY)");
    return jsonResponse({ error: "AI service is currently not configured." }, 500, headers);
  }

  const systemPrompt = `You are a physics lab scene generator for VERTEX Virtual Lab.
Generate a strictly valid JSON scene document based on the user's description.
Return ONLY raw JSON, with no markdown fences, no explanatory text, and no code blocks.

Allowed schema format:
{
  "version": 1,
  "gravity": 9.81,
  "objects": [
    {
      "id": "string",
      "type": "ball" | "box" | "ramp" | "platform" | "wall",
      "position": [x, y, z],
      "rotation": [rx, ry, rz],
      "size": [sx, sy, sz],
      "mass": positive number,
      "isStatic": boolean,
      "friction": number (0 to 2),
      "restitution": number (0 to 1),
      "initialVelocity": [vx, vy, vz],
      "color": "#hexcol"
    }
  ]
}

Rules:
- type must be one of: "ball", "box", "ramp", "platform", "wall".
- size components must be > 0 and <= 100.
- mass must be > 0 and <= 10000.
- isStatic should be true for ramps, platforms, walls, or anchors.
- position coordinates should typically keep y >= 0.
- color must be a valid 6-character hex code like "#3b82f6".
- Compute starting velocity from launch angles if specified (vx = v * cos(angle), vy = v * sin(angle)).
- Output strictly JSON only.`;

  let rawAiResponse = "";

  try {
    if (sarvamKey) {
      const sarvamRes = await fetch("https://api.sarvam.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": sarvamKey,
        },
        body: JSON.stringify({
          model: "sarvam-105b",
          max_tokens: OUTPUT_TOKEN_LIMIT,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: promptText },
          ],
        }),
      });

      if (!sarvamRes.ok) {
        const errText = await sarvamRes.text();
        console.error("Sarvam AI error response:", sarvamRes.status, errText);
        throw new Error(`Sarvam AI returned error status ${sarvamRes.status}`);
      }

      const sarvamData = await sarvamRes.json();
      rawAiResponse = sarvamData?.choices?.[0]?.message?.content?.trim() ?? "";
    } else if (openaiKey) {
      const { default: OpenAI } = await import("https://deno.land/x/openai@v4.52.7/mod.ts");
      const openai = new OpenAI({ apiKey: openaiKey });
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        max_tokens: OUTPUT_TOKEN_LIMIT,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: promptText },
        ],
      });
      rawAiResponse = response.choices[0]?.message?.content?.trim() ?? "";
    }
  } catch (error) {
    console.error("AI provider execution error:", error);
    return jsonResponse({ error: "Failed to generate AI scene. Please try again later." }, 500, headers);
  }

  const jsonCandidate = extractJsonObject(rawAiResponse);
  if (!jsonCandidate) {
    console.error("AI output did not contain a JSON object.");
    return jsonResponse({ error: "AI provider did not return a JSON scene." }, 502, headers);
  }
  let sceneData: unknown;
  try {
    sceneData = JSON.parse(jsonCandidate);
  } catch {
    console.error("Failed to parse AI output as JSON.");
    return jsonResponse({ error: "AI provider returned malformed scene JSON." }, 502, headers);
  }

  if (!isValidSceneDocument(sceneData)) {
    console.error("AI provider returned a scene outside the supported SceneDocument v1 schema.");
    return jsonResponse({ error: "AI returned an invalid scene. Please try a simpler description." }, 502, headers);
  }

  return jsonResponse({ scene: sceneData }, 200, headers);
});
