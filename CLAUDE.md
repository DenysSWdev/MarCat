# MarCat

Interview-prep storefront prototype. The owner must be able to explain and rebuild every piece, so the process matters as much as the result.

## Working agreement

- Set up tooling **one step at a time**: one tool or config per step, one commit per step.
- For each step: explain every file and option, then quiz the owner. Move to the next step only after they say it is clear.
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
