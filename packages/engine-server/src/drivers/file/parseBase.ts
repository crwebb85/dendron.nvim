import type { DStore } from "@dendronhq/common-all";
import type { DLogger } from "@dendronhq/common-server";

export class ParserBase {
  constructor(public opts: { store: DStore; logger: DLogger }) {}

  get logger() {
    return this.opts.logger;
  }
}
