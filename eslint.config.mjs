import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

const TRANSPORT_PATTERNS = [
  {
    group: ["@/services", "@/services/**", "**/services/**"],
    allowTypeImports: true,
    message:
      "Components and hooks never call Strapi. Fetch in a page or layout through a service and pass plain data down as props. (`import type` is allowed: it is erased at compile time.)",
  },
  {
    regex: "(^|/)lib/api(/(?!client-api$).*)?$",
    allowTypeImports: true,
    message:
      "Components and hooks may only call the API through `clientApi` (@/lib/api/client-api). Server data comes in as props from a Server Component that called a service.",
  },
  {
    group: ["@/config/env.server", "**/config/env.server"],
    allowTypeImports: true,
    message:
      "env.server holds secrets. Only lib/ and services/ may read it; components get what they need as props or from env.public.",
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "test-results/**",
    "playwright-report/**",
    "next-env.d.ts",
    ".superpowers/**",
  ]),

  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
        },
      ],
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message:
            "Read configuration from @/config/env.server (server) or @/config/env.public (anywhere). They are the single place each variable is named and documented.",
        },
      ],
    },
  },
  {
    files: [
      "src/config/env.public.ts",
      "src/config/env.server.ts",
      "*.config.{ts,mts,mjs,js}",
      "scripts/**",
    ],
    rules: { "no-restricted-properties": "off" },
  },

  {
    plugins: { boundaries },
    settings: {
      "import/resolver": {
        typescript: { alwaysTryTypes: true, project: "./tsconfig.json" },
      },
      "boundaries/include": ["src/**"],
      "boundaries/elements": [
        { type: "app", pattern: "src/app/**" },
        { type: "components", pattern: "src/components/**" },
        { type: "hooks", pattern: "src/hooks/**" },
        { type: "services", pattern: "src/services/**" },
        { type: "lib", pattern: "src/lib/**" },
        { type: "config", pattern: "src/config/**" },
        { type: "constants", pattern: "src/constants/**" },
        { type: "types", pattern: "src/types/**" },
        { type: "styles", pattern: "src/styles/**" },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          message:
            "{{from.types}} may not import {{to.types}}. See the dependency diagram in docs/PROJECT_STRUCTURE.md.",
          policies: [
            {
              from: { element: { type: "app" } },
              allow: {
                to: {
                  element: {
                    types: {
                      anyOf: ["components", "hooks", "services", "lib", "config", "constants", "types", "styles"],
                    },
                  },
                },
              },
            },
            {
              from: { element: { type: "components" } },
              allow: {
                to: { element: { types: { anyOf: ["components", "hooks", "lib", "config", "constants", "types"] } } },
              },
            },
            {
              from: { element: { type: "hooks" } },
              allow: { to: { element: { types: { anyOf: ["hooks", "lib", "config", "constants", "types"] } } } },
            },
            {
              from: { element: { type: "services" } },
              allow: { to: { element: { types: { anyOf: ["services", "lib", "config", "constants", "types"] } } } },
            },
            {
              from: { element: { type: "lib" } },
              allow: { to: { element: { types: { anyOf: ["lib", "config", "constants", "types"] } } } },
            },
            {
              from: { element: { type: "config" } },
              allow: { to: { element: { types: { anyOf: ["config", "constants", "types"] } } } },
            },
            {
              from: { element: { type: "constants" } },
              allow: { to: { element: { types: { anyOf: ["constants", "types"] } } } },
            },
            {
              from: { element: { type: "types" } },
              allow: { to: { element: { types: { anyOf: ["types", "constants"] } } } },
            },
          ],
        },
      ],
    },
  },

  {
    files: ["src/components/**/*.{ts,tsx}", "src/hooks/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": "off",
      "@typescript-eslint/no-restricted-imports": ["error", { patterns: TRANSPORT_PATTERNS }],
    },
  },

  {
    files: ["**/*.test.{ts,tsx}", "tests/**", "vitest.setup.ts"],
    rules: {
      "boundaries/dependencies": "off",
      "no-restricted-imports": "off",
      "@typescript-eslint/no-restricted-imports": "off",
      "no-restricted-properties": "off",
    },
  },
]);

export default eslintConfig;
