import { type DWorkspaceV2 } from "@dendronhq/common-all";
import { DendronBaseWorkspace } from "./baseWorkspace.js";

export class DendronNativeWorkspace
  extends DendronBaseWorkspace
  implements DWorkspaceV2 {}
