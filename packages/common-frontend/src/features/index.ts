import { getStage } from "@dendronhq/common-all";
import { engineSlice } from "./engine/slice.js";
import { configureStore } from "@reduxjs/toolkit";
import { ideSlice } from "./ide/slice.js";
import reduxLogger from "redux-logger";
import type { createLogger as CreateLogger } from "redux-logger";

const { createLogger } = reduxLogger as unknown as {
  createLogger: typeof CreateLogger;
};

export * from "./engine/index.js";
export * from "./ide/index.js";

const engine = engineSlice.reducer;
const ide = ideSlice.reducer;

const store = configureStore({
  reducer: {
    engine,
    ide,
  },
  middleware: (getDefaultMiddleware) => {
    const middleware = getDefaultMiddleware();
    if (getStage() === `dev`) {
      const logger = createLogger({
        collapsed: true,
      });

      middleware.push(logger);
    }
    return middleware;
  },
});

export { store as combinedStore };
type RootState = ReturnType<typeof store.getState>;
type AppDispatch = typeof store.dispatch;
export type { RootState as CombinedRootState };
export type { AppDispatch as CombinedDispatch };
