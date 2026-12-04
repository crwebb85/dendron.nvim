import type { DVault } from "./DVault";
import type { RemoteEndpoint } from "./RemoteEndpoint";

export type DendronWorkspace = {
  name: string;
  vaults: DVault[];
  remote: RemoteEndpoint;
};
