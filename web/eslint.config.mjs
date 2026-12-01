import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Links are plain <a> on purpose: many pages are still static files outside this app, so every link must be a full page load.
      "@next/next/no-html-link-for-pages": "off",
      // Apostrophes and quotes in copy are written as they read.
      "react/no-unescaped-entities": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "components/panelo-ui/**", // vendored from Panelo UI, kept as shipped
    "components/ui/**",
  ]),
]);

export default eslintConfig;
