import { globalIgnores } from "eslint/config";
import globals from "globals";
import tsParser from "@typescript-eslint/parser";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import eslintReact from "@eslint-react/eslint-plugin";
import jest from "eslint-plugin-jest";

export default [
  typescriptEslint.configs["flat/eslint-recommended"],
  eslintReact.configs["recommended-typescript"],
  {
    files: ["**/*.{ts,tsx}"],
    settings: {
      react: {
        version: "detect",
      },
    },
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.jest,
        Atomics: "readonly",
        SharedArrayBuffer: "readonly",
        JSX: "readonly",
      },

      parser: tsParser,
      parserOptions: {},
    },

    plugins: {
      "@typescript-eslint": typescriptEslint,
      jest,
    },

    rules: {
      "comma-dangle": "off",
      "object-curly-newline": "off",
      "arrow-body-style": "off",
      "array-callback-return": "off",
      "lines-between-class-members": "off",
      "arrow-parens": "off",
      "no-else-return": "off",
      "implicit-arrow-linebreak": "off",
      "no-unused-vars": "off",
      "max-len": "off",
      "prefer-template": "off",
      "consistent-return": "off",

      "no-restricted-syntax": [
        "error",
        {
          selector: "ForInStatement",
          message:
            "for..in loops iterate over the entire prototype chain, which is virtually never what you want. Use Object.{keys,values,entries}, and iterate over the resulting array.",
        },
        {
          selector: "WithStatement",
          message:
            "`with` is disallowed in strict mode because it makes code impossible to predict and optimize.",
        },
      ],

      "no-continue": "off",
      "dot-notation": "off",

      "no-labels": [
        "error",
        {
          allowLoop: true,
          allowSwitch: false,
        },
      ],

      indent: "off",
      quotes: "off",
      "newline-per-chained-call": "off",
      "function-paren-newline": "off",
      "brace-style": "off",
      "operator-linebreak": "off",
      "@eslint-react/no-missing-key": "warn",
      "@eslint-react/no-nested-component-definitions": "warn",
      "@eslint-react/static-components": "warn",
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/ban-ts-comment": [
        "warn",
        {
          "ts-expect-error": "allow-with-description",
          "ts-ignore": "allow-with-description",
          "ts-nocheck": "allow-with-description",
          "ts-check": false,
        },
      ],
      "@typescript-eslint/no-empty-object-type": "warn",
      "@typescript-eslint/no-non-null-assertion": "warn",
      "@typescript-eslint/consistent-type-imports": "warn",
      "@typescript-eslint/no-inferrable-types": "warn",
      "@typescript-eslint/prefer-as-const": "warn",
      "@typescript-eslint/array-type": ["warn", { "default": "array-simple" }],
      "@typescript-eslint/camelcase": "off",
      "@typescript-eslint/interface-name-prefix": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "no-use-before-define": "off",
      "@typescript-eslint/no-use-before-define": "off",
      "no-shadow": "off",
      "@typescript-eslint/no-shadow": "off",
      "no-param-reassign": "off",
      "max-classes-per-file": "off",
      "spaced-comment": "off",
      "prefer-destructuring": "off",
      "no-useless-return": "off",
      "no-underscore-dangle": "off",
      "class-methods-use-this": "off",
    },
  },
  globalIgnores([
    "vendor/**/*",
    "**/node_modules",
    "**/lib/**/*",
    "**/out/**/*",
    "**/dist/**/*",
    "**/build/**/*",
    "**/coverage/**/*",
    "**/.next/**/*",
    "**/.vscode-test/**/*",
    "**/*/.min.js",
    "packages/engine-server/src/drivers/generated-prisma-client/",
    "packages/engine-server/src/generated-prisma-client/",
  ]),
];
