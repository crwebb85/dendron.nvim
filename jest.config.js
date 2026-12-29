const esmModules = [
  "d3.*",
  "internmap",
  "delaunator",
  "robust-predicates",
  "mdast-util-to-string",
  "execa",
  "emailjs",
  "is-plain-obj",
  "figures",
  "is-unicode-supported",
  "yoctocolors",
  "npm-run-path",
  "path-key",
  "unicorn-magic",
  "human-signals",
  "which-command",
  "strip-final-newline",
  "get-stream",
  "is-stream",
  "@sec-ant/readable-stream",
  "pretty-ms",
  "parse-ms",
  "@sindresorhus/merge-streams",
  "ora",
  "chalk",
  "onetime",
  "mimic-function",
  "cli-cursor",
  "restore-cursor",
  "cli-spinners",
  "is-interactive",
  "log-symbols",
  "stdin-discarder",
  "string-width",
  "get-east-asian-width",
  "strip-ansi",
  "ansi-regex",
];

const commonConfig = {
  clearMocks: true,
  moduleFileExtensions: ["ts", "tsx", "js", "json"],
  modulePathIgnorePatterns: ["lib", "build", "docs"],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
    "^d3$": "<rootDir>/node_modules/d3/dist/d3.js",
    "^unicorn-magic$": "<rootDir>/node_modules/unicorn-magic/node.js",
    "^clipboardy$":
      "<rootDir>/packages/engine-test-utils/src/__mocks__/clipboardy.ts",
    "^#ansi-styles$":
      "<rootDir>/node_modules/ora/node_modules/chalk/source/vendor/ansi-styles/index.js",
    "^#supports-color$":
      "<rootDir>/node_modules/ora/node_modules/chalk/source/vendor/supports-color/index.js",
    "^prompts$": "<rootDir>/node_modules/prompts",
  },
  notify: true,
  notifyMode: "always",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  snapshotSerializers: ["jest-serializer-path"],
  testEnvironment: "node",
  testPathIgnorePatterns: [],
  transformIgnorePatterns: [
    // These are ESM modules that need to be transpiled before Jest can run them
    `/node_modules/(?!(?:${esmModules.join("|")})/)`,
  ],
};

module.exports = {
  coverageDirectory: "coverage",
  coverageReporters: ["text", "clover"],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  ...commonConfig,
  projects: [
    {
      displayName: "non-plugin-tests",
      testRegex:
        "/packages/engine-test-utils/src/__tests__/.*\\.(spec|test)\\.[jt]sx?$",
      ...commonConfig,
    },
  ],
};
