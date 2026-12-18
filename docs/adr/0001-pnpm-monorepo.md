# ADR-0001: pnpm monorepo

- Status: Accepted
- Date: 2026-12-18

## Context

MarCat is made of several parts that change together:

- `packages/tokens`: design tokens (CSS variables + Tailwind theme)
- `packages/ui`: the React component library, built on the tokens
- `apps/storefront`: the React app that uses the component library
- `apps/backoffice`: the Blazor app, which uses the tokens' generated CSS
- `services/api`: the .NET API, whose OpenAPI types the storefront generates
- `infra`: AWS CDK stacks

A typical change touches more than one part. For example, a new colour token
changes `tokens`, then a component in `ui`, then a page in `storefront`.
The project has one developer with limited time, so it needs one place to make, review
and test such changes together, and one CI pipeline.

Later, the `tokens` and `ui` packages should be publishable, so apps outside
this repo can install them.

## Options considered

1. **Separate repositories (polyrepo)**: one repo per package.
   - Pro: clear boundaries, independent releases.
   - Con: every cross-package change needs publish → bump version → update,
     repeated per repo. Too slow for one person; CI duplicated.
2. **One repo, one package.json, no workspaces**: import by relative paths.
   - Pro: simplest setup.
   - Con: no real package boundaries: `ui` could import app code by accident,
     and the packages could never be published as they are.
3. **One repo with npm or Yarn workspaces**.
   - Pro: built into the tools most people already use.
   - Con: npm hoists all dependencies to the root, so a package can use a
     library it never declared ("phantom dependency") and only break once
     published. Yarn's Plug'n'Play mode still has compatibility issues with
     some tools.
4. **One repo with pnpm workspaces** (chosen).
5. **pnpm workspaces + a build orchestrator (Turborepo or Nx)**.
   - Pro: caches builds and tests, so CI only reruns what changed.
   - Con: extra configuration and concepts to learn; with 4–5 small packages
     that build in seconds, caching saves almost nothing yet.

## Decision

We use one repository with **pnpm workspaces** for all JavaScript and
TypeScript packages, without Turborepo or Nx for now.

pnpm is strict: a package can only import what it declares in its own
`package.json`. That catches missing dependencies during development
instead of after publishing, which matters for a design system that other
apps will install. It is also fast and disk-efficient in CI, links local
packages with `workspace:*`, and can run scripts in dependency order
(`pnpm -r run build`) or only for selected packages (`--filter`).

pnpm also protects against supply-chain attacks: `minimumReleaseAge` waits
before installing brand-new releases (it has already held back two), and
dependencies may not run install scripts unless they are listed in
`allowBuilds`.

The pnpm version is pinned in the `packageManager` field and enabled with
Corepack, so every machine and CI run uses the same version. The .NET
projects live in the same repository but are managed by the .NET
solution, not by pnpm.

## Consequences

Positive:

- A change across tokens, components and pages is one branch, one PR,
  one CI run.
- Shared configuration (TypeScript base config, ESLint, Prettier,
  commitlint) is defined once at the root.
- Packages behave like real published packages from day one, so
  publishing them later (e.g. with Changesets) needs no restructuring.

Negative:

- Contributors must use pnpm; npm or yarn commands will not work.
- A few tools expect npm's flat `node_modules` and may need a setting in
  `pnpm-workspace.yaml` (e.g. `public-hoist-pattern`) to find their dependencies.
- Two toolchains in one repo: pnpm for JavaScript/TypeScript and the .NET
  SDK for the API and Blazor, each with its own install and CI steps.
- Without an orchestrator, CI checks every package on every PR, even when
  only one changed.

Revisit when:

- CI takes longer than about 5 minutes, or the repo grows beyond about
  8 packages: add Turborepo (one `turbo.json`, no restructuring needed).
- Another team needs `tokens` or `ui`: publish them with Changesets to
  GitHub Packages or AWS CodeArtifact.
