import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  // Generated from the backend by `npm run api:types`, and build or test output.
  globalIgnores(['frontend/src/api/schema.d.ts', '**/dist/', '**/coverage/']),
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  jsxA11y.flatConfigs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      complexity: ['error', 15],
      // It warns that the React Compiler cannot optimize TanStack Table, and this project does not use the compiler.
      'react-hooks/incompatible-library': 'off',
    },
  },
);
