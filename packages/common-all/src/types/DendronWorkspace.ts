import type { DVault } from "./DVault.js";
import type { RemoteEndpoint } from "./RemoteEndpoint.js";

export type DendronWorkspace = {
  name: string;
  vaults: DVault[];
  remote: RemoteEndpoint;
};
