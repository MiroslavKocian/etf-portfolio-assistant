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

// Only these local sentences can appear in the explanation. The model picks
// which one to lead with, so it cannot change the numbers or invent history.
export function explanationReasons(
  { answers, result }: Pick<ExplanationInputs, "answers" | "result">,
) {
  if (result.kind !== "allocation") {
    return [
      result.kind === "short-term-savings"
        ? "The fixed expense is due soon, so the demo shows short-term savings."
        : "The demo shows a short-term reserve when less than two years remain.",
      "A market drop just before withdrawal could leave too little money.",
    ];
  }

  const reasons = [
    "The demo increases the starting stock share as recovery time grows.",
    ...selectedAnswers(answers).map((choice) => choice.reason),
  ];
  if (result.limitAdjustment !== 0) {
    const points = Math.abs(result.limitAdjustment);
    const action = result.limitAdjustment > 0 ? "adds" : "removes";
    reasons.push(
      `The demo ${action} ${points} points to keep stocks at ${result.stocksPercent}%.`,
    );
  }
  if (result.bondsPercent > 0) reasons.push("Bonds can also lose value.");
  return reasons;
}

// A one-based number lets the model pick a sentence without supplying prose.
export function validChoice(value: unknown, count: number): value is number {
  return typeof value === "number" && Number.isInteger(value) &&
    value >= 1 && value <= count;
}

// Send the calculated numbers and general reasons without dropdown labels.
export function createExplanationRequest(inputs: ExplanationInputs) {
  const { horizonLabel, answers, result } = inputs;
  const reasons = explanationReasons(inputs);
  const instructions = [
    "Choose the most useful opening reason for this educational demo.",
    "Return only its number, starting at 1. No advice or personal details.",
    "Prefer a stock limit correction when present, then the largest change.",
  ].join("\n");

  // A selected zero matters. A blank question has no reason to explain.
  const selected = selectedAnswers(answers);
  const details = {
    timeHorizon: horizonLabel,
    result: result.kind === "allocation"
      ? {
        ...result,
        adjustments: result.adjustments.filter((item) =>
          selected.some((choice) => choice.id === item.id)
        ),
      }
      : result,
    reasons: reasons.map((text, index) => ({ number: index + 1, text })),
  };
  return { instructions, details };
}
