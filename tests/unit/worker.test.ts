// Node's checks compare the local Worker's reply with the expected example.
import { deepStrictEqual, equal } from "node:assert/strict";
// Call the same request handler Wrangler uses, with a simulated model reply.
import worker from "../../src/worker.ts";

// Build a local request without opening a network connection.
function submit(body: string, mediaType = "application/json") {
  return new Request("http://127.0.0.1:8787/api/explain", {
    method: "POST",
    headers: { "Content-Type": mediaType },
    body,
  });
}

const reasons = {
  horizon: "A drop near the deadline leaves less time to recover.",
  goal: "A fixed expense may leave little time for a rebound.",
  risk: "Smaller swings can make a downturn easier to tolerate.",
  bonds: "Higher interest rates can lower the price of existing bonds.",
};

Deno.test("sends the four-year result to AI once and returns generated prose", async () => {
  // Use the example from the page. Extra text must stay out of the model input.
  const answers = {
    goal: "fixed-date",
    experience: "no-downturn",
    risk: "unsure",
  };
  const request = submit(
    JSON.stringify({ years: 4, answers, extra: "private" }),
    "application/json; charset=utf-8",
  );
  let calls = 0;
  const response = await worker.fetch(request, {
    AI: {
      run(_model, input) {
        calls++;
        const [instructions, example] = input.messages;
        equal(instructions.role, "system");
        equal(example.role, "user");
        equal(example.content.includes("private"), false);
        const details = JSON.parse(example.content);
        equal(details.timeHorizon, "4 years");
        equal(details.result.stocksPercent, 0);
        equal(details.result.bondsPercent, 100);
        // `Promise.resolve` gives the Worker a reply like a completed AI call.
        return Promise.resolve({
          choices: [{
            message: {
              content: JSON.stringify(reasons),
            },
          }],
        });
      },
    },
  });
  equal(calls, 1);
  equal(response.status, 200);
  deepStrictEqual(await response.json(), { reasons });
});

Deno.test("invalid input uses no AI and a failed request gets no retry", async () => {
  // Count attempts so an automatic retry would fail the test.
  let calls = 0;
  const AI = {
    run() {
      calls++;
      return Promise.reject(new Error("Simulated free limit reached"));
    },
  };
  // Reject broken text, invalid years, and unrecognised questions or answers.
  const invalidExamples = [
    "{",
    '{"years":51,"answers":{}}',
    '{"years":1.5,"answers":{}}',
    '{"years":4,"answers":{"checklist":"private"}}',
    '{"years":4,"answers":{"risk":"free text"}}',
  ];
  for (const body of invalidExamples) {
    const response = await worker.fetch(submit(body), { AI });
    equal(response.status, 400);
  }
  equal(calls, 0);

  // A valid request reaches the simulated limit and asks the page to fall back.
  const request = submit('{"years":0,"answers":{}}');
  const response = await worker.fetch(request, { AI });
  equal(response.status, 503);
  equal(calls, 1);
});

Deno.test("rejects invented history and invalid explanations", async () => {
  const invention =
    "My experience with stocks through minor upturns leaves my split unchanged.";
  const invented = "Minor upturns kept the stock adjustment neutral.";
  for (const content of [invention, invented, "", "0", "3", "1.5"]) {
    const response = await worker.fetch(submit('{"years":0,"answers":{}}'), {
      AI: {
        run() {
          return Promise.resolve({ choices: [{ message: { content } }] });
        },
      },
    });
    equal(response.status, 503);
    equal((await response.text()).includes(invention), false);
  }
});

Deno.test("checks the Pages origin and both limits before using AI", async () => {
  const origin = "https://example.github.io";
  const request = submit('{"years":4,"answers":{}}');
  let calls = 0;
  const env = {
    PAGES_ORIGIN: origin,
    VISITOR_LIMIT: { limit: () => Promise.resolve({ success: true }) },
    SITE_LIMIT: { limit: () => Promise.resolve({ success: false }) },
    AI: {
      run() {
        calls++;
        return Promise.resolve({
          choices: [{
            message: {
              content: JSON.stringify({
                horizon: reasons.horizon,
                bonds: reasons.bonds,
              }),
            },
          }],
        });
      },
    },
  };
  equal((await worker.fetch(request.clone(), env)).status, 403);
  request.headers.set("Origin", origin);
  const check = new Request(request.url, {
    method: "OPTIONS",
    headers: { Origin: origin },
  });
  const permission = await worker.fetch(check, env);
  equal(permission.status, 204);
  equal(permission.headers.get("Access-Control-Allow-Origin"), origin);
  const blocked = await worker.fetch(request.clone(), env);
  equal(blocked.status, 429);
  equal(blocked.headers.get("Access-Control-Allow-Origin"), origin);
  const reversed = {
    ...env,
    SITE_LIMIT: env.VISITOR_LIMIT,
    VISITOR_LIMIT: env.SITE_LIMIT,
  };
  equal((await worker.fetch(request.clone(), reversed)).status, 429);
  equal(calls, 0);

  const allowed = await worker.fetch(request, {
    ...env,
    SITE_LIMIT: env.VISITOR_LIMIT,
  });
  equal(allowed.status, 200);
  equal(allowed.headers.get("Access-Control-Allow-Origin"), origin);
  equal(calls, 1);
});

Deno.test("accepts equivalent single-topic replies at the last slider position", async () => {
  const horizon = "Flexible timing can leave more time to recover a loss.";
  const json = JSON.stringify({ horizon });
  for (
    const content of [
      json,
      "\x60\x60\x60json\n" + json + "\n\x60\x60\x60",
      JSON.stringify({ timeHorizon: horizon }),
      JSON.stringify(horizon),
      horizon.slice(0, -1),
    ]
  ) {
    const request = submit('{"years":50,"answers":{}}');
    const response = await worker.fetch(request, {
      AI: {
        run() {
          return Promise.resolve({ choices: [{ message: { content } }] });
        },
      },
    });
    equal(response.status, 200);
    deepStrictEqual(await response.json(), { reasons: { horizon } });
  }
});
