// @ts-check
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  // Generated output is never linted.
  globalIgnores(['**/dist', '**/coverage']),

  // All JavaScript and TypeScript files.
  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    extends: [
      js.configs.recommended, // ESLint's core rules for likely bugs
      tseslint.configs.strict, // TypeScript rules: likely bugs + risky patterns
      tseslint.configs.stylistic, // TypeScript rules: one consistent way to write things
    ],
    rules: {
      // Always === / !==. Loose == converts types first ('0' == 0 is true).
      eqeqeq: ['error', 'always'],
    },
  },
);
