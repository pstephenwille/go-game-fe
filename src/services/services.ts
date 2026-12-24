import { createContext, useContext } from "react";
import {
  type BrowserNotifications,
  createBrowserNotifications,
} from "../notifications/browser-notifications.ts";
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
  notifications: BrowserNotifications;
}

export function createServices(
  {
    playersApiUrl,
    gameplayApiUrl,
    gameplayWebsocketUrl,
    notificationPublicKey,
  }: Settings,
  { playerId, email, identityToken }: Identity,
): Services {
  const gameplay = createGameplay(
    createSender(gameplayApiUrl, identityToken),
    gameplayWebsocketUrl,
    identityToken,
  );
  return {
    playerId,
    email,
    players: createPlayers(createSender(playersApiUrl, identityToken)),
    gameplay,
    notifications: createBrowserNotifications(
      gameplay,
      notificationPublicKey,
      playerId,
    ),
  };
}

export const ServicesContext = createContext<Services | undefined>(undefined);

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error("Pages need a ServicesContext around them");
  return services;
}
