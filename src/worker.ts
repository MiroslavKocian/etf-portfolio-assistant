// Use the calculator's own questions and rules to rebuild the example.
import {
  allocationQuestions,
  calculateQuestionnaireAllocation,
} from "./allocation-questionnaire.ts";
// Use the same slider limits and wording as the page.
import { describeHorizon, maximumHorizonYears } from "./allocation.ts";
// Build the model instructions from the validated example.
import {
  checkedReasons,
  createExplanationRequest,
} from "./allocation-explanation.ts";

// Each limiter counts accepted submissions for a given key within a minute.
type RequestLimit = {
  limit(options: { key: string }): Promise<{ success: boolean }>;
};

// Only the Pages deployment has these three additional bindings.
type Environment = {
  PAGES_ORIGIN?: string;
  VISITOR_LIMIT?: RequestLimit;
  SITE_LIMIT?: RequestLimit;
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

// Browsers check permission with OPTIONS before sending JSON across sites.
// The origin check alone cannot stop a program from forging a request.
export default {
  async fetch(request: Request, env: Environment) {
    if (new URL(request.url).pathname !== "/api/explain") {
      return new Response("Unknown address", { status: 404 });
    }
    const origin = env.PAGES_ORIGIN;
    if (origin && request.headers.get("origin") !== origin) {
      return new Response("Origin denied", { status: 403 });
    }
    if (!origin) return explain(request, env);

    // Keep permission on errors too, so the page can show a sample immediately.
    const response = request.method === "OPTIONS"
      ? new Response(null, { status: 204 })
      : await explain(request, env);
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Methods", "POST");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type");
    response.headers.set("Vary", "Origin");
    return response;
  },
};

// Some replies wrap JSON in a code block. For a single topic the sentence
// alone is unambiguous. Never guess which topic a paragraph belongs to.
function readReasons(content: string, keys: string[]) {
  const text = content.trim().replace(
    /^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i,
    "$1",
  );
  if (keys.length === 1 && /^[A-Z]/.test(text)) {
    return { [keys[0]]: text };
  }
  const parsed: unknown = JSON.parse(text);
  if (keys.length === 1 && typeof parsed === "string") {
    return { [keys[0]]: parsed };
  }
  // Accept a single descriptive heading only when it has one possible match.
  if (keys.length === 1 && parsed && typeof parsed === "object") {
    const entries = Object.entries(parsed);
    if (
      entries.length === 1 &&
      /^(reason|explanation|timeHorizon|time_horizon)$/i.test(entries[0][0])
    ) return { [keys[0]]: entries[0][1] };
  }
  return parsed;
}

// Both servers validate the example before making one model request.
async function explain(request: Request, env: Environment) {
  if (request.method !== "POST") {
    return new Response("Use POST", { status: 405 });
  }
  const mediaType = request.headers.get("content-type")?.split(";")[0];
  if (mediaType?.trim().toLowerCase() !== "application/json") {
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

  // Recalculate all percentages here. The browser only supplies choices.
  const { years, answers } = example;
  const { instructions, details } = createExplanationRequest({
    horizonLabel: describeHorizon(years),
    answers,
    result: calculateQuestionnaireAllocation(years, answers),
  });

  try {
    // Check the visitor first to keep repeated clicks out of the site count.
    if (env.PAGES_ORIGIN) {
      const key = request.headers.get("CF-Connecting-IP") || "unknown";
      if (!env.VISITOR_LIMIT || !env.SITE_LIMIT) {
        throw new Error("Missing public request limits");
      }
      const visitor = await env.VISITOR_LIMIT.limit({ key });
      if (
        !visitor.success ||
        !(await env.SITE_LIMIT.limit({ key: "all" })).success
      ) {
        return new Response("Request limit reached", { status: 429 });
      }
    }
    // Send one short request. Cloudflare supplies access through Wrangler.
    const reply = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
      messages: [
        { role: "system", content: instructions },
        { role: "user", content: JSON.stringify(details) },
      ],
      max_completion_tokens: 400,
      chat_template_kwargs: { enable_thinking: false },
    });
    // Reject empty replies and common invented-history claims.
    const content = reply.choices[0]?.message.content?.trim();
    const keys = Object.keys(details.topics);
    const reasons = checkedReasons(
      readReasons(content ?? "", keys),
      keys,
      (topic, rule) => console.warn("Rejected AI sentence", { topic, rule }),
    );
    if (!reasons) throw new Error("Invalid explanation");
    return Response.json({ reasons });
  } catch (error) {
    console.error(
      "Explanation failed",
      error instanceof SyntaxError ? "Invalid model JSON" : error,
    );
    return new Response("Explanation unavailable", { status: 503 });
  }
}
