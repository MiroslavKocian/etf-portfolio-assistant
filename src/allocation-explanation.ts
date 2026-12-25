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
    return selected ? [{ title: question.title, ...selected }] : [];
  });
}

// Ask for reasons only. The page already displays the answers and arithmetic.
export function createExplanationRequest(
  { horizonLabel, answers, result }: ExplanationInputs,
) {
  const instructions = [
    "Write one paragraph under 100 words in plain English.",
    "Explain only why the demo uses the supplied rules. Give no advice.",
    "Never quote or paraphrase answers or describe the visitor's history.",
    "Avoid I, my, you, and your. Never guess how someone would react.",
    "Skip introductions, question titles, and summaries of the numbers.",
  ];

  // Short-term results take priority over all questionnaire adjustments.
  if (result.kind !== "allocation") {
    const outcome = result.kind === "short-term-savings"
      ? "short-term savings for a fixed expense"
      : "a short-term reserve";
    instructions.push(
      `Explain why this time horizon led the demo to show ${outcome}.`,
      "Explain how a market drop could leave too little for the withdrawal.",
      "Leave out percentages and adjustments for this result.",
    );
    return {
      instructions: instructions.join("\n"),
      details: { timeHorizon: horizonLabel, result },
    };
  }

  // Include zero-point selections. Remove blanks even if they also add zero.
  const selected = selectedAnswers(answers);
  const adjustments = selected.map((choice) => {
    // Match by title so a skipped question cannot shift the next reason.
    const adjustment = result.adjustments.find((item) =>
      item.title === choice.title
    );
    if (!adjustment) throw new Error(`Missing adjustment for ${choice.title}`);
    return { ...adjustment, reason: choice.reason };
  });

  // Give the model general rules and calculated values, never answer labels.
  instructions.push(
    "Explain why the horizon affects the starting stock share.",
    "Use one short sentence per supplied reason, in order, even at zero points.",
    "Explain only the demo's reasoning. Do not invent personal details.",
  );
  if (result.limitAdjustment !== 0) {
    instructions.push(
      `Explain the adjustment to the ${result.stocksPercent}% stock limit.`,
    );
  }
  if (result.bondsPercent > 0) {
    instructions.push("End by explaining that bonds can lose value.");
  }

  // Replace the full list with the selected rules only.
  return {
    instructions: instructions.join("\n"),
    details: { timeHorizon: horizonLabel, result: { ...result, adjustments } },
  };
}
