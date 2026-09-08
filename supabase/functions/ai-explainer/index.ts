import OpenAI from "https://deno.land/x/openai@v4.52.7/mod.ts";

const openai = new OpenAI({
  apiKey: Deno.env.get("OPENAI_API_KEY"),
});

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    const { experiment, result } = await req.json();

    if (!experiment || !result) {
      return new Response(
        JSON.stringify({ error: "experiment and result are required" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are an educational physics lab assistant. Explain experiment results clearly and simply.",
        },
        {
          role: "user",
          content: `Explain this experiment and its result:

Experiment:
${JSON.stringify(experiment)}

Result:
${JSON.stringify(result)}`,
        },
      ],
    });

    const explanation = response.choices[0]?.message?.content ?? "";

    return new Response(JSON.stringify({ explanation }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error(error);

    return new Response(
      JSON.stringify({ error: "Failed to generate explanation" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
});
