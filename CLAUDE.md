# MarCat

Storefront prototype, built as a learning and portfolio project. The owner must be able to explain and rebuild every piece, so the process matters as much as the result.

## Working agreement

- Set up tooling **one step at a time**: one tool or config per step, one commit per step.
- Before a step starts, the owner asks their questions; write files only after they say go.
- For each step: explain every file and option, then quiz the owner. Move to the next step only after they say it is clear.
- Show the full diff and get the owner's approval before every commit or amend, auto mode included.
- Each step also adds a section to this file (conventions + reasons) and a detailed walkthrough in `docs/setup/`.
- Commits follow Conventional Commits. Work on a branch; `main` accepts rebase-merged PRs only.

## Setup log

Detailed walkthroughs (what, why, how to redo it by hand) live in `docs/setup/`. Read the relevant one before changing that tool's config.

### 1. pnpm workspace and Node version — [docs/setup/01-pnpm-workspace.md](docs/setup/01-pnpm-workspace.md)

- Node is pinned by `.nvmrc` (major `24`, current LTS). CI reads the same file. Run `nvm use` before any command.
- pnpm is pinned by `packageManager` in the root `package.json` and run through Corepack. Use that version, never a global pnpm.
- Monorepo layout: deployable apps in `apps/*`, shared libraries in `packages/*`. Local packages depend on each other with `workspace:*`.
- The root `package.json` is `private` and `type: module`: config files use `import`/`export`.
- `pnpm-lock.yaml` is committed; CI installs with `--frozen-lockfile`.
- `plans/` is git-ignored on purpose: private interview notes stay out of the public repo.

### 2. EditorConfig — [docs/setup/02-editorconfig.md](docs/setup/02-editorconfig.md)

- `.editorconfig` is the single source for indentation, line endings (LF), charset and final newline across all file types, including C# and Razor (4 spaces).
- Prettier reads it: keep indent, line-ending and line-length settings out of the Prettier config.

### 3. Prettier — [docs/setup/03-prettier.md](docs/setup/03-prettier.md)

- Formatting is Prettier's job; never hand-format or argue style. Run `pnpm format` before committing; CI runs `pnpm format:check`.
- `prettier.config.js` holds only options EditorConfig can't express (`singleQuote`). Line length is 100, set in `.editorconfig`.

### 4. ESLint — [docs/setup/04-eslint.md](docs/setup/04-eslint.md)

- Flat config in `eslint.config.js`: core recommended + typescript-eslint `strict` and `stylistic`. Fix lint errors; disable a rule inline only with a comment saying why.
- `pnpm lint` fails on warnings too (`--max-warnings=0`).
- ESLint 10 (9 is EOL). TypeScript stays on 6.0 until typescript-eslint supports 7.
- ESLint ignores are in `globalIgnores`; it does not read `.gitignore`.
- React hooks rules (`eslint-plugin-react-hooks`, React team) apply to `.js/.jsx/.ts/.tsx` under `apps/` and `packages/`: custom hooks in `.ts` files count too.
- Accessibility rules (`eslint-plugin-jsx-a11y`, `recommended`) apply to `.jsx/.tsx` under `apps/` and `packages/`. It declares ESLint <=9; the ESLint 10 peer exception in `pnpm-workspace.yaml` is intentional: remove it once jsx-a11y supports ESLint 10. Every dependency exception needs a reason and a removal condition.
- `eslint-config-prettier` must stay the **last** item in `eslint.config.js`. Prettier owns layout, ESLint owns quality; never add `eslint-plugin-prettier`.

### 5. TypeScript — [docs/setup/05-typescript.md](docs/setup/05-typescript.md)

- Shared compiler settings live in `tsconfig.base.json`; every package's `tsconfig.json` extends it and only adds what it needs (JSX, DOM, types). Keep strictness in the base.
- `strict` + `noUncheckedIndexedAccess`: handle `undefined` from `array[i]` / `record[key]` with a real check, not `!`.
- `tsc` only type-checks (`noEmit`); Vite builds. `pnpm typecheck` runs it; the root project covers the root `*.js` config files.
- ESLint is type-aware (`strictTypeChecked`, `stylisticTypeChecked`, `projectService`): every linted TS file must be included by some `tsconfig.json`.
- Node types (`@types/node`) only where code runs in Node (root config files); never in browser packages. Prefer `@types/*` packages over `@ts-expect-error` for untyped libraries.

### 6. commitlint — [docs/setup/06-commitlint.md](docs/setup/06-commitlint.md)

- Commit messages are checked against `@commitlint/config-conventional`: `type(scope): description`, imperative, lowercase, no full stop.
- Scopes are free text for now; a `scope-enum` list comes once packages exist.
- pnpm is strict: import only packages declared in your own `package.json`, even if they are installed indirectly.

### 7. lefthook — [docs/setup/07-lefthook.md](docs/setup/07-lefthook.md)

- Git hooks live in `lefthook.yml`. `pre-commit`: Prettier (`--write`, re-staged) then ESLint on staged files. `commit-msg`: commitlint.
- Hooks install through the root `prepare` script on `pnpm install`. Dependencies run no install scripts: `allowBuilds` in `pnpm-workspace.yaml` lists each one explicitly, denied unless there is a reason.
- `tsc` is not in the hooks (whole-project check, too slow); CI runs it.
- Fix the hook failure instead of `--no-verify`; CI runs the same checks.

### 8. CI — [docs/setup/08-ci.md](docs/setup/08-ci.md)

- `.github/workflows/ci.yml`, one job named `ci` (the `protect-main` ruleset requires that name: don't rename it). Runs on PRs and on pushes to `main`.
- Steps reuse the package scripts (`format:check`, `lint`, `typecheck`), so CI and laptop check the same way. commitlint checks every commit in a PR.
- Actions are pinned to a commit SHA with the version in a comment. `permissions: contents: read` unless a job needs more.
- Pass `${{ }}` values to scripts through `env`, never inline in `run:`.

### 9. PR template — [docs/setup/09-pr-template.md](docs/setup/09-pr-template.md)

- `.github/pull_request_template.md` pre-fills every PR (from `main` only). Fill in "What and why" and "How to check"; the reason for a change lives in the PR.
- UI changes go through the manual accessibility checklist (keyboard, focus, screen reader, forms, zoom, colour, motion): the part lint and axe can't judge. No UI change: write "No UI changes".
- The checklist holds only what CI can't check.
