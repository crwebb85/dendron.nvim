const { defineConfig, globalIgnores } = require("eslint/config");

const globals = require("globals");
const tsParser = require("@typescript-eslint/parser");
const typescriptEslint = require("@typescript-eslint/eslint-plugin");
const jest = require("eslint-plugin-jest");
const js = require("@eslint/js");

const { FlatCompat } = require("@eslint/eslintrc");

const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all,
});

module.exports = defineConfig([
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

    extends: compat.extends(
      "plugin:react/recommended",
      "plugin:@typescript-eslint/eslint-recommended",
    ),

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
      "import/no-extraneous-dependencies": "off",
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
      "import/order": "off",
      "import/no-cycle": "off",
      "react/prop-types": "off",
      "react-hooks/exhaustive-deps": "off",
      "react/react-in-jsx-scope": "off",

      "react/jsx-filename-extension": [
        1,
        {
          extensions: [".js", ".jsx", ".ts", ".tsx"],
        },
      ],

      "react/destructuring-assignment": "off",
      "react/jsx-curly-newline": "off",
      "react/jsx-props-no-spreading": "off",
      "react/jsx-indent": "off",
      "react/jsx-indent-props": "off",
      "react/static-property-placement": "off",
      "react/prefer-stateless-function": "off",
      "react/no-did-update-set-state": "off",

      "react/sort-comp": [
        1,
        {
          order: [
            "static-methods",
            "instance-variables",
            "lifecycle",
            "/^on.+$/",
            "everything-else",
            "render",
          ],
        },
      ],

      "react/require-default-props": "off",
      "react/no-array-index-key": "off",
      "no-param-reassign": "off",
      "max-classes-per-file": "off",
      "spaced-comment": "off",
      "prefer-destructuring": "off",
      "no-useless-return": "off",
      "import/prefer-default-export": "off",
      "no-underscore-dangle": "off",
      "class-methods-use-this": "off",
      "import/no-unresolved": "off",
      "import/extensions": "off",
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
    "**/*/.min.js",
    "packages/engine-server/src/drivers/generated-prisma-client/",
    "packages/engine-server/src/generated-prisma-client/",
  ]),
]);
