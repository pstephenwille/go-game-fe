import type { AlertSubscription, Gameplay } from "../services/gameplay.ts";

const WORKER_PATH = "/alerts-worker.js";

export type AlertPermission = NotificationPermission;

/** This browser's Alerts, which the browser and Gameplay must agree on. */
export interface BrowserAlerts {
  areSupported(): boolean;
  areBlocked(): boolean;
  areOn(): Promise<boolean>;
  turnOn(): Promise<AlertPermission>;
  turnOff(): Promise<void>;
  saveAgain(): Promise<void>;
}

async function findSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return registration ? registration.pushManager.getSubscription() : null;
}

async function subscribe(publicKey: string): Promise<PushSubscription> {
  await navigator.serviceWorker.register(WORKER_PATH);
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
}

function describe(subscription: PushSubscription): AlertSubscription {
  const { keys } = subscription.toJSON();
  if (!keys) throw new Error("The browser gave no keys for its Alerts");
  return {
    endpoint: subscription.endpoint,
    keys: { p256dh: keys.p256dh, auth: keys.auth },
  };
}

export function createBrowserAlerts(
  gameplay: Gameplay,
  publicKey: string,
): BrowserAlerts {
  const areSupported = () =>
    Boolean(
      navigator.serviceWorker && window.PushManager && window.Notification,
    );

  return {
    areSupported,

    areBlocked: () => Notification.permission === "denied",

    areOn: async () => (await findSubscription()) !== null,

    async turnOn() {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return permission;
      const subscription = await subscribe(publicKey);
      try {
        await gameplay.turnOnAlerts(describe(subscription));
      } catch (error) {
        await subscription.unsubscribe();
        throw error;
      }
      return permission;
    },

    /** Turns them off here first, so that they stop even if Gameplay cannot be told. */
    async turnOff() {
      const subscription = areSupported() ? await findSubscription() : null;
      if (!subscription) return;
      await subscription.unsubscribe();
      await gameplay.turnOffAlerts(subscription.endpoint);
    },

    async saveAgain() {
      const subscription = await findSubscription();
      if (subscription) await gameplay.turnOnAlerts(describe(subscription));
    },
  };
}
