// Node's checks compare the local Worker's reply with the expected example.
import { deepStrictEqual, equal } from "node:assert/strict";
// Call the same request handler Wrangler uses, with a simulated model reply.
import worker from "../../src/worker.ts";

// Build a local request without opening a network connection.
function submit(body: string) {
  return new Request("http://127.0.0.1:8787/api/explain", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

Deno.test("sends the four-year result to AI once and returns its text", async () => {
  // Use the example from the page. Extra text must stay out of the model input.
  const answers = {
    goal: "fixed-date",
    experience: "no-downturn",
    risk: "unsure",
  };
  const request = submit(
    JSON.stringify({ years: 4, answers, extra: "private" }),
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
          choices: [{ message: { content: "Example paragraph." } }],
        });
      },
    },
  });
  equal(calls, 1);
  equal(response.status, 200);
  deepStrictEqual(await response.json(), { explanation: "Example paragraph." });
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
