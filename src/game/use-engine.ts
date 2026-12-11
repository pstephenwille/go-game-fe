import { loadEngine } from "@pstephenwille/go-game-engine";
import { useQuery } from "@tanstack/react-query";

export function useEngine() {
  const { data: engine, isError: isEngineMissing } = useQuery({
    queryKey: ["engine"],
    queryFn: loadEngine,
    staleTime: Number.POSITIVE_INFINITY,
  });
  return { engine, isEngineMissing };
}
