import { vi } from "vitest";

type Permission = "default" | "granted" | "denied";

const KEYS = {
  p256dh: "p".repeat(87),
  auth: "a".repeat(22),
};

interface FakeSubscription {
  endpoint: string;
  toJSON(): object;
  unsubscribe(): Promise<boolean>;
}

/** Stands in for what a browser offers for Notifications, as the test browser can't receive them. */
export class FakePush {
  permission: Permission = "default";
  answerToPrompt: Permission = "granted";
  subscription: FakeSubscription | null = null;
  readonly requestPermission = vi.fn(async () => {
    this.permission = this.answerToPrompt;
    return this.permission;
  });
  readonly subscribe = vi.fn(async (_options: PushSubscriptionOptionsInit) =>
    this.turnOn(),
  );
  readonly register = vi.fn(async (_url: string) => this.registration);
  private answered = Promise.resolve();
  private readonly registration = {
    pushManager: {
      getSubscription: async () => {
        await this.answered;
        return this.subscription;
      },
      subscribe: this.subscribe,
    },
  };

  constructor() {
    const push = this;
    vi.stubGlobal("Notification", {
      get permission() {
        return push.permission;
      },
      requestPermission: this.requestPermission,
    });
    vi.spyOn(navigator, "serviceWorker", "get").mockReturnValue({
      register: this.register,
      ready: Promise.resolve(this.registration),
      getRegistration: async () => this.registration,
    } as unknown as ServiceWorkerContainer);
  }

  /** Delays the browser's answer to whether Notifications are on until the returned function is called. */
  holdAnswer(): () => void {
    const { promise, resolve } = Promise.withResolvers<void>();
    this.answered = promise;
    return resolve;
  }

  /** Delays turning Notifications on in the browser until the returned function is called. */
  holdSubscribing(): () => void {
    const { promise, resolve } = Promise.withResolvers<void>();
    this.subscribe.mockImplementationOnce(async () => {
      await promise;
      return this.turnOn();
    });
    return resolve;
  }

  /** Puts the browser in the state it is in after a Player turns Notifications on. */
  turnOn(): FakeSubscription {
    const endpoint = `https://fcm.googleapis.com/fcm/send/${crypto.randomUUID()}`;
    this.permission = "granted";
    this.subscription = {
      endpoint,
      toJSON: () => ({ endpoint, expirationTime: null, keys: KEYS }),
      unsubscribe: async () => {
        this.subscription = null;
        return true;
      },
    };
    return this.subscription;
  }
}
