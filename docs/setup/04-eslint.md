# Step 4 — ESLint

Split into four parts, one commit each: **4a** ESLint + TypeScript, **4b** React hooks, **4c** accessibility, **4d** peace with Prettier.

## What linting is

A **linter** reads your code without running it and reports patterns that are likely bugs or risky: an unused variable, a hook called inside an `if`, an image without `alt`. It is about **code quality**. Prettier is about **layout**. TypeScript's compiler (`tsc`, step 5) is about **types**. Three tools, three jobs:

| Problem in the code                    | Who catches it     |
| -------------------------------------- | ------------------ |
| Wrong indentation, long lines          | Prettier           |
| Comparing a number with a string       | TypeScript (`tsc`) |
| Unused variable, `any`, unsafe pattern | ESLint             |

## 4a — ESLint + typescript-eslint

### Packages (all devDependencies, exact pins)

| Package             | What it is                                                                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `eslint`            | The linter itself: finds files, runs rules, prints problems.                                                         |
| `@eslint/js`        | ESLint's own rule sets for plain JavaScript (`js.configs.recommended`). Shipped separately from the engine.          |
| `typescript-eslint` | Teaches ESLint to read TypeScript (a **parser**) and adds TypeScript-specific rules (a **plugin**), plus ready sets. |
| `typescript`        | The TypeScript compiler. `typescript-eslint` uses it to parse TS. Also used by `tsc` in step 5.                      |

**Version notes**

- ESLint **10**, not 9: ESLint 9 is end-of-life (no more security fixes).
- TypeScript **6.0**, not 7: TypeScript 7 (the rewrite in Go) is out, but `typescript-eslint` supports only `<6.1` so far. Revisit when it adds TS 7 support.

### `eslint.config.js`

```js
// @ts-check
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(globalIgnores(['**/dist', '**/coverage']), {
  files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
  extends: [js.configs.recommended, tseslint.configs.strict, tseslint.configs.stylistic],
});
```

**Flat config.** ESLint's config is a list of config objects. For each file, ESLint walks the list and applies every object whose `files` matches; later objects override earlier ones (same idea as `.editorconfig` sections). The old `.eslintrc` format is gone since ESLint 9.

| Part                         | Meaning                                                                                                                                                     |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defineConfig(...)`          | Helper from ESLint: gives type checking/autocomplete for the config and supports `extends`.                                                                 |
| `globalIgnores([...])`       | Files ESLint never looks at. `node_modules` and `.git` are ignored by default. ESLint does **not** read `.gitignore`, so generated folders are listed here. |
| `files`                      | Which files this object applies to: every JS/TS flavour, including `.jsx`/`.tsx`.                                                                           |
| `js.configs.recommended`     | ESLint's core rules for likely bugs (unreachable code, duplicate keys, …).                                                                                  |
| `tseslint.configs.strict`    | TypeScript rules: everything in `recommended` plus stricter ones (no `any`, no non-null `!`, …). Chosen because a new codebase can afford to be strict.     |
| `tseslint.configs.stylistic` | One consistent way to write TS (`for-of` over index loops, `interface` vs `type` consistency). Not formatting: Prettier does layout.                        |

**Extra rule: `eqeqeq`.** Not in any recommended set. `'always'` requires `===`/`!==`: loose `==` converts types before comparing (`'0' == 0` is `true`).

### Common questions

- **Isn't `any` TypeScript's job?** `tsc` only rejects _implicit_ `any` (a parameter without a type, under `strict`). Writing `any` explicitly is valid TypeScript: it means "stop checking this". ESLint's `no-explicit-any` is what forbids writing it.
- **What is `!` after a value?** The non-null assertion: `prices[i]!` tells TypeScript "trust me, this is not `null`/`undefined`" and removes that from the type, with no runtime check. If you are wrong, the app crashes at runtime (`Cannot read properties of undefined`). `strict` forbids it because it silences the compiler instead of handling the case. Use a real check instead: `if (!item) return`, `item?.value`, `item ?? fallback`.
- **What if I need an index loop?** `prefer-for-of` only fires when the index is used _just_ to read the current element. If you use `i` for anything else (`prices[i + 1]`, `i % 2`, printing the position), the rule stays quiet. `for (const [i, price] of prices.entries())` gives both.

**Not yet: type-aware rules.** `typescript-eslint` can also use full type information (e.g. "this promise is never awaited"). That needs a `tsconfig.json`, which comes in step 5. We switch to the type-checked rule sets then.

### Script

```json
"lint": "eslint . --max-warnings=0"
```

`--max-warnings=0`: warnings also fail the run. Otherwise warnings pile up unread. CI runs `pnpm lint`.

### What it catches (real output)

```ts
const unused = 1;                                     // no-unused-vars
export function total(prices: any[]) {                // no-explicit-any
  for (let i = 0; i < prices.length; i++) sum += prices[i]!.value;
                                                      // prefer-for-of, no-non-null-assertion
  if (sum == '0') return sum;                         // NOT caught by ESLint: tsc's job (step 5)
```

### Redo it by hand

```bash
pnpm add -D -w eslint @eslint/js typescript-eslint typescript
# write eslint.config.js, add the lint script
pnpm lint
```

### Check yourself (4a)

1. What is the difference between what ESLint, Prettier and `tsc` each catch? One example each.
2. Why do we need the `typescript-eslint` package at all? What can't plain ESLint do?
3. A file `apps/storefront/dist/index.js` exists. Will ESLint lint it, and why?
4. What does `--max-warnings=0` change, and why is it useful in CI?

## 4b — React hooks (`eslint-plugin-react-hooks`)

### Why

Hooks (`useState`, `useEffect`, custom `useBasket`) only work if React can match them by **call order**: on every render, the same hooks in the same order. A hook inside an `if`, a loop or after an early `return` breaks that silently. The plugin is maintained by the React team and encodes their rules.

### Config

```js
{
  files: ['{apps,packages}/**/*.{js,jsx,ts,tsx}'],
  extends: [reactHooks.configs.flat.recommended],
},
```

- A **second config object**: for files under `apps/` or `packages/`, ESLint applies the first object (core + TS rules) **and** this one.
- `.ts` too, not only `.tsx`: custom hooks are often plain TypeScript files (`useBasket.ts`) and must follow the same rules.
- Root config files (`eslint.config.js`, …) are excluded: no React there.

### Rules in `recommended` (v7)

| Rule                                                       | Catches                                                                                                                                              |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rules-of-hooks`                                           | Hook called conditionally, in a loop, after an early return, or outside a component/hook.                                                            |
| `exhaustive-deps` (warning)                                | A value used inside `useEffect`/`useMemo`/`useCallback` but missing from the dependency list.                                                        |
| `set-state-in-effect`, `purity`, `refs`, `immutability`, … | Patterns the React Compiler can't optimise or that cause extra renders (setState directly in an effect, reading refs during render, mutating props). |

`exhaustive-deps` is a warning in the preset, but our `--max-warnings=0` makes it fail the run anyway.

Version 7 includes the React Compiler's checks, which is why it brings ~40 packages (Babel, used to analyse components).

### What it catches (real output)

```tsx
if (show) {
  const [open] = useState(false);
} // rules-of-hooks
useEffect(() => {
  setName(`user ${userId}`);
}, []);
//                ^ set-state-in-effect          ^ exhaustive-deps: userId missing

// useCounter.ts
if (!enabled) return 0;
const [count] = useState(0); // rules-of-hooks: after early return
```

### Check yourself (4b)

1. Why must hooks always be called in the same order? What goes wrong with a hook inside an `if`?
2. Why does the hooks config match `.ts` files and not only `.tsx`?
3. `exhaustive-deps` is a warning in the preset. Will `pnpm lint` still fail on it, and why?
4. For `apps/storefront/src/App.tsx`, which config objects apply?

## 4c — Accessibility (`eslint-plugin-jsx-a11y`)

### Why

Checks JSX markup for accessibility problems while you write it: images without `alt`, links used as buttons, clickable `<div>`s that keyboards can't reach, empty headings, invalid ARIA. 34 rules. The real storefront's audit found exactly these problems.

### Choosing the original over the fork

|                  | `eslint-plugin-jsx-a11y` (chosen)                    | `eslint-plugin-jsx-a11y-x` (fork) |
| ---------------- | ---------------------------------------------------- | --------------------------------- |
| Weekly downloads | ~58 million                                          | ~0.6 million                      |
| Last release     | Oct 2024                                             | May 2026                          |
| ESLint 10        | Not declared; PRs #1079/#1081 open. Works (verified) | Declared                          |

Chosen: the original, the de facto standard (used by Next.js, Airbnb config), with far more users finding bugs. The cost is one documented exception (below). Exit plan: the fork has the same rules; switching is a one-line import change.

Why relying on a slow-moving plugin is acceptable here: ARIA/HTML rules change slowly; it breaks loudly (CI red), not silently; it is a dev tool, never shipped to users; and lint is only the first a11y layer (axe in Storybook on Stage 2, axe in Playwright on Stage 14, manual PR checklist).

### The peer-dependency exception (`pnpm-workspace.yaml`)

```yaml
peerDependencyRules:
  allowedVersions:
    # jsx-a11y 6.10.2 declares ESLint <=9 but works on ESLint 10 (verified in step 4c).
    # Remove when jsx-a11y releases ESLint 10 support (PRs #1079 / #1081).
    eslint-plugin-jsx-a11y>eslint: '10'
```

A **peer dependency** is a package a plugin expects you to have installed yourself (a plugin for ESLint needs _your_ ESLint). The plugin declares which versions it supports; pnpm warns when yours is outside that range. `eslint-plugin-jsx-a11y>eslint: '10'` means "for jsx-a11y's peer `eslint`, also accept 10". Every exception carries a reason and a removal condition.

### Config

```js
// @ts-expect-error -- jsx-a11y ships no TypeScript types
import jsxA11y from 'eslint-plugin-jsx-a11y';
…
{
  files: ['{apps,packages}/**/*.{jsx,tsx}'],
  extends: [jsxA11y.flatConfigs.recommended],
},
```

- Third config object, narrower than hooks: only `.jsx`/`.tsx`, because the rules need markup.
- `@ts-expect-error`: the plugin has no type definitions, so `// @ts-check` would flag the import. `@ts-expect-error` silences exactly that error and **itself fails if the error ever disappears** (e.g. the plugin adds types), so it can't go stale. `@ts-ignore` is banned by `tseslint.configs.strict`; a description after `--` is required. **Update (step 5b):** community types exist (`@types/eslint-plugin-jsx-a11y`); installing them made TypeScript report `Unused '@ts-expect-error' directive`, exactly as designed, and the comment was removed.

### `recommended` vs `strict`

`strict` turns the same rules on but drops exceptions for legitimate ARIA patterns. Of the 7 differences, most are like these:

| Pattern                                      | recommended | strict |
| -------------------------------------------- | ----------- | ------ |
| `<ul role="listbox">` / `<li role="option">` | allowed     | error  |
| `<div role="tabpanel" tabIndex={0}>`         | allowed     | error  |
| `onKeyDown` on a `role="dialog"`             | allowed     | error  |

Those patterns are what the WAI-ARIA Authoring Practices recommend for listboxes, tabs and dialogs, so `strict` would force disable comments on correct code. Chosen: **`recommended`**.

### What it catches (real output)

```tsx
<img src="/products/123.jpg" />                          // alt-text
<a href="javascript:void(0)" onClick={onAdd}>Add</a>     // anchor-is-valid: anchor used as a button
<div onClick={onAdd}>Quick buy</div>                     // click-events-have-key-events,
                                                         // no-static-element-interactions
<h3></h3>                                                // heading-has-content
<input type="number" />                                  // NOT caught: label may be elsewhere
```

### Limits

Lint sees source code only, one file at a time. It can't check colour contrast, the rendered page (a `<label htmlFor>` in another component), focus order, or whether `alt` text is meaningful. Those are covered by axe (Storybook, Playwright) and manual testing.

### Check yourself (4c)

1. What is a peer dependency, and what exactly does `eslint-plugin-jsx-a11y>eslint: '10'` allow?
2. Why does the a11y config match only `.jsx`/`.tsx`, while hooks also match `.ts`?
3. Why `@ts-expect-error` and not `@ts-ignore` above the import?
4. Name one problem jsx-a11y can't catch, and which later tool will.

## 4d — Peace with Prettier (`eslint-config-prettier`)

### Why

Some ESLint rules are about layout (indentation, quotes, semicolons, line breaks). If one is on and disagrees with Prettier, they fight: Prettier formats, ESLint complains, you "fix" it, Prettier changes it back. Division of labour: **Prettier owns layout, ESLint owns quality.** `eslint-config-prettier` is a config (no rules of its own) that switches off every rule that touches layout.

### Config

```js
import prettier from 'eslint-config-prettier/flat';
…
  // Must stay last: turns off any rule above that would fight Prettier over formatting.
  prettier,
```

It must be **last**: later config objects override earlier ones, so it can only switch off what came before it.

### What it changes today (honest numbers)

Its own check (`pnpm exec eslint-config-prettier <file>`) found **no conflicting rules** in our setup, only one "special" rule: `no-unexpected-multiline` (from `js.configs.recommended`), which can clash with Prettier in rare cases; it is now off. The final config shows ~380 rules "off", but almost all of them were never on: the package lists every known formatting rule from ESLint and popular plugins.

Modern presets no longer include formatting rules (ESLint and typescript-eslint moved them out), so today it is mostly **insurance**: any plugin added later that carries formatting rules is neutralised automatically, as long as `prettier` stays last.

Not to be confused with `eslint-plugin-prettier`, which runs Prettier _inside_ ESLint and reports formatting as lint errors. Prettier's own docs advise against it (slow, noisy red squiggles for spacing). We run Prettier separately (`pnpm format:check`).

Version 10.1.9: the one pnpm's `minimumReleaseAge` held back on 27 Nov because it was hours old. It is a week old now, so it installs without an exception.

### Check yourself (4d)

1. Why must `prettier` be the last item in the config?
2. What is the difference between `eslint-config-prettier` and `eslint-plugin-prettier`, and which do we use?
3. Today it switches off only one rule that was actually on. Why keep it?
