import _ from "lodash";
import { useEffect } from "react";
import {
  type TypedUseSelectorHook,
  useDispatch,
  useSelector,
} from "react-redux";
import { engineSliceUtils } from "./index.js";
import {
  type EngineState,
  type InitNoteOpts,
  initNotes,
  syncConfig,
} from "./slice.js";
import { type AppDispatch, type RootState } from "./store.js";

export const useEngineAppDispatch = () => useDispatch<AppDispatch>();
export const useEngineAppSelector: TypedUseSelectorHook<RootState> =
  useSelector;

/**
 * Check if engineState is initialized and initialize if not
 * @param engineState: current Engine State
 * @param opts.port?: workspace pot
 * @param opts.ws?: workspace root
 * @param opts.force?: always reinitialize
 */
export const useEngine = ({
  engineState,
  opts,
}: {
  engineState: EngineState;
  opts: Partial<InitNoteOpts> & { force?: boolean };
}) => {
  const dispatch = useEngineAppDispatch();
  useEffect(() => {
    // initialize engine
    if (engineState.error) {
      return engineState.error;
    }
    if (!engineSliceUtils.hasInitialized(engineState) || opts.force) {
      if (_.isUndefined(opts.url)) {
        return;
      }
      if (!opts.ws) {
        return;
      }
      dispatch(initNotes({ url: opts.url, ws: opts.ws }));
    }
    return;
  }, [engineState.loading, opts.url, opts.ws]);
};

/**
 * Reloads the Dendron Config
 * @param opts.port?: workspace pot
 * @param opts.ws?: workspace root
 */
export const useConfig = ({
  opts,
}: {
  opts: Partial<InitNoteOpts> & { force?: boolean };
}) => {
  const dispatch = useEngineAppDispatch();
  useEffect(() => {
    if (_.isUndefined(opts.url)) {
      return;
    }
    if (!opts.ws) {
      return;
    }
    dispatch(syncConfig({ url: opts.url, ws: opts.ws }));
    return;
  }, []);
};
