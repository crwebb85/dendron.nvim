import {
  DendronError,
  type DendronConfig,
  type RespV3,
  type WorkspaceRequest,
} from "@dendronhq/common-all";
import { DConfig } from "@dendronhq/common-server";
import { MemoryStore } from "../store/memoryStore.js";
import { getWSEngine } from "../utils.js";

export class ConfigController {
  static singleton?: ConfigController;

  static instance() {
    if (!ConfigController.singleton) {
      ConfigController.singleton = new ConfigController();
    }
    return ConfigController.singleton;
  }

  async get({ ws }: WorkspaceRequest): Promise<RespV3<DendronConfig>> {
    const engine = ws
      ? await getWSEngine({ ws })
      : MemoryStore.instance().getEngine();
    try {
      return { data: DConfig.readConfigSync(engine.wsRoot) };
    } catch (err) {
      return {
        error: new DendronError({ message: JSON.stringify(err) }),
      };
    }
  }
}
