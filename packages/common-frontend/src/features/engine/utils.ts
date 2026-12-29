import _ from "lodash";
import type { EngineState } from "./slice.js";

export const hasInitialized = (engine: EngineState) => {
  return (
    engine.loading === "idle" &&
    !_.isEmpty(engine.notes) &&
    !_.isEmpty(engine.vaults)
  );
};
