import webpush from "web-push";

type SubscriptionRow = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

function isConfigured() {
  return (
    !!process.env.VAPID_PUBLIC_KEY &&
    !!process.env.VAPID_PRIVATE_KEY &&
    !!process.env.VAPID_SUBJECT
  );
}

export function canSendPush() {
  return isConfigured();
}

export async function sendPushToMany(
  subs: SubscriptionRow[],
  payload: { title: string; body: string; url?: string }
) {
  if (!isConfigured()) return { attempted: 0, sent: 0 };

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );

  let sent = 0;
  const body = JSON.stringify(payload);

  const settled = await Promise.allSettled(
    subs.map(async (s) => {
      await webpush.sendNotification(
        {
          endpoint: s.endpoint,
          keys: { p256dh: s.p256dh, auth: s.auth }
        },
        body
      );
      sent++;
    })
  );

  // ignore errors; some subscriptions may be expired
  return { attempted: settled.length, sent };
}

