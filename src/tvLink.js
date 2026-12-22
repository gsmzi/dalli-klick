// Verbindung zwischen Handy (Sender) und Fernseher (Empfänger) über Google Cast.
// Beide Seiten tauschen nur JSON-Nachrichten aus, das Spiel selbst läuft auf dem Handy.
import { useSyncExternalStore } from "react";
import { CAST_APP_ID } from "./castConfig.js";

const NAMESPACE = "urn:x-cast:de.dalliklick.sync";
const SENDER_SDK = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";
const RECEIVER_SDK = "https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js";

// Nur mit "npm run dev": Fernseher in einem zweiten Tab nachstellen.
// Handy: /?cast-sim   Fernseher: /?role=tv&cast-sim
const SIMULATE = import.meta.env.DEV && new URLSearchParams(window.location.search).has("cast-sim");
const openSimChannel = () => new BroadcastChannel("dalliklick_cast_sim");

export const tvConfigured = SIMULATE || CAST_APP_ID !== "";

// status: off | no-tv | ready | connecting | connected
let link = { status: "off", name: "" };
const linkListeners = new Set();
const messageListeners = new Set();
let transport = null;
let started = false;

function setLink(status, name = "") {
  if (link.status === status && link.name === name) return;
  link = { status, name };
  linkListeners.forEach((cb) => cb());
}

const subscribeLink = (cb) => {
  linkListeners.add(cb);
  return () => linkListeners.delete(cb);
};
export const useTvLink = () => useSyncExternalStore(subscribeLink, () => link);

const parse = (data) => (typeof data === "string" ? JSON.parse(data) : data);
const emit = (data) => {
  const message = parse(data);
  messageListeners.forEach((cb) => cb(message));
};

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Nicht geladen: ${src}`));
    document.head.append(script);
  });
}

function decodeName(name) {
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

/* ---------- Handy ---------- */

function startSimulatedSender() {
  const channel = openSimChannel();
  channel.onmessage = (e) => link.status === "connected" && emit(e.data);
  transport = {
    connect: async () => setLink("connected", "Test-Fernseher"),
    disconnect: () => {
      channel.postMessage({ type: "stop" });
      setLink("ready");
    },
    send: async (message) => channel.postMessage(message),
  };
  setLink("ready");
}

async function startCastSender() {
  const available = new Promise((resolve) => {
    window.__onGCastApiAvailable = resolve;
  });
  await loadScript(SENDER_SDK);
  if (!(await available)) return;

  const { framework } = window.cast;
  const context = framework.CastContext.getInstance();
  context.setOptions({
    receiverApplicationId: CAST_APP_ID,
    autoJoinPolicy: window.chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
  });

  let session = null;
  const onMessage = (_namespace, data) => emit(data);
  const update = () => {
    const state = context.getCastState();
    const current = state === framework.CastState.CONNECTED ? context.getCurrentSession() : null;
    if (current !== session) {
      session?.removeMessageListener(NAMESPACE, onMessage);
      session = current;
      session?.addMessageListener(NAMESPACE, onMessage);
    }
    if (session) setLink("connected", decodeName(session.getCastDevice().friendlyName));
    else if (state === framework.CastState.NO_DEVICES_AVAILABLE) setLink("no-tv");
    else setLink(state === framework.CastState.CONNECTING ? "connecting" : "ready");
  };

  transport = {
    connect: () => context.requestSession(),
    disconnect: () => context.endCurrentSession(true),
    send: (message) => session?.sendMessage(NAMESPACE, message),
  };
  context.addEventListener(framework.CastContextEventType.CAST_STATE_CHANGED, update);
  context.addEventListener(framework.CastContextEventType.SESSION_STATE_CHANGED, update);
  update();
}

export function startTvSender() {
  if (started || !tvConfigured) return;
  started = true;
  if (SIMULATE) startSimulatedSender();
  else startCastSender().catch((e) => console.warn("Google Cast nicht verfügbar:", e));
}

// Muss direkt aus einem Klick heraus aufgerufen werden, öffnet die Geräteauswahl
export async function connectTv() {
  try {
    await transport?.connect();
  } catch (e) {
    // Auch das Schließen der Geräteauswahl landet hier
    if (e !== "cancel") console.warn("Verbindung zum Fernseher fehlgeschlagen:", e);
  }
}

export const disconnectTv = () => transport?.disconnect();

export async function sendToTv(message) {
  try {
    await transport?.send(message);
    return true;
  } catch (e) {
    console.warn("Nachricht an den Fernseher fehlgeschlagen:", e);
    return false;
  }
}

export function onTvMessage(cb) {
  messageListeners.add(cb);
  return () => messageListeners.delete(cb);
}

/* ---------- Fernseher ---------- */

let sendToPhoneImpl = () => {};
export const sendToPhone = (message) => sendToPhoneImpl(message);

export function startTvReceiver() {
  if (started) return;
  started = true;

  if (SIMULATE) {
    const channel = openSimChannel();
    channel.onmessage = (e) => emit(e.data);
    sendToPhoneImpl = (message) => channel.postMessage(message);
    sendToPhone({ type: "hello" });
    return;
  }

  loadScript(RECEIVER_SDK)
    .then(() => {
      const { framework } = window.cast;
      const context = framework.CastReceiverContext.getInstance();
      context.addCustomMessageListener(NAMESPACE, (e) => emit(e.data));
      context.addEventListener(framework.system.EventType.SENDER_CONNECTED, () => sendToPhone({ type: "hello" }));
      sendToPhoneImpl = (message) => context.sendCustomMessage(NAMESPACE, undefined, message);
      context.start({
        customNamespaces: { [NAMESPACE]: framework.system.MessageType.JSON },
        // Hier läuft kein Video: Ohne diese Angabe beendet sich der Empfänger nach kurzer Zeit
        disableIdleTimeout: true,
        skipPlayersLoad: true,
        statusText: "Dalli Klick",
      });
    })
    .catch((e) => console.error("Cast-Empfänger nicht gestartet:", e));
}
