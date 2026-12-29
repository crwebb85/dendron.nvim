import { configureStore } from "@reduxjs/toolkit";
import { reducer } from "./slice.js";

const store = configureStore({
  reducer: {
    ide: reducer,
  },
});

export { store };
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
