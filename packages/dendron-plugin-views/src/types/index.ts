import {
  engineSlice,
  ideSlice,
  type WorkspaceProps,
} from "@dendronhq/common-frontend";

export type { WorkspaceProps };

export type DendronComponent = React.FunctionComponent<DendronProps>;

export type DendronProps = {
  engine: engineSlice.EngineState;
  ide: ideSlice.IDEState;
  workspace: WorkspaceProps;
  isSidePanel?: boolean;
};
