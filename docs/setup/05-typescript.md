# Step 5 — TypeScript

Two parts, one commit each: **5a** tsconfig + `typecheck`, **5b** type-aware lint rules.

## 5a — tsconfig and type checking

### What `tsconfig.json` is

The settings file for the TypeScript compiler (`tsc`): which files belong to the project and how strictly to check them. Editors read it too, so VS Code shows the same errors as `pnpm typecheck`.

`tsc` can do two jobs: **check types** and **emit JavaScript**. We only use the first (`noEmit`). Vite turns TS into JS for the browser (faster, and it bundles); `tsc` is the referee.

### Two files: a shared base + one project per folder

| File                 | Role                                                                                                            |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| `tsconfig.base.json` | Shared rules. Not a project itself (no files). Each package's `tsconfig.json` will `"extends"` it.              |
| `tsconfig.json`      | The **root project**: type-checks the config files in the repo root (`eslint.config.js`, `prettier.config.js`). |

Why a base file: on Stage 2, `packages/ui` gets its own `tsconfig.json` (adding JSX and browser types). Without a shared base, every package would copy the strict settings, and they would drift apart. Same single-source idea as `.editorconfig`.

tsconfig files are JSON **with comments** (JSONC), so each option is explained in place.

### `tsconfig.base.json`

| Option                            | Meaning and reason                                                                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `target: es2024`, `lib: [es2024]` | Which JavaScript features exist (e.g. `Object.groupBy`). Node 24 and current browsers support ES2024. Browser APIs (`document`, `window`) are added per package (`lib: ["DOM"]`), not here. |
| `module: preserve`                | Leave `import`/`export` as written and resolve them like a bundler (Vite) does: no file extensions needed, `package.json` `exports` respected.                                              |
| `moduleDetection: force`          | Every file is its own module, so two files can each declare `const total` without clashing.                                                                                                 |
| `verbatimModuleSyntax`            | Type-only imports must say so: `import type { Line } from './basket'`. Bundlers can then drop them safely without understanding types.                                                      |
| `noUncheckedSideEffectImports`    | `import './styles.css'` must point at a file that exists; otherwise a typo fails silently.                                                                                                  |
| `types: []`                       | Don't load every `@types/*` package automatically. Each package opts in to what it needs (e.g. `node`, `vite/client`).                                                                      |
| `strict`                          | One switch for a family of checks: `noImplicitAny`, `strictNullChecks`, and more. The baseline for any serious TS project.                                                                  |
| `noUncheckedIndexedAccess`        | `array[i]` and `record[key]` have type `T \| undefined`: the item might not exist. Forces handling the empty case instead of asserting it away with `!`.                                    |
| `noEmit`                          | Check only; never write `.js` files.                                                                                                                                                        |
| `skipLibCheck`                    | Don't type-check `.d.ts` files in `node_modules`: much faster, and library type bugs are not ours to fix.                                                                                   |

Not included: `exactOptionalPropertyTypes` (in TypeScript's own `--init` template). It makes `prop?: string` reject an explicit `undefined`, which clashes with many React libraries' props. Can be revisited.

### `tsconfig.json` (root)

```jsonc
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "module": "nodenext", // root config files are run directly by Node, not bundled
    "allowJs": true, // include .js files…
    "checkJs": true, // …and type-check them
  },
  "include": ["*.js"], // root folder only; packages get their own tsconfig
}
```

`*.js` (not `**/*.js`) means only the root folder. `tsc --listFilesOnly` confirms: `eslint.config.js`, `prettier.config.js`.

### Script

```json
"typecheck": "tsc"
```

`tsc` without arguments uses `./tsconfig.json`. `noEmit` comes from the base, so nothing is written. CI will run it. On Stage 2 it grows to check every package.

### What it catches (real output)

```ts
const first = lines[0];
return first.price;             // TS18048: 'first' is possibly 'undefined'  (noUncheckedIndexedAccess)
return prices['EUR'] * 0.9;     // TS2532: Object is possibly 'undefined'     (noUncheckedIndexedAccess)
function total(lines: Line[], discount) {
                                // TS7006: 'discount' implicitly has an 'any' type  (strict → noImplicitAny)
```

And the `@ts-expect-error` from step 4c is now verified by `tsc`: removing it gives `TS7016: Could not find a declaration file for module 'eslint-plugin-jsx-a11y'`.

### Redo it by hand

```bash
pnpm exec tsc --init    # see TypeScript's recommended starting options, then write your own
# write tsconfig.base.json and tsconfig.json, add "typecheck": "tsc"
pnpm typecheck
```

### Check yourself (5a)

1. Why do we have both `tsconfig.base.json` and `tsconfig.json`? What will `packages/ui/tsconfig.json` look like at the top?
2. If Vite produces the JavaScript, what is `tsc` for, and what does `noEmit` do?
3. With `noUncheckedIndexedAccess`, what is the type of `prices[0]` for `prices: number[]`, and how do you use it safely?
4. Why does the root tsconfig use `module: nodenext` while the base uses `preserve`?

## 5b — Type-aware lint rules

### What changes

Until now ESLint saw each file's text and structure only. With `projectService`, typescript-eslint asks TypeScript for the **type of every value**, which unlocks rules that are impossible without types.

```js
extends: [
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,    // was: strict
  tseslint.configs.stylisticTypeChecked, // was: stylistic
],
languageOptions: {
  parserOptions: {
    projectService: true,
    tsconfigRootDir: import.meta.dirname,
  },
},
```

| Part                   | Meaning                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `*TypeChecked` presets | The same rules as before **plus** the ones that need types.                                                                                                  |
| `projectService: true` | For each file, find the nearest `tsconfig.json` that includes it and use that project's types (the same service VS Code uses). Works across packages.        |
| `tsconfigRootDir`      | Where to start looking: the repo root. `import.meta.dirname` is the folder of `eslint.config.js` (a Node API, hence `types: ["node"]` in the root tsconfig). |

**Every linted TS file must belong to a tsconfig.** A file no tsconfig includes can't get types, and ESLint fails with a parsing error. On Stage 2, `packages/ui/tsconfig.json` must include everything in that package.

### Types that were missing

The stricter rules immediately found two `any` sources in `eslint.config.js`:

| Error                                          | Fix                                                                                                                                                                               |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `jsxA11y` is `any` (`no-unsafe-member-access`) | `@types/eslint-plugin-jsx-a11y` (community types from DefinitelyTyped). The `@ts-expect-error` from step 4c then reported itself as unused and was removed.                       |
| `import.meta.dirname` unknown                  | `@types/node` (version 24, to match our Node) plus `"types": ["node"]` in the root `tsconfig.json` only. App packages don't get Node types: browser code shouldn't use Node APIs. |

`@types/*` packages contain only type descriptions (`.d.ts`), no code. DefinitelyTyped is the community repository that publishes them for libraries that ship without types.

### What it catches (real output)

```ts
saveBasket(lines);                    // no-floating-promises: promise never awaited, errors vanish
`${lines.length + 'items'}`           // restrict-plus-operands: number + string
const count = 0; count ? '' : '…'     // no-unnecessary-condition: always falsy
if (line && line.price)               // prefer-optional-chain: line?.price
```

`no-floating-promises` is the most valuable: an un-awaited `fetch` that fails produces no error anywhere. Fix with `await`, or `void saveBasket(lines)` to say "fire and forget, on purpose".

### Cost (measured)

| Lint mode            | Time (`eslint .`, 2 root files) |
| -------------------- | ------------------------------- |
| Plain (step 4)       | ~0.4 s                          |
| Type-aware (step 5b) | ~0.8 s                          |

About 2× here. On big monorepos it can reach minutes; the fixes are linting only staged files in the pre-commit hook, caching per package in CI (Turborepo later), and TypeScript 7 (~10× faster type checking) once typescript-eslint supports it.

### Check yourself (5b)

1. What can a type-aware rule see that a plain rule can't? Give one example.
2. What does `projectService: true` do, and what happens to a `.ts` file that no tsconfig includes?
3. Why does only the root tsconfig get `types: ["node"]`, not the base?
4. `saveBasket(lines)` returns a promise. What does `no-floating-promises` want, and what are the two ways to satisfy it?
