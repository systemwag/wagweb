import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Local artifacts, not in git (see .gitignore):
    "versions/**",
    "indesign/**",
    "screenshots_*/**",
    "scripts/_*.mjs",
  ]),
  {
    // react-three-fiber: useFrame writes to refs, cameras and materials on every
    // frame by design, which the React Compiler rules forbid. The compiler is off.
    files: ["src/app/construction-3d/**", "src/app/construction-3d-claude/**", "src/app/effects/3d/**"],
    rules: {
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
    },
  },
]);

export default eslintConfig;
