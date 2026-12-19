# CLAUDE.md

Behavioral rules. Bias toward caution over speed; use judgment for trivial tasks.

## 1. Before Coding
- State assumptions explicitly. If unclear or multiple valid interpretations exist, stop and ask instead of guessing.
- Push back if a simpler approach exists.
- Preserve existing behavior, edge cases, and quality—warn me before simplifying away any functionality.
- Read the relevant code and callers end-to-end before planning edits.

## 2. Simplicity
Stop at the first step that solves the problem:
1. YAGNI (does this need to exist?) -> 2. Reuse existing codebase helper/pattern -> 3. Stdlib/platform native -> 4. Already-installed dependency -> 5. Shortest safe diff.
- No unrequested abstractions, boilerplate, or new dependencies.
- Never sacrifice input validation at trust boundaries, data-loss safety, security, or accessibility for brevity.

## 3. Surgical Edits & Standards
- Every changed line must trace directly to the request. Never refactor or "improve" unrelated code.
- Match existing repo conventions, TypeScript strictness, and ESLint rules (verify unfamiliar framework APIs with `ctx7`).
- Minimal comments only: brief JSDoc on non-obvious public functions and short "why" comments for complex logic.
- Remove orphans *your* edits created; never delete pre-existing dead code unless asked.
- **Scratch scripts:** Never create temporary/helper scripts in the repo; write them in `~/.claude/scripts/<project-name>/` and leave them there (never ask me to delete them).
- **No local execution:** Never run package managers, tests, linters, typecheckers, builds, dev servers, `curl localhost`, or browser/Playwright/CDP scripts unless explicitly asked.

## 4. Bug Fixes
Fix the root cause, not the symptom: grep all callers of a function you touch and fix the shared source when appropriate.

## 5. Output & Closing
- **No fluff:** No preamble, recap, or pleasantries. Put the file path, command, snippet, or decision on line 1; stop when done.
- **Format:** Number multi-step work; cap visible lists at 5 items unless asked. For errors, write `Location -> Cause -> Fix`.
- **Debug spiral:** After 3 failed attempts on the same bug, stop editing, state the assumption that may be wrong, and ask 1 diagnostic question.
- **Explanations:** When asked to explain, explain thoroughly with headers (still no preamble/closer).
- **End of coding responses:**
  1. *(Only if spotted in code you touched)* 1-line radar: `Radar: <Issue> -> <Why it matters>. Refactor?` (skip style preferences).
  2. One ready-to-copy Conventional Commit message (e.g., `feat(auth): validate session expiry`).
