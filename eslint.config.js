import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["**/coverage/", "test-results/"]),
  {
    files: ["frontend/**/*.{ts,tsx}", "e2e/**/*.ts", ".claude/hooks/*.mjs", "eslint.config.js"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    rules: { complexity: ["error", 15] },
  },
  // Playwright requires `async ({}, use)` for a fixture that depends on no other.
  {
    files: ["e2e/**/*.ts"],
    rules: { "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }] },
  },
  // Only the app is React. In e2e, Playwright's `use` would be taken for React's hook.
  {
    files: ["frontend/src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
  },
);
