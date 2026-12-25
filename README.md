# ETF Portfolio Assistant

I built this free demo to showcase my programming skills. I’m sharing how I
review my own finances and how I use a simple model to explore a stock-and-bond
split. I’m sharing both for educational purposes only.

I use the slider to say when I’ll first need the money. I choose a goal,
describe my investing experience, and say how I would react to a drop. I can see
how each answer changes the model allocation. For near-term goals, I may see a
short-term savings or reserve result.

## How I run the demo on Windows

### 1. I install the tools

I install any tools I’m missing using these links.

- I use [Git](https://git-scm.com/install/windows) to copy the project from
  GitHub.
- I use [Node.js LTS](https://nodejs.org/en/download) to run the development
  tools. It includes npm, which I use to install packages.
- I use [Deno](https://docs.deno.com/runtime/getting_started/installation/) for
  code checks and allocation tests.
- I use [Google Chrome](https://www.google.com/chrome/) for the automated
  browser tests.

After installing, I open PowerShell. If VS Code was already open, I restart it
before opening a new terminal. I run these commands to check the installed
versions.

```powershell
git --version
node --version
npm.cmd --version
deno --version
```

### 2. I get the code and install the packages

In PowerShell, I start in the folder where I want to keep the project.

```powershell
git clone https://github.com/MiroslavKocian/etf-portfolio-assistant.git
Set-Location etf-portfolio-assistant
npm.cmd ci
```

I use `git clone` to make a local copy, `Set-Location` to move into its folder,
and `npm.cmd ci` to install the versions recorded in `package-lock.json`. If I
already have the project, I open a terminal in its folder and start with
`npm.cmd ci`.

### 3. I open and try the demo

```powershell
npm.cmd run dev
```

I open the **Local** address from the terminal and keep the terminal running
while I use the page. I read and tick every checklist item, then click **I’ve
read the checklist. Show me the calculator.** I leave the three questions
unanswered when I check the starting splits below. When I answer the questions,
I can see the stock share change by percentage points. For a fixed expense due
within three whole years, I see **Short-term savings**.

| Slider   | Expected result       |
| -------- | --------------------- |
| 0 years  | Short-term reserve    |
| 1 year   | Short-term reserve    |
| 2 years  | 15% stocks, 85% bonds |
| 3 years  | 15% stocks, 85% bonds |
| 4 years  | 30% stocks, 70% bonds |
| 5 years  | 30% stocks, 70% bonds |
| 6 years  | 30% stocks, 70% bonds |
| 7 years  | 50% stocks, 50% bonds |
| 8 years  | 50% stocks, 50% bonds |
| 9 years  | 50% stocks, 50% bonds |
| 10 years | 60% stocks, 40% bonds |
| 11 years | 60% stocks, 40% bonds |
| 12 years | 60% stocks, 40% bonds |
| 13 years | 60% stocks, 40% bonds |
| 14 years | 60% stocks, 40% bonds |
| 15 years | 80% stocks, 20% bonds |
| 16 years | 80% stocks, 20% bonds |
| 17 years | 80% stocks, 20% bonds |
| 18 years | 80% stocks, 20% bonds |
| 19 years | 80% stocks, 20% bonds |
| 20 years | 90% stocks, 10% bonds |
| 21 years | 90% stocks, 10% bonds |
| 22 years | 90% stocks, 10% bonds |
| 23 years | 90% stocks, 10% bonds |
| 24 years | 90% stocks, 10% bonds |
| 25 years | 100% stocks, 0% bonds |

My slider goes from 0 to 50. From 26 through 49 years, I see the same starting
split as I do at 25 years. At position 50, I see **I would never need them** and
the same starting split of 100% stocks and 0% bonds.

I press **Ctrl+C** in the terminal running Vite when I want to stop the demo.

### 4. I run the automated checks

I use a second PowerShell terminal in the project folder if the demo is still
running.

```powershell
npm.cmd test
```

I use this command to check for common code mistakes and formatting issues, run
the allocation tests in Deno, and run browser tests in Chrome. I check the
displayed allocation and bar at every slider position from 0 to 50. I look for
all checks and tests to pass.

### 5. I build the website files

```powershell
npm.cmd run build
```

I use this command to check the code with TypeScript and have Vite write the
finished website files to `dist/`. I use `npm.cmd run dev` when I want to see my
changes locally.

## Where I keep the code

- I start the app, show the introduction, and control when the calculator opens
  and closes in [`src/main.tsx`](src/main.tsx).
- I keep the six checklist items and the button that opens the calculator in
  [`src/InvestmentChecklist.tsx`](src/InvestmentChecklist.tsx).
- I show the slider, three questions, and calculated result in
  [`src/AllocationCalculator.tsx`](src/AllocationCalculator.tsx).
- I keep the **Explain my result** button and sample text in
  [`src/AllocationExplanation.tsx`](src/AllocationExplanation.tsx).
- I keep the year ranges and starting split in
  [`src/allocation.ts`](src/allocation.ts).
- I keep the questions and adjustments in
  [`src/allocation-questionnaire.ts`](src/allocation-questionnaire.ts).
- I set the size and colors of the bar in
  [`src/allocation.css`](src/allocation.css).

## Where I keep the tests

- I check the starting allocation for each time horizon in
  [`tests/unit/allocation.test.ts`](tests/unit/allocation.test.ts).
- I check how questionnaire answers change the allocation in
  [`tests/unit/allocation-questionnaire.test.ts`](tests/unit/allocation-questionnaire.test.ts).
- I test the checklist, slider, questions, results, and explanation button in
  Chrome in [`tests/browser/calculator.test.ts`](tests/browser/calculator.test.ts).
- I start and stop the local website for those Chrome tests in
  [`tests/browser/start-server.mts`](tests/browser/start-server.mts).
