import PusherJs from "pusher-js";

let pusherClientInstance: PusherJs | null = null;

export function getPusherClient(): PusherJs {
  if (!pusherClientInstance) {
    pusherClientInstance = new PusherJs(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      channelAuthorization: {
        endpoint: "/api/pusher/auth",
        transport: "ajax",
      },
    });
  }
  return pusherClientInstance;
}

