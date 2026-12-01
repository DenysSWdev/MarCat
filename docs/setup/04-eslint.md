# Step 4 — ESLint

Split into three parts, one commit each: **4a** ESLint + TypeScript, **4b** React hooks + accessibility, **4c** peace with Prettier.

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
