import { parse } from "@dendronhq/common-all";
import { serverSchema } from "./schema.js";
import { env as clientEnv } from "./client.js";

/**
 * This file is included in `/next.config.js` which ensures the app isn't built with invalid env vars.
 */

const serverEnv = parse(serverSchema, process.env);

if (serverEnv.isErr()) {
  throw serverEnv.error;
}

export const env = {
  env: {
    ...serverEnv.value,
    ...clientEnv,
  },
}.env;
