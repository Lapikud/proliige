import type { Linter } from "eslint";
import eslint from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import vitest from "@vitest/eslint-plugin";
import jsxA11y from "eslint-plugin-jsx-a11y";
import sonarjs from "eslint-plugin-sonarjs";
import unicorn from "eslint-plugin-unicorn";
import tseslint from "typescript-eslint";

function layer(files: ReadonlyArray<string>, forbidden: ReadonlyArray<string>): Linter.Config {
  return {
    files: files.map((name) => `src/${name}/**`),
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: forbidden.flatMap((name) => [`~/${name}`, `~/${name}/**`]),
              message: "Code depends inwards only. See the layers in README.md.",
            },
          ],
        },
      ],
    },
  };
}

const sonarUnicornRules = [
  "catch-error-name",
  "consistent-date-clone",
  "consistent-empty-array-spread",
  "consistent-function-scoping",
  "dom-node-dataset",
  "error-message",
  "new-for-builtins",
  "no-await-expression-member",
  "no-array-callback-reference",
  "no-for-each",
  "no-accessor-recursion",
  "no-anonymous-default-export",
  "no-array-method-this-argument",
  "no-for-loop",
  "no-instanceof-builtins",
  "no-invalid-fetch-options",
  "no-named-default",
  "no-negated-condition",
  "no-negation-in-equality-check",
  "no-object-as-default-parameter",
  "no-single-promise-in-promise-methods",
  "no-thenable",
  "no-this-assignment",
  "no-typeof-undefined",
  "no-unnecessary-polyfills",
  "no-unreadable-iife",
  "no-useless-fallback-in-spread",
  "no-useless-length-check",
  "no-useless-promise-resolve-reject",
  "no-useless-spread",
  "no-zero-fractions",
  "numeric-separators-style",
  "prefer-array-find",
  "prefer-array-flat",
  "prefer-array-flat-map",
  "prefer-array-index-of",
  "prefer-array-some",
  "prefer-at",
  "prefer-blob-reading-methods",
  "prefer-class-fields",
  "prefer-code-point",
  "prefer-date-now",
  "prefer-default-parameters",
  "prefer-dom-node-remove",
  "prefer-export-from",
  "prefer-global-this",
  "prefer-includes",
  "prefer-math-min-max",
  "prefer-math-trunc",
  "prefer-modern-dom-apis",
  "prefer-modern-math-apis",
  "prefer-native-coercion-functions",
  "prefer-negative-index",
  "prefer-node-protocol",
  "prefer-number-properties",
  "prefer-prototype-methods",
  "prefer-regexp-test",
  "prefer-set-has",
  "prefer-set-size",
  "prefer-single-call",
  "prefer-string-raw",
  "prefer-string-replace-all",
  "prefer-string-trim-start-end",
  "prefer-structured-clone",
  "prefer-top-level-await",
  "prefer-type-error",
  "require-module-specifiers",
];

const sonarRulesWeSkip = new Set([
  "file-header",
  "file-name-differ-from-class",
  "no-wildcard-import",
]);

const sonarRules = Object.entries(sonarjs.rules ?? {})
  .filter(([name, rule]) => !rule.meta?.deprecated && !sonarRulesWeSkip.has(name))
  .map(([name]) => name);

const codeSteps = [
  "multiline-const",
  "multiline-let",
  "multiline-expression",
  "block-like",
] as const;

export default defineConfig([
  eslint.configs.recommended,

  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,

  ...nextVitals,
  ...nextTs,

  {
    plugins: { sonarjs },
    rules: {
      ...Object.fromEntries(sonarRules.map((name) => [`sonarjs/${name}`, "error"])),
      "sonarjs/arrow-function-convention": ["error", { requireParameterParentheses: true }],
      "sonarjs/function-name": ["error", { format: "^[_a-zA-Z][a-zA-Z0-9]*$" }],
      "sonarjs/no-empty-test-file": "off",
    },
  },

  {
    files: ["tests/**/*.test.ts", "tests/browser/*.spec.ts"],
    rules: { "sonarjs/no-empty-test-file": "error" },
  },

  {
    plugins: { unicorn },
    rules: Object.fromEntries(sonarUnicornRules.map((name) => [`unicorn/${name}`, "error"])),
  },

  {
    linterOptions: { noInlineConfig: true },

    settings: {
      react: { version: "19.3" },
    },

    languageOptions: {
      globals: {
        LayoutProps: "readonly",
        PageProps: "readonly",
        RouteContext: "readonly",
      },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },

    rules: {
      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          fixStyle: "inline-type-imports",
        },
      ],

      "@typescript-eslint/consistent-type-definitions": ["error", "interface"],

      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],

      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/no-unnecessary-condition": "error",
      "@typescript-eslint/no-unnecessary-type-assertion": "error",
      "@typescript-eslint/no-unnecessary-type-arguments": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",

      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-inferrable-types": "error",
      "@typescript-eslint/no-non-null-assertion": "error",

      "@typescript-eslint/prefer-nullish-coalescing": "error",
      "@typescript-eslint/prefer-optional-chain": "error",
      "@typescript-eslint/prefer-readonly": "error",
      "@typescript-eslint/prefer-reduce-type-parameter": "error",

      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],

      ...jsxA11y.flatConfigs.strict.rules,
      "jsx-a11y/no-autofocus": "off",
      "jsx-a11y/no-noninteractive-tabindex": ["error", { tags: ["section"] }],
      "jsx-a11y/no-noninteractive-element-interactions": [
        "error",
        { handlers: ["onClick", "onMouseDown", "onMouseUp"] },
      ],

      "react/button-has-type": "error",
      "react/no-array-index-key": "error",
      "react/no-unstable-nested-components": ["error", { allowAsProps: true }],
      "react/hook-use-state": ["error", { allowDestructuredState: true }],
      "react/jsx-child-element-spacing": "error",
      "react/jsx-no-constructed-context-values": "error",
      "react/jsx-no-useless-fragment": "error",
      "react/jsx-pascal-case": "error",
      "react/no-access-state-in-setstate": "error",
      "react/no-unsafe": "error",
      "react/no-this-in-sfc": "error",
      "react/no-unused-class-component-methods": "error",
      "react/no-unused-prop-types": "error",
      "react/prop-types": "error",

      "jsx-a11y/no-aria-hidden-on-focusable": "error",
      "jsx-a11y/prefer-tag-over-role": "error",

      "import/no-duplicates": ["error", { "prefer-inline": true }],
      "import/no-absolute-path": "error",
      "import/no-mutable-exports": "error",
      "import/no-self-import": "error",

      "@typescript-eslint/default-param-last": "error",
      "@typescript-eslint/no-redeclare": "error",
      "@typescript-eslint/no-shadow": "error",
      "@typescript-eslint/prefer-enum-initializers": "error",

      "accessor-pairs": "error",
      "line-comment-position": "error",
      "max-params": ["error", 7],
      "new-cap": ["error", { capIsNewExceptions: ["JetBrains_Mono", "Lato", "Syncopate"] }],
      "no-alert": "error",
      "no-await-in-loop": "error",
      "no-caller": "error",
      "no-constructor-return": "error",
      "no-continue": "error",
      "no-extend-native": "error",
      "no-extra-bind": "error",
      "no-lone-blocks": "error",
      "no-lonely-if": "error",
      "no-multi-str": "error",
      "no-nested-ternary": "error",
      "no-new-func": "error",
      "no-octal-escape": "error",
      "no-proto": "error",
      "no-self-compare": "error",
      "no-sequences": "error",
      "no-template-curly-in-string": "error",
      "no-undef-init": "error",
      "no-unmodified-loop-condition": "error",
      "no-unneeded-ternary": "error",
      "no-unreachable-loop": "error",
      "no-useless-call": "error",
      "no-useless-rename": "error",
      "prefer-object-has-own": "error",
      "prefer-object-spread": "error",
      "prefer-regex-literals": "error",
      "prefer-template": "error",
      radix: "error",

      "@typescript-eslint/array-type": ["error", { default: "generic" }],
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/explicit-module-boundary-types": "off",

      "no-console": ["error", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "smart"],
      "object-shorthand": "error",
      "prefer-const": "error",
      "no-var": "error",
    },
  },

  {
    files: ["src/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            ":matches(Literal, TemplateElement)[value=/group-hover:/], TemplateElement[value.raw=/group-hover:/]",
          message: "Style the hovered element itself, so a parent card cannot colour every row.",
        },
      ],
    },
  },

  layer(["domain"], ["core", "infra", "lib", "actions", "components", "app"]),
  layer(["core"], ["infra", "lib", "actions", "components", "app"]),
  layer(["infra"], ["actions", "components", "app"]),
  layer(["lib", "actions"], ["components", "app"]),
  layer(["components"], ["app"]),

  {
    files: ["tests/**/*.test.ts"],
    extends: [vitest.configs.recommended],
  },

  {
    files: ["public/**/*.js"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: {
        self: "readonly",
        URL: "readonly",
      },
    },
  },

  prettier,

  {
    plugins: { "@stylistic": stylistic },
    rules: {
      curly: ["error", "all"],
      "@stylistic/padding-line-between-statements": [
        "error",
        {
          blankLine: "always",
          prev: ["const", "let", "directive", "import"],
          next: "*",
        },
        {
          blankLine: "any",
          prev: ["const", "let"],
          next: ["const", "let"],
        },
        {
          blankLine: "any",
          prev: "directive",
          next: "directive",
        },
        {
          blankLine: "any",
          prev: "import",
          next: "import",
        },
        {
          blankLine: "always",
          prev: "*",
          next: ["return", ...codeSteps],
        },
        {
          blankLine: "always",
          prev: [...codeSteps],
          next: "*",
        },
      ],
      "@stylistic/brace-style": "error",
      "@stylistic/comma-dangle": ["error", "always-multiline"],
      "@stylistic/eol-last": "error",
      "@stylistic/max-statements-per-line": "error",
      "@stylistic/no-extra-semi": "error",
      "@stylistic/no-trailing-spaces": "error",
      "@stylistic/quotes": ["error", "double", { avoidEscape: true }],
      "@stylistic/semi": "error",
      "@stylistic/object-curly-newline": [
        "error",
        {
          ObjectExpression: {
            multiline: true,
            minProperties: 2,
            consistent: true,
          },
          TSTypeLiteral: {
            consistent: true,
          },
          ObjectPattern: {
            multiline: true,
            consistent: true,
          },
          ImportDeclaration: {
            multiline: true,
            consistent: true,
          },
          ExportDeclaration: {
            multiline: true,
            consistent: true,
          },
        },
      ],
    },
  },

  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
