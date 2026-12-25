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

// Ask only for causes. The page owns every number and every answer label.
export function createExplanationRequest(inputs: ExplanationInputs) {
  const { horizonLabel, answers, result } = inputs;
  const instructions = [
    "Write original explanations in simple English for an educational demo.",
    "Return a JSON object with exactly the keys in topics, no markdown.",
    "Each value is one complete sentence explaining WHY that rule applies.",
    "Use 10 to 22 words. Explain only the rule for that key.",
    "Use can, may or could for risks. Never guarantee recovery or protection.",
    "Avoid absolute predictions. Do not assume a deadline forces a sale.",
    "Only write keys in topics. Ignore all other adjustments.",
    "For experience explain the demo setting without guessing emotions.",
    "For uncertainty explain why smaller swings may be easier to tolerate.",
    "The visitor selected the options. The demo only applies rules.",
    "Discuss general mechanisms only. No advice, personal history or pronouns.",
    "No numbers, percentages, arithmetic or comments about missing answers.",
    "Do not repeat topic names or summarise the result. The page does that.",
  ];
  const topics: Record<string, string> = {};
  if (result.kind !== "allocation") {
    topics.horizon = result.kind === "short-term-savings"
      ? "Fixed expense before year four. Explain why a drop could cause a shortfall."
      : "Less than two years before withdrawal. Explain the need for a reserve.";
    return {
      instructions: instructions.join("\n"),
      details: { timeHorizon: horizonLabel, result, topics },
    };
  }

  topics.horizon =
    "Explain why this horizon affects the time available to recover losses.";
  const adjustments = selectedAnswers(answers).map((answer) => {
    const item = result.adjustments.find((entry) => entry.id === answer.id);
    if (!item) throw new Error(`Missing adjustment for ${answer.id}`);
    // State the selected setting as a rule, without claiming a personal event.
    const context = answer.value.replaceAll("-", " ");
    // The page explains neutral rules exactly, without guessing personal history.
    if (item.points !== 0) topics[answer.id] = context + ": " + answer.reason;
    return { ...item, reason: answer.reason };
  });
  if (result.bondsPercent > 0) {
    topics.bonds = "Explain why bonds can lose value when interest rates rise.";
  }
  return {
    instructions: instructions.join("\n"),
    details: {
      timeHorizon: horizonLabel,
      result: { ...result, adjustments },
      topics,
    },
  };
}

// Reject malformed or unrelated sentences before displaying any part.
export function checkedReasons(value: unknown, keys: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (entries.length !== keys.length) return null;
  const reasons: Record<string, string> = {};
  for (const [key, sentence] of entries) {
    if (
      !keys.includes(key) || typeof sentence !== "string" ||
      /\b(cannot|prevents?|guarantees?|forces?|always|never|stress)\b/i
        .test(sentence) ||
      sentence.length < 20 || sentence.length > 300 ||
      !/^[A-Z][^.!?<>%0-9\n]+[.!]$/.test(sentence) ||
      /\b(i|my|me|we|you|your|visitor|investor|missing|blank|skipped|unanswered|points|awarded|chose|chooses|must|should)\b/i
        .test(sentence) ||
      /\b(minor|small) (upturns?|gains?)\b/i.test(sentence)
    ) return null;
    reasons[key] = sentence;
  }
  return reasons;
}

// Undo the calculator's correction to show where the original total landed.
export function stockLimitExplanation(
  { stocksPercent, limitAdjustment }: {
    stocksPercent: number;
    limitAdjustment: number;
  },
) {
  if (limitAdjustment === 0) return "";
  const before = stocksPercent - limitAdjustment;
  const sign = limitAdjustment > 0 ? "+" : "";
  const boundary = limitAdjustment > 0 ? "minimum" : "maximum";
  return `Stock limit: ${sign}${limitAdjustment} points. ` +
    `The adjustments brought stocks to ${before}%. ` +
    `The demo applies its ${boundary} of ${stocksPercent}% stocks.`;
}
