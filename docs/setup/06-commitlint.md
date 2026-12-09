# Step 6 — commitlint

**Goal:** every commit message follows one format, checked by a tool instead of by memory.

## Conventional Commits

A convention for commit messages:

```
type(optional scope): description

optional body: what and why

optional footer: BREAKING CHANGE: …, Refs: #12
```

| Part        | Example                        | Meaning                                                         |
| ----------- | ------------------------------ | --------------------------------------------------------------- |
| type        | `feat`, `fix`, `build`, `docs` | What kind of change. Fixed list (below).                        |
| scope       | `(basket)`, `(ui)`             | Optional: which area.                                           |
| description | `show availability warning`    | Imperative ("add", not "added"), lowercase start, no full stop. |

Types: `feat` new feature · `fix` bug fix · `docs` · `style` (formatting only) · `refactor` · `perf` · `test` · `build` (build system, dependencies) · `ci` · `chore` (maintenance) · `revert`.

Why teams use it:

- **Readable history:** `git log --oneline` tells what each commit is at a glance.
- **Machines can read it:** tools generate changelogs and pick version bumps from it (`fix` → patch, `feat` → minor, `!`/`BREAKING CHANGE` → major). See the versioning policy (Stage 2) and Changesets (after the MVP).
- **Rebase-merge keeps every commit** on `main` (our ruleset), so each message stays visible forever.

## Packages (devDependencies)

| Package                           | Role                                                                                          |
| --------------------------------- | --------------------------------------------------------------------------------------------- |
| `@commitlint/cli`                 | The checker: reads a message, applies rules, exits with an error if any fail.                 |
| `@commitlint/config-conventional` | The standard rule set for Conventional Commits (allowed types, case, length, …).              |
| `@commitlint/types`               | Type definitions for the config file, so `// @ts-check` and the type-aware lint can check it. |

Why `@commitlint/types` is listed explicitly although the CLI already depends on it: pnpm only lets a package import what **it** declares in its own `package.json` (strict `node_modules`). Something installed indirectly is not importable. This prevents "works on my machine" imports of dependencies you never declared.

## `commitlint.config.js`

```js
// @ts-check

/** @type {import('@commitlint/types').UserConfig} */
const config = {
  // Conventional Commits: `type(optional scope): description`, e.g. `build: add commitlint`.
  extends: ['@commitlint/config-conventional'],
};

export default config;
```

Same shape as `prettier.config.js`. It is a root `.js` file, so the root `tsconfig.json` type-checks it and ESLint lints it.

**Scopes are free text for now.** commitlint can restrict them to a list (`scope-enum`, e.g. `ui`, `storefront`, `api`). Decide once those packages exist (Stage 2+).

## What it accepts and rejects (real output)

| Message                                   | Result                                                   |
| ----------------------------------------- | -------------------------------------------------------- |
| `build: add commitlint`                   | accepted                                                 |
| `feat(basket): show availability warning` | accepted                                                 |
| `Added commitlint`                        | ✖ `type-empty`, `subject-empty`: no `type:` prefix       |
| `fix: Fixed the bug.`                     | ✖ `subject-case` (capital F), `subject-full-stop`        |
| `feature: add search`                     | ✖ `type-enum`: `feature` is not a type (`feat` is)       |
| `chore:add editorconfig`                  | ✖ no space after the colon, so the type isn't recognised |

All commits on `chore/repo-foundation` pass: `pnpm exec commitlint --from main --to HEAD`.

## Running it

By hand: `echo "feat: add search" | pnpm exec commitlint`. Automatically: step 7 (lefthook) runs it on every `git commit`; step 8 (CI) checks every commit in a PR.

## Check yourself

1. Write a valid commit message for adding a Button component to `packages/ui`.
2. Why is `fix: Fixed the bug.` rejected? Name both problems.
3. Why did we install `@commitlint/types` ourselves when `@commitlint/cli` already depends on it?
4. Does commitlint run automatically after this step? What makes it automatic?
