import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "dist/**",
    "node_modules/**",
    "next-env.d.ts",
    ".android/**",
    ".cache/**",
    ".config/**",
    ".gemini/**",
    ".gradle/**",
    ".local/**",
    ".npm/**",
    "upload/**",
  ]),
]);

export default eslintConfig;
