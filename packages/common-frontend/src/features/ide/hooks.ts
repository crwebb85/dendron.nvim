import {
  type TypedUseSelectorHook,
  useDispatch,
  useSelector,
} from "react-redux";
import type { AppDispatch, RootState } from "./store.js";

export const useIDEAppDispatch = () => useDispatch<AppDispatch>();
export const useIDEAppSelector: TypedUseSelectorHook<RootState> = useSelector;
