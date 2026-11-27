# Step 3 — Prettier

**Goal:** code is formatted automatically and identically for everyone, so nobody discusses or reviews formatting.

## What Prettier is

An opinionated code formatter. It reads your file, throws away the original layout, and prints the code again its own way. You don't choose how to format; you only set a handful of options. Supported here: JS/TS/JSX, JSON, CSS, Markdown, YAML, HTML. Not C#/Razor (those follow `.editorconfig` and later `dotnet format`).

Why it matters in a team: no "tabs vs spaces" or "where does this bracket go" comments in reviews, and diffs only show real changes.

## Files

### `prettier.config.js`

```js
// @ts-check

// Indentation, line endings and line length come from .editorconfig.

/** @type {import("prettier").Config} */
const config = {
  singleQuote: true,
};

export default config;
```

| Line                                       | Meaning                                                                                                                     |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `// @ts-check`                             | Asks TypeScript (and VS Code) to type-check this plain JS file, so a typo like `singleQoute` is underlined.                 |
| `/** @type {import("prettier").Config} */` | A JSDoc type annotation: tells the editor the object is a Prettier config, which gives autocomplete and the check above.    |
| `singleQuote: true`                        | `'text'` instead of `"text"`. The only option we set; the common choice in the React/TS ecosystem. JSX attributes keep `"`. |
| `export default config`                    | ES module export (the root `package.json` has `type: module`).                                                              |

A `.js` config (instead of `.prettierrc.json`) allows comments and type checking.

Everything else uses Prettier's defaults: semicolons on, trailing commas where valid, 2-space indent, LF, and `printWidth` 100 from `.editorconfig`.

### Where the other options come from

Prettier reads `.editorconfig` and turns `indent_style`, `indent_size`, `end_of_line` and `max_line_length` into its own options. Proof, for any `.ts` file:

```js
{ useTabs: false, tabWidth: 2, printWidth: 100, endOfLine: 'lf', singleQuote: true }
```

Only `singleQuote` came from `prettier.config.js`. If an option were set in both files, Prettier's config would win, so we never duplicate them.

### `.prettierignore`

```
# Written by pnpm; formatting it by hand would only fight pnpm.
pnpm-lock.yaml
```

Prettier 3 already skips everything in `.gitignore` (`node_modules`, `dist`, `plans`, …). The lockfile is committed, so it needs its own entry: pnpm rewrites it on every install and would undo any formatting.

### Scripts in `package.json`

```json
"format": "prettier --write .",
"format:check": "prettier --check ."
```

- `pnpm format` rewrites files in place. Run it locally.
- `pnpm format:check` changes nothing; it lists unformatted files and exits with an error. CI and the pre-commit hook will run this.

`prettier` is a **devDependency**, pinned to an exact version: a tool for developing, never shipped to users. Exact pin = same formatting on every machine (a new Prettier version can format slightly differently).

## In VS Code

Install the **Prettier – Code formatter** extension (`esbenp.prettier-vscode`), set it as the default formatter and turn on "Format on Save". It uses the project's Prettier version from `node_modules`, so editor and CI agree.

## Redo it by hand

```bash
pnpm add -D -w prettier@<version>   # -D devDependency, -w workspace root
# write prettier.config.js and .prettierignore, add the two scripts
pnpm format                          # format everything once
pnpm format:check                    # should pass
git add -A && git commit -m "build: add prettier for code formatting"
```

## Check yourself

1. Where does Prettier get `printWidth: 100` from, given that `prettier.config.js` doesn't mention it?
2. What is the difference between `pnpm format` and `pnpm format:check`, and which one belongs in CI?
3. Why is `pnpm-lock.yaml` in `.prettierignore`, while `node_modules` is not?
4. What does the `-w` in `pnpm add -D -w prettier` mean, and what would happen without it in a workspace?
