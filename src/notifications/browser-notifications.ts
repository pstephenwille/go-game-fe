import type {
  Gameplay,
  NotificationSubscription,
} from "../services/gameplay.ts";

const WORKER_PATH = "/notifications-worker.js";

/** This browser's Notifications, which the browser and Gameplay must agree on. */
export interface BrowserNotifications {
  areSupported(): boolean;
  areBlocked(): boolean;
  areOn(): Promise<boolean>;
  turnOn(): Promise<NotificationPermission>;
  turnOff(): Promise<void>;
  pauseUntilNextSignIn(): Promise<void>;
  resumeAfterSignIn(): Promise<void>;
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

function describe(subscription: PushSubscription): NotificationSubscription {
  const { keys } = subscription.toJSON();
  if (!keys) throw new Error("The browser gave no keys for its Notifications");
  return {
    endpoint: subscription.endpoint,
    keys: { p256dh: keys.p256dh, auth: keys.auth },
  };
}

export function createBrowserNotifications(
  gameplay: Gameplay,
  publicKey: string,
  playerId: string,
): BrowserNotifications {
  const pausedKey = `notifications-paused:${playerId}`;

  const areSupported = () =>
    Boolean(
      navigator.serviceWorker && window.PushManager && window.Notification,
    );

  async function subscribeAndSave(): Promise<void> {
    const subscription = await subscribe(publicKey);
    try {
      await gameplay.turnOnNotifications(describe(subscription));
    } catch (error) {
      await subscription.unsubscribe();
      throw error;
    }
  }

  /** Stops them here first, so that they stop even if Gameplay cannot be told. */
  async function unsubscribe(): Promise<void> {
    const subscription = areSupported() ? await findSubscription() : null;
    if (!subscription) return;
    await subscription.unsubscribe();
    await gameplay.turnOffNotifications(subscription.endpoint);
  }

  return {
    areSupported,

    areBlocked: () => Notification.permission === "denied",

    areOn: async () => (await findSubscription()) !== null,

    async turnOn() {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return permission;
      await subscribeAndSave();
      return permission;
    },

    async turnOff() {
      localStorage.removeItem(pausedKey);
      await unsubscribe();
    },

    /** Keeps the next person to use this browser from seeing this Player's Notifications. */
    async pauseUntilNextSignIn() {
      if (!areSupported() || !(await findSubscription())) return;
      localStorage.setItem(pausedKey, "yes");
      await unsubscribe();
    },

    async resumeAfterSignIn() {
      const wasPaused = localStorage.getItem(pausedKey) !== null;
      if (!wasPaused || Notification.permission !== "granted") return;
      await subscribeAndSave();
      localStorage.removeItem(pausedKey);
    },

    async saveAgain() {
      const subscription = await findSubscription();
      if (subscription)
        await gameplay.turnOnNotifications(describe(subscription));
    },
  };
}
