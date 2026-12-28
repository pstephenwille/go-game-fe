export class FakeConnection extends EventTarget {
  readonly url: URL;
  private isOpen = false;

  constructor(url: string, isAccepted: boolean, answered = Promise.resolve()) {
    super();
    this.url = new URL(url);
    void answered.then(() =>
      setTimeout(() => (isAccepted ? this.open() : this.close())),
    );
  }

  receive(event: object): void {
    if (!this.isOpen) return;
    const data = JSON.stringify(event);
    this.dispatchEvent(new MessageEvent("message", { data }));
  }

  close(): void {
    this.isOpen = false;
    this.dispatchEvent(new Event("close"));
  }

  private open(): void {
    this.isOpen = true;
    this.dispatchEvent(new Event("open"));
  }
}
