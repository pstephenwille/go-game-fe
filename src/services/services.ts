import { createContext, useContext } from "react";
import {
  type BrowserAlerts,
  createBrowserAlerts,
} from "../alerts/browser-alerts.ts";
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
  alerts: BrowserAlerts;
}

export function createServices(
  {
    playersApiUrl,
    gameplayApiUrl,
    gameplayWebsocketUrl,
    alertPublicKey,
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
    alerts: createBrowserAlerts(gameplay, alertPublicKey),
  };
}

export const ServicesContext = createContext<Services | undefined>(undefined);

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error("Pages need a ServicesContext around them");
  return services;
}
