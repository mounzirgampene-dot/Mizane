import { fileURLToPath } from "node:url";

const clientStub = new URL("./stubs/supabase-client.mjs", import.meta.url).href;
const configStub = new URL("./stubs/supabase-config.mjs", import.meta.url).href;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "https://esm.sh/@supabase/supabase-js@2") {
    return { url: clientStub, shortCircuit: true };
  }
  if (specifier === "./supabase-config.js" && context.parentURL?.endsWith("/js/ai.js")) {
    return { url: configStub, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
