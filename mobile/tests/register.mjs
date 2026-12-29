/**
 * Lets Node's built-in test runner load the app's TypeScript the way Metro
 * does: imports without an extension ("../utils/calendar") resolve to the
 * .ts / .tsx file or the folder's index. No packages: Node runs .ts itself.
 * Used by `npm test` (node --import ./tests/register.mjs --test).
 */
import { registerHooks } from "node:module";

const CANDIDATES = [".ts", ".tsx", "/index.ts", "/index.tsx"];

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      const relative = specifier.startsWith("./") || specifier.startsWith("../");
      if (!relative || error?.code !== "ERR_MODULE_NOT_FOUND") throw error;
      for (const suffix of CANDIDATES) {
        try {
          return nextResolve(specifier + suffix, context);
        } catch {
          // Try the next form.
        }
      }
      throw error;
    }
  },
});
