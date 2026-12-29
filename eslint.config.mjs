import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([
    ".next/**",
    ".vercel/**",
    ".open-next/**",
    ".vinext/**",
    ".wrangler/**",
    ".artifacts/**",
    "migrations/**",
    "**/.env*",
    "**/.dev.vars*",
    "dist/**",
    "out/**",
    "node_modules/**",
    "public/media/generated/**",
  ]),
]);
