import type { DendronWorkspace } from "./DendronWorkspace.js";

export type DendronWorkspaceEntry = Omit<DendronWorkspace, "name" | "vaults">;
