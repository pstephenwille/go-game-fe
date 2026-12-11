import { createContext, useContext } from "react";
import type { Settings } from "../settings.ts";
import { createGameplay, type Gameplay } from "./gameplay.ts";
import { createPlayers, type Players } from "./players.ts";
import { createSender } from "./request.ts";

export interface Identity {
  playerId: string;
  email: string;
  identityToken: () => Promise<string>;
}

export interface Services {
  playerId: string;
  email: string;
  players: Players;
  gameplay: Gameplay;
}

export function createServices(
  { playersApiUrl, gameplayApiUrl, gameplayWebsocketUrl }: Settings,
  { playerId, email, identityToken }: Identity,
): Services {
  return {
    playerId,
    email,
    players: createPlayers(createSender(playersApiUrl, identityToken)),
    gameplay: createGameplay(
      createSender(gameplayApiUrl, identityToken),
      gameplayWebsocketUrl,
      identityToken,
    ),
  };
}

export const ServicesContext = createContext<Services | undefined>(undefined);

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error("Pages need a ServicesContext around them");
  return services;
}
