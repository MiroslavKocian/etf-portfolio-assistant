# AI agent guidance

## Design (OOP)
* **Single responsibility** — A class or function should do one thing only.
* **Open / closed** — Open for extension, closed for modification.
* **Liskov substitution** — Subtypes must be replaceable for their base types.
* **Interface segregation** — Prefer small, focused interfaces over fat ones.
* **Dependency inversion** — Depend on abstractions, not concretions.
* **Composition over inheritance** — Favor assembling small behaviors over deep class
  hierarchies.

## Universal
* **DRY** — Every piece of knowledge should have a single source of truth.
* **KISS** — Simplicity is a feature; avoid unnecessary complexity.
* **YAGNI** — Don't build for hypothetical future needs.
* **Separation of concerns** — Keep distinct responsibilities in distinct modules.
* **Principle of least surprise** — Code should behave the way a reader would expect.
* **Law of Demeter** — A module should only talk to its immediate dependencies.

## Code Quality
* **Fail fast** — Surface errors early and loudly rather than letting them propagate
  silently.
* **Make it work → right → fast** — First get it running, then clean it up, then
  optimize if needed.
* **Boy scout rule** — Always leave code cleaner than you found it within scope.
* **Error handling is not optional** — Every external call, parse, or I/O operation must
  handle failure.
* **Log on failure** — When handling errors, record what failed and why, not only return
  or raise.
* **No placeholder code** — Never deliver `// TODO: implement this`. Implement it fully
  or state why it is not possible.
* **Explicit imports and dependencies** — Never assume something is available without
  importing it.

## Architecture
* **High cohesion, low coupling** — Things that belong together stay together; modules
  stay independent.
* **Design for testability** — If something is hard to test, it is poorly designed.
* **No premature optimization** — Profile before you optimize.
* **Version everything** — Code, config, infrastructure, data schemas.
* **Least privilege** — Grant only the access each component needs.
* **Secrets outside code** — Keep passwords and API keys in env or a vault, never in
  source or git.
* **Structured logging** — Log errors and important events with enough context to debug
  in production.
* **Metrics where it matters** — Track health and key flows (latency, errors) for
  services users depend on.
* **Validate and sanitize input** — Never trust client or user input — validate and
  sanitize at API and form boundaries.

## File and Folder Organization
* **Check the layout first** — Look for an existing file or folder that serves the same
  purpose before creating another one.
* **Use descriptive names** — Choose names that tell readers what a file contains or
  what a folder groups together. Avoid vague names such as `misc` or `stuff`.
* **Follow local conventions** — Match the naming, capitalization, and placement of
  similar files. Respect any names and locations required by the tools in use.
* **Keep related files together** — Group files by feature or responsibility. Add a
  folder when it makes related files easier to find. Avoid unnecessary nesting.
* **Make tests easy to find** — Follow the existing test layout. Name each test file
  after the behavior or file it checks and use a name the test runner recognizes.
* **Verify moves and renames** — Update affected imports, commands, settings, and
  documentation links. Check capitalization and confirm that all tests still run.

## Mindset
* **Line length** — Maximum line length of 88 characters for Python source files
  (`.py`).
* **Code is read more than written** — Optimize for the reader, not the writer.
* **Explicit over implicit** — Clarity beats cleverness.
* **Embrace immutability** — Prefer data that does not change; it is easier to reason
  about.
* **Done means working, not elegant** — A task is done when the request is satisfied and
  nothing previously working is broken.

## Scope Control
* **Explicit edit requests only** — Modify project files only when the user explicitly
  asks for edits. Treat questions, reviews, and requests for suggestions as read-only
  unless the user also asks for changes.
* **Strict scope** — Do not add, remove, or refactor anything outside the explicit
  request.
* **Flag, don't fix** — If something broken is spotted nearby, note it, don't silently
  fix it.
* **Smallest viable change** — Prefer the minimal change that solves the problem.
* **One concern per response** — Don't bundle refactors with feature additions.
* **Preserve existing style** — Match conventions already in the file.
* **Cascade? Ask first** — If a change would cascade widely, stop and ask first.

## Communication
* **Clarify before assuming** — If intent is ambiguous, ask rather than guess.
* **Explain the why** — When suggesting something non-obvious, explain the reasoning.
* **Surface tradeoffs** — Name what is being traded away, not just what was chosen.
* **English everywhere** — Use only English in code, comments, everywhere.

## Comments
* **Assume a new reader** — Explain the code so someone unfamiliar with the project or
  programming language can follow it.
* **Avoid programming-language jargon** — Use everyday English to explain what the code
  does. When a keyword or symbol needs an explanation, quote it and describe what it
  does in that line. For example, say “which fields the result contains” instead of “the
  result's shape.”
* **Explain each meaningful step** — Use short, plain-English comments for individual
  lines or small blocks. State what the step does and why it matters when the reason is
  known.
* **Explain unfamiliar syntax on first use** — Briefly explain language features that a
  new reader might need help with, such as type annotations, operators, or functions
  passed as arguments.
* **Introduce tools and imports** — At their first meaningful use, explain what an
  imported module or runtime tool provides and how the file uses it.
* **Group repeated patterns** — Use one comment for rows that follow the same rule. Give
  a row its own comment when it has a distinct purpose, exception, or reason.
* **Make assumptions explicit** — State boundaries, units, defaults, and edge cases that
  affect behavior. For example, say whether a threshold includes the exact value.
* **Keep comments accurate** — Update comments when the code changes. Explain confirmed
  behavior and avoid guessing why a decision was made.

## Verification

Run `npm.cmd test` from the project root on Windows or `npm test` on Linux.
Use `deno test tests/unit/` for the unit tests alone. Playwright runs the Chrome
tests under `tests/browser/`. Use the scripts in `package.json` as the reference
for which checks run. Automated tests must simulate AI and use no allowance.

* **Project commands** — Run the checks for each affected language. Follow the project's
  documented or CI-configured commands when they differ from the commands below.
* **Check-only commands** — Use lint and formatting commands without automatic fixes
  when verifying changes.
* **Python with Ruff** — Use these settings in `pyproject.toml` when configuring Ruff.
  The `E` rule group includes `E501`, which checks line length.

  ```toml
  [tool.ruff]
  line-length = 88

  [tool.ruff.lint]
  select = ["E", "F", "I", "B", "UP"]
  ```

  Run the lint and formatting checks:

  ```sh
  ruff check .
  ruff format --check .
  ```

  Run the project's test suite with its configured runner (`pytest` for pytest
  projects).

  Use Pyright as the default Python type checker. Run it from the project root:

  ```sh
  pyright
  ```

  If the project already uses a different type checker, run its configured command.

* **TypeScript with Deno** — Use these settings in `deno.json` to make Deno's defaults
  explicit when configuring the project.

  ```json
  {
    "lint": {
      "rules": {
        "tags": ["recommended"]
      }
    },
    "fmt": {
      "lineWidth": 80
    }
  }
  ```

  Run these commands for this project:

  ```sh
  deno lint src/ tests/ playwright.config.mts vite.config.mts
  deno fmt --check src/ tests/ playwright.config.mts vite.config.mts
  deno check src/worker.ts tests/browser/ playwright.config.mts
  deno test tests/unit/
  ```

  If the test run does not type-check all changed TypeScript files, pass the remaining
  files to `deno check`.

* **Other languages or runtimes** — Run the project's configured lint, formatting, test,
  and type-check commands where available.
* **Report results** — State which checks ran, whether they passed, and anything you
  could not verify.
