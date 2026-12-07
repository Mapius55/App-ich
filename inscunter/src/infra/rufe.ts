// Web Push im Browser: Das Gerät meldet sich beim Push-Dienst seines Browsers an.
// Der Server bekommt nur die Adresse und zwei öffentliche Schlüssel, nie einen Inhalt.

import type { Rufe, RufeLage } from "../app/ports";

/** Öffentlicher VAPID-Schlüssel des Servers. Der geheime liegt nur bei der Funktion «rufe». */
export const VAPID_OEFFENTLICH = "BIgBR1zNZdCzc3GgHTmYDmqiBWlTz1w2JQbSY5inqsR-MoLmXsAOw9QHJmbbG17YU6FF1MevlIMGF3JW-fpRSxk";

const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const eigenstaendig = () => matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const kann = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function ausText(s: string): Uint8Array<ArrayBuffer> {
  const roh = atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(roh.length));
  for (let i = 0; i < roh.length; i++) out[i] = roh.charCodeAt(i);
  return out;
}

function zuText(buf: ArrayBuffer | null): string {
  if (!buf) return "";
  let s = "";
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function registrierung(): Promise<ServiceWorkerRegistration | undefined> {
  return (await navigator.serviceWorker.getRegistration()) ?? undefined;
}

export function createRufe(): Rufe {
  return {
    async lage(): Promise<RufeLage> {
      if (!kann()) return ios() && !eigenstaendig() ? "homescreen" : "geht-nicht";
      if (Notification.permission === "denied") return "abgelehnt";
      const reg = await registrierung();
      if (!reg) return "geht-nicht";
      return (await reg.pushManager.getSubscription()) && Notification.permission === "granted" ? "an" : "aus";
    },
    async anmelden() {
      if (!kann()) throw new Error("geht nicht");
      // Zuerst fragen, noch im Tippen: Safari fragt sonst nicht.
      const erlaubt = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (erlaubt !== "granted") throw new Error("nicht erlaubt");
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ausText(VAPID_OEFFENTLICH) }));
      return { endpoint: sub.endpoint, p256dh: zuText(sub.getKey("p256dh")), auth: zuText(sub.getKey("auth")) };
    },
    async abmelden() {
      if (!kann()) return undefined;
      const sub = await (await registrierung())?.pushManager.getSubscription();
      if (!sub) return undefined;
      const endpoint = sub.endpoint;
      await sub.unsubscribe().catch(() => false);
      return endpoint;
    },
  };
}
