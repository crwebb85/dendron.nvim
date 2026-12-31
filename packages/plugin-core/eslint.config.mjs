import { defineConfig } from "eslint/config";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import globals from "globals";
import tsParser from "@typescript-eslint/parser";
import rootConfig from "../../eslint.config.cjs";

export default defineConfig([
  ...rootConfig,
  {
    plugins: {
      "@typescript-eslint": typescriptEslint,
    },

    languageOptions: {
      globals: {
        ...globals.mocha,
      },

      parser: tsParser,
      ecmaVersion: 6,
      sourceType: "module",
    },

    rules: {
      "prefer-arrow-callback": 0,
      "func-names": "off",
      "no-useless-constructor": "off",
      "no-empty-function": "off",
    },
  },
]);
