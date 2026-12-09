// @ts-check
import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default defineConfig(
  // Generated output is never linted.
  globalIgnores(['**/dist', '**/coverage']),

  // All JavaScript and TypeScript files.
  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    extends: [
      js.configs.recommended, // ESLint's core rules for likely bugs
      tseslint.configs.strictTypeChecked, // TypeScript rules: likely bugs + risky patterns, using types
      tseslint.configs.stylisticTypeChecked, // TypeScript rules: one consistent way to write things, using types
    ],
    languageOptions: {
      parserOptions: {
        // Give ESLint the types: each file is checked with the tsconfig that includes it.
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Always === / !==. Loose == converts types first ('0' == 0 is true).
      eqeqeq: ['error', 'always'],
    },
  },

  // React hooks: components (.jsx/.tsx) and custom hooks (often plain .ts, e.g. useBasket.ts).
  // Only app and package code; root config files have no React.
  {
    files: ['{apps,packages}/**/*.{js,jsx,ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
  },

  // Accessibility: checks JSX markup (alt text, labels, keyboard support, valid ARIA).
  // Only .jsx/.tsx: the rules need markup to look at.
  {
    files: ['{apps,packages}/**/*.{jsx,tsx}'],
    extends: [jsxA11y.flatConfigs.recommended],
  },

  // Must stay last: turns off any rule above that would fight Prettier over formatting.
  prettier,
);
