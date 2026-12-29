import { DendronError, type RespV3 } from "@dendronhq/common-all";
import {
  getAllPublishPods,
  PublishPod,
  type PublishPodConfig,
} from "@dendronhq/pods-core";
import yargs from "yargs";
import { CLICommand, type CommandCommonProps } from "./base.js";
import { enrichPodArgs, type PodCLIOpts, setupPodArgs } from "./pod.js";
import {
  setupEngineArgs,
  type SetupEngineCLIOpts,
  type SetupEngineResp,
} from "./utils.js";

type CommandCLIOpts = {} & SetupEngineCLIOpts & PodCLIOpts;

type CommandOpts = CommandCLIOpts & {
  podClass: any;
  config: PublishPodConfig;
} & SetupEngineResp &
  CommandCommonProps;

type CommandOutput = CommandCommonProps;

export class PublishPodCLICommand extends CLICommand<
  CommandOpts,
  CommandOutput
> {
  constructor() {
    super({
      name: "publishPod",
      desc: "publish a note",
    });
  }

  buildArgs(args: yargs.Argv<CommandCLIOpts>) {
    super.buildArgs(args);
    setupEngineArgs(args);
    setupPodArgs(args);
  }

  async enrichArgs(args: CommandCLIOpts): Promise<RespV3<CommandOpts>> {
    return enrichPodArgs({
      pods: getAllPublishPods(),
      podType: "publish",
    })(args);
  }

  async execute(opts: CommandOpts): Promise<CommandOutput> {
    const { podClass: PodClass, config, wsRoot, engine, server } = opts;
    const vaults = engine.vaults;
    const pod = new PodClass() as PublishPod;
    const resp = await pod.execute({ wsRoot, config, engine, vaults });
    if (config.dest === "stdout") {
      this.print(resp);
    }
    return new Promise((resolve) => {
      server.close((err: any) => {
        if (err) {
          resolve({
            error: new DendronError({ message: "error closing", payload: err }),
          });
        }
        resolve({});
      });
    });
  }
}
