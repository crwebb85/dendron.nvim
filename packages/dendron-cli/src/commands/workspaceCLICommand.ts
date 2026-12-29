import { CONSTANTS } from "@dendronhq/common-all";
import {
  type DEngineClient,
  Snippets,
  WorkspaceService,
} from "@dendronhq/engine-server";
import _ from "lodash";
import { existsSync } from "node:fs";
import path from "node:path";
import yargs from "yargs";
import { CLICommand, type CommandCommonProps } from "./base.js";
import {
  setupEngine,
  setupEngineArgs,
  type SetupEngineCLIOpts,
  type SetupEngineResp,
} from "./utils.js";

type CommandCLIOpts = {
  wsRoot?: string;
  vault?: string;
  enginePort?: number;
  cmd: WorkspaceCommands;
};

type CommandOpts = CommandCLIOpts & {
  wsRoot: string;
  port?: SetupEngineResp["port"];
  server?: SetupEngineResp["server"];
  serverSockets?: SetupEngineResp["serverSockets"];
  engine?: DEngineClient;
} & CommandCommonProps;

type CommandOutput = CommandCommonProps & { data?: any };

export enum WorkspaceCommands {
  PULL = "pull",
  PUSH = "push",
  ADD_AND_COMMIT = "addAndCommit",
  SYNC = "sync",
  REMOVE_CACHE = "removeCache",
  INIT = "init",
  INFO = "info",
  CREATE = "create",
}

export type { CommandOpts as WorkspaceCLICommandOpts };

export class WorkspaceCLICommand extends CLICommand<
  CommandOpts,
  CommandOutput
> {
  constructor() {
    super({ name: "workspace <cmd>", desc: "workspace related commands" });
    this.skipValidation = true;

    const baseEval = this.eval;
    this.eval = async (args: any) => {
      if (args.cmd === WorkspaceCommands.CREATE && !args.wsRoot) {
        args.wsRoot = process.cwd();
      }
      return baseEval(args);
    };
  }

  buildArgs(args: yargs.Argv) {
    super.buildArgs(args);
    setupEngineArgs(args);
    args.positional("cmd", {
      describe: "a command to run",
      choices: Object.values(WorkspaceCommands),
      type: "string",
    });
  }

  async enrichArgs(args: CommandCLIOpts) {
    if (args.cmd === WorkspaceCommands.CREATE) {
      return {
        data: {
          ...args,
          wsRoot: path.resolve(args.wsRoot ?? process.cwd()),
        },
      };
    }

    const wsRoot = args.wsRoot;
    if (!wsRoot) {
      throw new Error("no workspace detected. --wsRoot must be set");
    }
    await this.validateConfig({ wsRoot });

    const engineOpts: SetupEngineCLIOpts = _.defaults(
      { ...args, wsRoot },
      { init: false },
    );
    const engineArgs = await setupEngine(engineOpts);
    return { data: { ...args, ...engineArgs } };
  }

  async execute(opts: CommandOpts): Promise<CommandOutput> {
    const { cmd, wsRoot, engine } = opts;

    try {
      switch (cmd) {
        case WorkspaceCommands.CREATE: {
          await this.createWorkspace(wsRoot);
          break;
        }
        case WorkspaceCommands.PULL: {
          const ws = new WorkspaceService({ wsRoot });
          await ws.pullVaults();
          break;
        }
        case WorkspaceCommands.INIT: {
          const ws = new WorkspaceService({ wsRoot });
          const out = await ws.initialize();
          const engineOut = await engine?.init();
          if (engineOut?.error) {
            this.printError(engineOut.error);
          }
          return { data: out };
        }
        case WorkspaceCommands.INFO: {
          const resp = await engine?.info();
          console.log(resp);
          break;
        }
        case WorkspaceCommands.ADD_AND_COMMIT: {
          const ws = new WorkspaceService({ wsRoot });
          if (!engine) {
            this.printError("Can't find the engine");
            process.exit(1);
          }
          await ws.commitAndAddAll({ engine: engine! });
          break;
        }
        case WorkspaceCommands.PUSH: {
          const ws = new WorkspaceService({ wsRoot });
          await ws.pushVaults();
          break;
        }
        case WorkspaceCommands.REMOVE_CACHE: {
          const ws = new WorkspaceService({ wsRoot });
          await ws.removeVaultCaches();
          this.print("caches removed");
          break;
        }
        case WorkspaceCommands.SYNC: {
          const ws = new WorkspaceService({ wsRoot });
          this.print("commit and add...");
          await ws.commitAndAddAll({ engine: engine! });
          this.print("pull...");
          await ws.pullVaults();
          this.print("push...");
          await ws.pushVaults();
          this.print("done...");
          break;
        }
        default: {
          throw Error("bad option");
        }
      }
      return { error: undefined };
    } catch (err: any) {
      this.L.error(err);
      if (cmd === WorkspaceCommands.CREATE) {
        this.printError(err instanceof Error ? err.message : String(err));
        process.exitCode = 1;
      }
      return { error: err };
    } finally {
      if (typeof opts.server?.close === "function") {
        opts.server.close();
      }
    }
  }

  private async createWorkspace(wsRoot: string) {
    const configPath = path.join(wsRoot, "dendron.yml");
    const codeWorkspacePath = path.join(wsRoot, CONSTANTS.DENDRON_WS_NAME);
    const existingPath = [configPath, codeWorkspacePath].find((filePath) =>
      existsSync(filePath),
    );
    if (existingPath) {
      throw new Error(
        `Cannot initialize a Dendron workspace because ${existingPath} already exists.`,
      );
    }

    const ws = await WorkspaceService.createWorkspace({
      wsRoot,
      wsVault: { fsPath: "vault" },
      createCodeWorkspace: true,
    });
    try {
      await Snippets.upgradeOrCreate(path.join(wsRoot, "vault", ".vscode"));
    } finally {
      ws.dispose();
    }
    this.print(`Initialized Dendron workspace at ${wsRoot}`);
  }
}
