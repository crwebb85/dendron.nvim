import type { DVault } from "./DVault.js";
import type { RemoteEndpoint } from "./RemoteEndpoint.js";

export type DWorkspace = {
  name: string;
  vaults: DVault[];
  remote: RemoteEndpoint;
};

export type DWorkspaceEntry = Omit<DWorkspace, "name" | "vaults">;
