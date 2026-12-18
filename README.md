# MarCat

A storefront prototype, built as a learning and portfolio project: a React storefront and a shared UI library, later a .NET API and a Blazor back office, deployed to AWS.

Every tool is added one step at a time, with the reasons written down, so each piece can be explained and rebuilt by hand.

**Status:** Stage 1 of 15, repo foundation (tooling, CI, conventions). No app code yet.

## Stack

| Now                                  | Planned                                     |
| ------------------------------------ | ------------------------------------------- |
| pnpm workspaces, Node 24, TypeScript | React storefront, UI library, design tokens |
| ESLint, Prettier, EditorConfig       | Storybook with axe accessibility checks     |
| commitlint, lefthook (Git hooks)     | .NET API, Blazor back office                |
| GitHub Actions CI                    | Playwright end-to-end tests, AWS deployment |

## Getting started

Prerequisites: [nvm](https://github.com/nvm-sh/nvm) (or another Node version manager) and Git.

```bash
nvm install       # Node version from .nvmrc
corepack enable   # pnpm version from package.json
pnpm install      # also installs the Git hooks
```

| Command             | What it does                      |
| ------------------- | --------------------------------- |
| `pnpm format`       | Format all files with Prettier    |
| `pnpm format:check` | Check formatting without changing |
| `pnpm lint`         | ESLint, fails on any warning      |
| `pnpm typecheck`    | TypeScript type check             |

## Repository layout

```
apps/        deployable apps (storefront, later the Blazor back office)
packages/    shared libraries (UI components, design tokens)
docs/setup/  how each tool was set up, and why
docs/adr/    architecture decision records
```

## How work is done

- One change per branch, merged through a pull request into `main` (rebase only).
- CI must pass: format, lint, typecheck, and commit messages.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/), e.g. `feat(ui): add button component`.

## Documentation

- [Setup walkthroughs](docs/setup/): one file per tool, from the pnpm workspace to CI.
- [Architecture decisions](docs/adr/): starting with [ADR-0001: pnpm monorepo](docs/adr/0001-pnpm-monorepo.md).

## Progress log

One line per working session.

- **2026-11-27:** pnpm workspace and Node 24, EditorConfig, Prettier.
- **2026-12-01:** ESLint with typescript-eslint, React hooks rules.
- **2026-12-03:** Accessibility lint rules, eslint-config-prettier, strict TypeScript config.
- **2026-12-08:** Type-aware lint rules, commitlint, lefthook Git hooks.
- **2026-12-09:** GitHub Actions CI; `ci` required to merge into `main`.
- **2026-12-11:** Ruleset fix (target branch), plan update.
- **2026-12-14:** Pull request template with accessibility checklist, ADR template.
- **2026-12-18:** ADR-0001 (pnpm monorepo), README.
