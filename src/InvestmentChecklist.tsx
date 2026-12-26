// React's `useState` remembers which boxes the visitor has checked.
import { useState } from "react";

// Each row supplies a heading and explanation for one checkbox.
const checklistItems = [
  {
    title: "Insurance",
    description:
      "I review what my insurance covers and look for gaps that matter to me.",
  },
  {
    title: "Retirement savings",
    description:
      "I review how much I’m saving for retirement and whether my employer contributes.",
  },
  {
    title: "Net worth and budget",
    description:
      "I subtract what I owe from what I own. I also compare my monthly take-home income with my spending, including bills that come up irregularly.",
  },
  {
    title: "Emergency fund",
    description:
      "I aim to keep about six months of essential expenses in savings I can access quickly.",
  },
  {
    title: "Debt",
    description:
      "I list my debts and their interest rates. I prioritise paying down debt that charges more than 6% a year.",
  },
  {
    title: "Live below my means",
    description:
      "I aim to spend less than I earn. I set aside money I’ll need soon and invest what I can leave invested for the long term.",
  },
];

// The page tells us whether the calculator is open.
// `onOpenChange` asks the page to open it with `true` or close it with `false`.
type ChecklistOptions = {
  calculatorOpen: boolean;
  onOpenChange: (open: boolean) => void;
};

// Read both values by name so the checklist can respond to each click.
export function InvestmentChecklist({
  calculatorOpen,
  onOpenChange,
}: ChecklistOptions) {
  // The brackets name the current values and the functions that change them.
  // `map` gives every item the same starting value of `false`, or unchecked.
  const [checkedItems, setCheckedItems] = useState(
    () => checklistItems.map(() => false),
  );
  // `every` gives `true` only when each item is checked.
  const allItemsChecked = checkedItems.every((isChecked) => isChecked);

  return (
    <fieldset className="investment-checklist">
      {/* `legend` gives the group of checkboxes a name. */}
      <legend>What I review before I invest</legend>
      {calculatorOpen && <p>Changing a check resets the calculator.</p>}
      {checklistItems.map((item, itemIndex) => (
        // `key` tells React which row this is. The label is clickable.
        <label key={item.title}>
          <input
            type="checkbox"
            checked={checkedItems[itemIndex]}
            onChange={(event) => {
              // Save this checkmark and keep the others as they were.
              const isChecked = event.currentTarget.checked;
              setCheckedItems((previousItems) =>
                previousItems.map((previousValue, previousIndex) =>
                  previousIndex === itemIndex ? isChecked : previousValue
                )
              );
              // Close the calculator when the checklist changes.
              onOpenChange(false);
            }}
          />
          <span>
            <strong>{item.title}.</strong> {item.description}
          </span>
        </label>
      ))}
      {/* `&&` requires all boxes checked and the calculator still closed. */}
      {allItemsChecked && !calculatorOpen && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
        >
          I’ve read the checklist. Show me the calculator.
        </button>
      )}
    </fieldset>
  );
}
