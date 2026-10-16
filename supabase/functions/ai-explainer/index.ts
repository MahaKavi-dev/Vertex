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

    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: "OPENAI_API_KEY is not configured in Supabase function secrets.",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const openai = new OpenAI({ apiKey });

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

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are an educational physics lab assistant. " +
            "Use the provided experiment configuration and result as the source of truth. " +
            "Never invent, modify, or assume measurements, values, or experimental results. " +
            "Do not override the provided physics calculations. " +
            "You may explain the physics concepts behind the provided result, " +
            "but clearly distinguish explanation from calculated data. " +
            "If the provided experiment data or result is missing or insufficient, " +
            "clearly state that there is not enough information to answer.",
        },
        {
          role: "user",
          content: `Answer this question about the experiment:

Question:
${promptQuestion}

Experiment:
${JSON.stringify(experiment)}

Result:
${JSON.stringify(result)}`,
        },
      ],
    });

    const explanation =
      response.choices[0]?.message?.content ?? "";

    return new Response(JSON.stringify({ explanation }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("AI explainer error:", error);

    return new Response(
      JSON.stringify({
        error: "Failed to generate explanation. Please try again.",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

