// Use the same answer wording and calculation details as the calculator.
import {
  allocationQuestions,
  type calculateQuestionnaireAllocation,
} from "./allocation-questionnaire.ts";

// `ReturnType` describes what the calculator already worked out on the page.
export type ExplanationInputs = {
  horizonLabel: string;
  answers: Readonly<Record<string, string>>;
  result: ReturnType<typeof calculateQuestionnaireAllocation>;
};

// Look up the original choices once. A blank has no sentence to display.
export function selectedAnswers(answers: ExplanationInputs["answers"]) {
  // `flatMap` collects the matching options and skips empty lists.
  return allocationQuestions.flatMap((question) => {
    const selected = question.options.find((option) =>
      option.value === answers[question.id]
    );
    return selected ? [{ id: question.id, ...selected }] : [];
  });
}

// Check the reply in both the Worker and browser. This catches common invented
// history and unusable replies. A wording check cannot prove every claim.
export function validExplanation(value: unknown): value is string {
  return typeof value === "string" && value.length <= 1200 &&
    value.trim().length >= 30 && /[.!?]$/.test(value.trim()) &&
    !/\b(i|my|me|we|you|your|visitor|investor)\b/i.test(value) &&
    !/\b(minor|small) (upturns?|gains?)\b/i.test(value);
}

// Give the model the arithmetic and relevant rules, without first-person labels.
export function createExplanationRequest(inputs: ExplanationInputs) {
  const { horizonLabel, answers, result } = inputs;
  const instructions = [
    "Write one original paragraph of 50 to 90 words in simple English.",
    "Explain this educational demo's result. Lead with the most relevant rule.",
    "Use only supplied facts. Never invent history or predict behaviour.",
    "Do not give advice, quote answers or describe what someone experienced.",
    "Avoid personal pronouns, personal advice, headings and markdown.",
    "Explain cause and effect instead of repeating the answer list.",
  ];
  if (result.kind !== "allocation") {
    instructions.push(
      "Explain the short-term outcome and the risk of a drop before withdrawal.",
      "Leave out percentages and adjustments.",
    );
    return {
      instructions: instructions.join("\n"),
      details: { timeHorizon: horizonLabel, result },
    };
  }

  // Match by permanent ID so skipping a question cannot move another reason.
  const adjustments = selectedAnswers(answers).map((answer) => {
    const item = result.adjustments.find((entry) => entry.id === answer.id);
    if (!item) throw new Error(`Missing adjustment for ${answer.id}`);
    return { ...item, reason: answer.reason };
  });
  instructions.push(
    "Explain how recovery time affects the starting stock share.",
    "State both final percentages exactly as given, using the % sign.",
    "Describe the demo's choices. Avoid must, should and guarantees.",
    "Omit the limit entirely when the correction is zero.",
    "Explain selected rules, including zero points. Skip missing answers.",
    "Use percentage points for changes. Do not recalculate or invent numbers.",
  );
  if (result.limitAdjustment !== 0) {
    instructions.push("Explain the stock limit correction and its size.");
  }
  if (result.bondsPercent > 0) {
    instructions.push("Mention that bonds can lose value.");
  }
  return {
    instructions: instructions.join("\n"),
    details: { timeHorizon: horizonLabel, result: { ...result, adjustments } },
  };
}
