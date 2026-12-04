import type { DVault } from "./DVault";
import type { RemoteEndpoint } from "./RemoteEndpoint";

export type DWorkspace = {
  name: string;
  vaults: DVault[];
  remote: RemoteEndpoint;
};

export type DWorkspaceEntry = Omit<DWorkspace, "name" | "vaults">;
