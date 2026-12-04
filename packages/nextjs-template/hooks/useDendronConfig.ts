import { useEngineAppSelector } from "../features/engine/hooks";

export const useDendronConfig = () => {
  const { config } = useEngineAppSelector(
    (state: { engine: any }) => state.engine,
  );
  return config;
};
