// @ts-check
import { parse } from "@dendronhq/common-all";
import { clientEnv, clientSchema } from "./schema.js";

const _clientEnv = parse(clientSchema, clientEnv);

if (_clientEnv.isErr()) {
  throw _clientEnv.error;
}

export const env = _clientEnv.value;
