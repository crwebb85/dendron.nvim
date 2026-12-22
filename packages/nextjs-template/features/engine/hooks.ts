import type { AppDispatch, RootState } from "./store";
import {
  type TypedUseSelectorHook,
  useDispatch,
  useSelector,
} from "@dendronhq/common-frontend";

export const useEngineAppDispatch = () => useDispatch<AppDispatch>();
export const useEngineAppSelector: TypedUseSelectorHook<RootState> =
  useSelector;
