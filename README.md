# ETF Portfolio Assistant

Move a slider to say how many years you have before you first need the money.
The demo shows a short-term reserve below two years. From two years onward, it
shows a model stock and bond split in a two-color bar.

## Run the demo on Windows

### 1. Install the tools

Use the links below to install any tools you are missing.

- [Git](https://git-scm.com/install/windows) copies the project from GitHub.
- [Node.js LTS](https://nodejs.org/en/download) runs the development tools and
  includes npm, which installs the packages the project needs.
- [Deno](https://docs.deno.com/runtime/getting_started/installation/) runs the
  code checks and allocation tests.
- [Google Chrome](https://www.google.com/chrome/) runs the automated browser
  tests.

After installing, open PowerShell. If you already had VS Code open, restart it
before opening a new terminal. Check that the tools are available by running
these commands. Each should print its version.

```powershell
git --version
node --version
npm.cmd --version
deno --version
```

### 2. Get the code and install the packages

In PowerShell, start in the folder where you want to keep the project.

```powershell
git clone https://github.com/MiroslavKocian/etf-portfolio-assistant.git
Set-Location etf-portfolio-assistant
npm.cmd ci
```

`git clone` creates a local copy. `Set-Location` moves into that folder.
`npm.cmd ci` installs the exact package versions recorded in
`package-lock.json`. If you already have the project, open a terminal in its
folder and start with `npm.cmd ci`.

### 3. Open and try the demo

```powershell
npm.cmd run dev
```

Open the **Local** address printed in the terminal. Keep that terminal open
while you use the page. Read and tick every checklist item, then click **I’ve
read the checklist. Show me the calculator.** Move the slider and check these
results.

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
| 50 years | 100% stocks, 0% bonds |

Every slider position from 26 through 100 gives the same result as 50 years.

Press **Ctrl+C** in the terminal running Vite when you want to stop the demo.

### 4. Run the automated checks

Use a second PowerShell terminal in the project folder if the demo is still
running.

```powershell
npm.cmd test
```

This checks for common code mistakes and formatting issues, runs the allocation
tests in Deno, and opens Chrome in the background for the browser tests. The
browser tests check the displayed allocation and bar at every whole-year value
from 0 to 100. The command succeeds when all checks and tests pass.

### 5. Build the website files

```powershell
npm.cmd run build
```

TypeScript checks the code and Vite writes the finished website files to
`dist/`. Use `npm.cmd run dev` whenever you want to make changes and see them
locally.

## Where to look in the code

- [`src/main.tsx`](src/main.tsx) shows the question, slider, and result.
- [`src/allocation.ts`](src/allocation.ts) holds the table of year ranges and
  calculates the stock and bond percentages.
- [`src/allocation.css`](src/allocation.css) sets the size and colors of the
  bar.
