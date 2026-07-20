"use client";

import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function PushSubscribeButton() {
  const [status, setStatus] = useState<"unsupported" | "unsubscribed" | "subscribed" | "loading">(
    "loading"
  );

  useEffect(() => {
    async function check() {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        setStatus("unsupported");
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      const existing = await registration.pushManager.getSubscription();
      setStatus(existing ? "subscribed" : "unsubscribed");
    }
    check();
  }, []);

  async function subscribe() {
    setStatus("loading");
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicKey) {
      setStatus("unsupported");
      return;
    }
    const registration = await navigator.serviceWorker.ready;
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setStatus("unsubscribed");
      return;
    }
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
    await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(subscription.toJSON()),
    });
    setStatus("subscribed");
  }

  async function unsubscribe() {
    setStatus("loading");
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      await fetch("/api/push/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      await subscription.unsubscribe();
    }
    setStatus("unsubscribed");
  }

  if (status === "unsupported") {
    return (
      <p className="text-xs text-ink-soft">
        Pushmeldingen worden niet ondersteund in deze browser.
      </p>
    );
  }
  if (status === "loading") return null;

  return (
    <button
      onClick={status === "subscribed" ? unsubscribe : subscribe}
      className="w-full text-sm font-bold rounded-2xl py-3 cursor-pointer border-[1.5px] border-line bg-bg-card"
    >
      {status === "subscribed"
        ? "🔕 Meldingen uitschakelen op dit apparaat"
        : "🔔 Meldingen inschakelen op dit apparaat"}
    </button>
  );
}
