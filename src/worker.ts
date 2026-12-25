// Use the calculator's own questions and rules to rebuild the example.
import {
  allocationQuestions,
  calculateQuestionnaireAllocation,
} from "./allocation-questionnaire.ts";
// Use the same slider limits and wording as the page.
import { describeHorizon, maximumHorizonYears } from "./allocation.ts";
// Prepare the writing instructions here so visitors cannot replace them.
import { createExplanationRequest } from "./allocation-explanation.ts";

// Wrangler provides AI through the name in wrangler.jsonc.
// Only the first completed message is needed for the explanation.
type Environment = {
  AI: {
    run(model: string, input: {
      messages: { role: string; content: string }[];
      max_completion_tokens: number;
      chat_template_kwargs: { enable_thinking: boolean };
    }): Promise<{ choices: { message: { content: string } }[] }>;
  };
};

// Accept only whole slider positions and choices listed in the questionnaire.
function readExample(data: unknown) {
  if (!data || typeof data !== "object" || !("years" in data)) return null;
  const years = data.years;
  if (
    typeof years !== "number" || !Number.isInteger(years) ||
    years < 0 || years > maximumHorizonYears
  ) return null;

  // Copy only known answers. A blank choice leaves the question unanswered.
  if (!("answers" in data)) return null;
  const answers: Record<string, string> = {};
  const choices = data.answers;
  if (!choices || typeof choices !== "object" || Array.isArray(choices)) {
    return null;
  }
  for (const [id, value] of Object.entries(choices)) {
    const question = allocationQuestions.find((item) => item.id === id);
    if (!question) return null;
    if (value === "") continue;
    if (!question.options.some((option) => option.value === value)) return null;
    answers[id] = value;
  }
  return { years, answers };
}

// Cloudflare calls `fetch` once for each request to the local Worker.
export default {
  async fetch(request: Request, env: Environment) {
    if (new URL(request.url).pathname !== "/api/explain") {
      return new Response("Unknown address", { status: 404 });
    }
    // Require a deliberate submission of answers before using the AI allowance.
    if (request.method !== "POST") {
      return new Response("Use POST", { status: 405 });
    }
    if (request.headers.get("content-type") !== "application/json") {
      return new Response("Expected JSON", { status: 415 });
    }

    // Reject unreadable or invalid answers before contacting Cloudflare.
    let data: unknown;
    try {
      data = await request.json();
    } catch (error) {
      console.error("Could not read the calculator request", error);
      return new Response("Invalid JSON", { status: 400 });
    }
    const example = readExample(data);
    if (!example) {
      return new Response("Invalid calculator answers", { status: 400 });
    }

    // Reuse the page's rules so the model only explains the calculated numbers.
    const { years, answers } = example;
    const { instructions, details } = createExplanationRequest({
      horizonLabel: describeHorizon(years),
      answers,
      result: calculateQuestionnaireAllocation(years, answers),
    });

    try {
      // Send one short request. Cloudflare supplies access through Wrangler.
      const reply = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
        messages: [
          { role: "system", content: instructions },
          { role: "user", content: JSON.stringify(details) },
        ],
        max_completion_tokens: 350,
        chat_template_kwargs: { enable_thinking: false },
      });
      // Return only the paragraph. An empty reply triggers the sample instead.
      const paragraph = reply.choices[0]?.message.content?.trim();
      if (!paragraph) throw new Error("Missing explanation text");
      return Response.json({ explanation: paragraph });
    } catch (error) {
      console.error("Workers AI could not explain the result", error);
      return new Response("Explanation unavailable", { status: 503 });
    }
  },
};
