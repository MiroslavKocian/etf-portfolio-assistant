# ETF Portfolio Assistant

I built this free demo to showcase my programming skills. I’m sharing how I
review my own finances and how I use a simple model to explore a stock-and-bond
split. I’m sharing both for educational purposes only.

I use the slider to say when I’ll first need the money. I choose a goal,
describe my investing experience, and say how I would react to a drop. I can see
how each answer changes the model allocation. For near-term goals, I may see a
short-term savings or reserve result.

[Open the GitHub Pages demo](https://MiroslavKocian.github.io/etf-portfolio-assistant/)

## How I try an explanation

After the six checks, I open the calculator and click **Explain my result**.
**My answers** copies each selected sentence, including choices worth zero.
Changing any answer or moving the slider clears the explanation immediately.

| Where I open the app | What the button does |
| --- | --- |
| GitHub Pages | Uses the public Worker. Visitors need no Cloudflare account. |
| Local `npm.cmd run dev` | Shows a sample in the browser. No AI allowance used. |
| Local `npm.cmd run dev:ai` with the Worker running | Cloudflare generates a fresh explanation. |

The calculator supplies the percentages and exact answers. Cloudflare AI
explains the changes. The calculator explains selected zero-point settings. The app supplies the figures,
checks the expected topics and shows a sample if validation fails. A fluent
sentence can still misinterpret a rule.

## How I run the demo on Windows

### 1. I install the tools

I tested with Node.js 26, npm 11, Deno 2 and Chrome on Windows. The ordinary
demo needs Node.js and npm after I get the files. I use Deno and Chrome for
the full test suite. GitHub runs the checks with Node.js 26 and Deno 2 on Linux.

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

In VS Code, I use **File > Open Folder** to open the cloned project, then
**Terminal > New Terminal** to open PowerShell. I run every remaining command
from the folder containing `package.json`.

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
split as I do at 25 years. At position 50, I see **I would never need this money** and
the same starting split of 100% stocks and 0% bonds.

I press **Ctrl+C** in the terminal running Vite when I want to stop the demo.

### Optional local AI demo

I stop the ordinary server first. I need internet access and a Cloudflare
account with Workers AI access and available allowance. The project installs
the version of Wrangler recorded in `package.json` during `npm.cmd ci`.
Wrangler runs the local request handler, called a Worker.

In terminal 1, I sign in through the browser if needed and start the Worker.

```powershell
npx.cmd wrangler login
npm.cmd run worker
```

I wait for Wrangler to listen on `127.0.0.1:8787`. In terminal 2, in the same
project folder, I run the following command and open Vite's **Local** address.

```powershell
npm.cmd run dev:ai
```

I leave both terminals running. Clicking **Explain my result** sends the
slider and answer codes to the local Worker. It checks the inputs and repeats
the calculation. Cloudflare receives the horizon, result and applicable
reasons, including selected adjustments for a split. The checklist and
dropdown sentences stay on the page. Each model call uses Workers AI allowance.
I stop both terminals with **Ctrl+C**. A request already sent can still count
after I change an answer or close the page.

If the Worker is missing, the allowance runs out, the reply is invalid or the
browser waits 30 seconds, I see an availability message and a sample. There
is no automatic retry. The public demo has its own Worker and uses the same fallback.

### How the public explanation works

GitHub Pages serves static files. On a click the browser sends the same slider
position and answer codes to the public Cloudflare Worker. Cloudflare sees
the connection address for rate limiting. The model receives calculated
details and relevant rules. The model explains each rule.
An error, timeout or request limit opens the sample.

[Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)
describes the shared 10,000 free Neurons that reset at 00:00 UTC daily.
On the free plan, requests beyond the allowance fail. Paid plans can charge
for excess use. The public Worker allows about six requests per minute per
address and 24 overall per minute at each Cloudflare location. These limits
can reduce bursts. They do not enforce a daily budget.

For maintainers, I deploy the public Worker separately after testing changes
to its rules or message format. I use `npx.cmd wrangler deploy --env pages`
after signing in. The `pages` settings in `wrangler.jsonc` specify the permitted
GitHub Pages origin, without a project path. I set the GitHub Actions repository
variable `VITE_EXPLANATION_URL` to the public HTTPS Worker address followed by
`/api/explain`. I rebuild Pages when the address changes. Only the public URL
belongs in this variable. A build without it uses the sample. Forks need
their own Worker and origin to use AI.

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

This already type-checks and builds the site. Chrome checks the finished
sample site and a separate local AI interface with simulated replies. The
tests need ports 4174 and 4175 free and use no AI allowance.
For just the unit tests I run `deno test tests/unit/`.

### 5. I build the website files

```powershell
npm.cmd run build
```

I use this command to check the code with TypeScript and have Vite write the
finished website files to `dist/`. I use `npm.cmd run dev` when I want to see my
changes locally.

The Pages workflow also checks the built project path before uploading it.
I repeat this check in a fresh PowerShell terminal using a fake URL. Chrome
intercepts the explanation requests before they leave the browser.

```powershell
$env:VITE_EXPLANATION_URL = "https://example.invalid/api/explain"
npm.cmd run build -- --base=/etf-portfolio-assistant/
$env:PAGES_BASE = "/etf-portfolio-assistant/"
try {
  npx.cmd playwright test --grep "@pages"
} finally {
  Remove-Item Env:PAGES_BASE, Env:VITE_EXPLANATION_URL
}
```

## How I calculate the split

I use completed years. The slider accepts whole years and the calculation
also accepts fractions from 0 to 50. Position 50 uses the last starting
split and still applies the answers. These rules are choices for this demo.

1. For a fixed expense before year 4 I show **Short-term savings**.
2. Otherwise, before year 2 I show **Short-term reserve**.
3. For other cases I start with the table above and add percentage points.

| Answer | Change in stock percentage points |
| --- | --- |
| Fixed date | -20 at 4-6 years, -15 at 7-14, -10 at 15-19, -5 from 20 |
| Gradual withdrawals / long-term growth | -10 / +10 |
| New / no major downturn / stayed invested through a downturn | -5 / 0 / +5 |
| Sell / hold / unsure | -20 / 0 / -10 |
| Blank | 0, omitted from the answer list and model reasons |

I keep stocks between 0% and 100% and give the rest to bonds. At four years,
a fixed expense, neutral experience and an unsure reaction give
**30 - 20 + 0 - 10 = 0% stocks and 100% bonds**. Clearing experience removes
its reason while keeping the split. Selling instead gives -10% before the
lower limit adds 10 points. Moving the original example to year three shows
short-term savings and clears the previous explanation.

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
- I prepare the AI instructions and calculated input in
  [allocation-explanation.ts](src/allocation-explanation.ts).
- I validate requests and each generated reason in [worker.ts](src/worker.ts).
  [wrangler.jsonc](wrangler.jsonc) connects the local Worker to Workers AI.

## Where I keep the tests

- I check the information sent to Cloudflare in
  [allocation-explanation.test.ts](tests/unit/allocation-explanation.test.ts).
- I simulate good and bad model responses in
  [worker.test.ts](tests/unit/worker.test.ts).

- I check the starting allocation for each time horizon in
  [`tests/unit/allocation.test.ts`](tests/unit/allocation.test.ts).
- I check how questionnaire answers change the allocation in
  [`tests/unit/allocation-questionnaire.test.ts`](tests/unit/allocation-questionnaire.test.ts).
- I test the checklist, slider, questions, results, and explanation button in
  Chrome in [`tests/browser/calculator.test.ts`](tests/browser/calculator.test.ts).
- I simulate replies, delays and failures in [ai.test.ts](tests/browser/ai.test.ts).
- I open the checklist in [open-calculator.ts](tests/browser/open-calculator.ts).
- I start and stop both local websites for those Chrome tests in
  [`tests/browser/start-server.mts`](tests/browser/start-server.mts).
