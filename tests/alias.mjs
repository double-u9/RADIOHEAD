// Lets Node run the site's TypeScript as it is: "@/..." means src/..., without a file extension.
import { registerHooks } from "node:module";

const SRC = new URL("../src/", import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    const path = specifier.startsWith("@/") ? new URL(specifier.slice(2), SRC).href : specifier;
    if (path !== specifier || (specifier.startsWith(".") && context.parentURL?.startsWith(SRC.href))) {
      return nextResolve(/\.\w+$/.test(path) ? path : `${path}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});
