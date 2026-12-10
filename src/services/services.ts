import { createContext, useContext } from "react";
import type { Settings } from "../settings.ts";
import { createPlayers, type Players } from "./players.ts";
import { createSender } from "./request.ts";

export interface Identity {
  playerId: string;
  identityToken: () => Promise<string>;
}

export interface Services {
  playerId: string;
  players: Players;
}

export function createServices(
  { playersApiUrl }: Settings,
  { playerId, identityToken }: Identity,
): Services {
  return {
    playerId,
    players: createPlayers(createSender(playersApiUrl, identityToken)),
  };
}

export const ServicesContext = createContext<Services | undefined>(undefined);

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error("Pages need a ServicesContext around them");
  return services;
}
