import OpenAI from "https://deno.land/x/openai@v4.52.7/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response("Method not allowed", {
        status: 405,
        headers: corsHeaders,
      });
    }

    const sarvamKey = Deno.env.get("SARVAM_API_KEY");
    const openaiKey = Deno.env.get("OPENAI_API_KEY");

    if (!sarvamKey && !openaiKey) {
      return new Response(
        JSON.stringify({
          error: "Neither SARVAM_API_KEY nor OPENAI_API_KEY is configured in Supabase function secrets.",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const body = await req.json();

    const { question, experiment, result } = body;

    if (!experiment || !result) {
      return new Response(
        JSON.stringify({
          error: "Invalid request. experiment and result are required.",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const promptQuestion =
      typeof question === "string" && question.trim().length > 0
        ? question.trim()
        : "Explain the physics principles, behavior, and results observed in this experiment.";

    const systemPrompt =
      "You are an educational physics lab assistant. Be concise and structured. " +
      "Use the provided experiment configuration and result as the source of truth. " +
      "Never invent, modify, or assume measurements, values, or experimental results. " +
      "Do not override the provided physics calculations. " +
      "Clearly explain the physics concepts, formulas, and observations behind the provided result.";

    const userPrompt = `Answer this question about the experiment:

Question:
${promptQuestion}

Experiment:
${JSON.stringify(experiment)}

Result:
${JSON.stringify(result)}`;

    let explanation = "";

    if (sarvamKey) {
      const sarvamRes = await fetch("https://api.sarvam.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": sarvamKey,
        },
        body: JSON.stringify({
          model: "sarvam-105b",
          max_tokens: 4096,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!sarvamRes.ok) {
        const errText = await sarvamRes.text();
        console.error("Sarvam AI error response:", sarvamRes.status, errText);
        throw new Error(`Sarvam AI error (${sarvamRes.status}): ${errText}`);
      }

      const sarvamData = await sarvamRes.json();
      explanation = sarvamData?.choices?.[0]?.message?.content?.trim() ?? "";
    } else if (openaiKey) {
      const openai = new OpenAI({ apiKey: openaiKey });
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      });
      explanation = response.choices[0]?.message?.content?.trim() ?? "";
    }

    return new Response(JSON.stringify({ explanation }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("AI explainer error:", error);

    const errorMessage =
      error instanceof Error ? error.message : "Failed to generate explanation. Please try again.";

    return new Response(
      JSON.stringify({
        error: errorMessage,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

