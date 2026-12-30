/** `BroadcastChannel` de teste: entrega na hora aos outros objetos do mesmo nome, nunca ao que enviou. */
export class FakeBroadcastChannel extends EventTarget {
  static sent: unknown[] = [];
  private static open = new Set<FakeBroadcastChannel>();

  static reset(): void {
    FakeBroadcastChannel.sent = [];
    FakeBroadcastChannel.open.clear();
  }

  constructor(readonly name: string) {
    super();
    FakeBroadcastChannel.open.add(this);
  }

  postMessage(data: unknown): void {
    FakeBroadcastChannel.sent.push(data);
    FakeBroadcastChannel.open.forEach((channel) => {
      if (channel !== this && channel.name === this.name) channel.dispatchEvent(new MessageEvent("message", { data }));
    });
  }
}
