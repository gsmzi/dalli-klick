// Verbindung zwischen Handy (Steuerung) und Fernseher (Anzeige).
//
// Die Seite liegt auf einem reinen Dateiserver, deshalb vermitteln öffentliche MQTT-Dienste.
// Der Fernseher erzeugt einen Zufallsschlüssel und zeigt ihn als QR-Code. Alle Nachrichten sind
// damit verschlüsselt (AES-GCM), auch der Name des Themas ist daraus abgeleitet. Der Schlüssel steht
// im Teil hinter dem # der Adresse und wird dadurch an keinen Server geschickt.
// Jede Nachricht geht über alle Dienste gleichzeitig, damit der Ausfall eines Dienstes nicht stört.
import { useSyncExternalStore } from "react";
import { connectMqtt } from "./mqtt.js";

const BROKERS = ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt"];
const PING_MS = 5000;
const LOST_MS = 13000;
const SESSION_KEY = "dalliklick_tv_link";

// Handy:     off | connecting | connected | lost
// Fernseher: off | connecting | waiting | paired | lost, dazu die Adresse für den QR-Code
let link = { status: "off", url: "" };
const linkListeners = new Set();
const messageListeners = new Set();
let room = null;

function setLink(status, url = link.url) {
  if (link.status === status && link.url === url) return;
  link = { status, url };
  linkListeners.forEach((cb) => cb());
}

const subscribeLink = (cb) => {
  linkListeners.add(cb);
  return () => linkListeners.delete(cb);
};
export const useTvLink = () => useSyncExternalStore(subscribeLink, () => link);

export function onTvMessage(cb) {
  messageListeners.add(cb);
  return () => messageListeners.delete(cb);
}
const emit = (message) => messageListeners.forEach((cb) => cb(message));

/* ---------- Verschlüsselter Raum ---------- */

const utf8 = new TextEncoder();
const SECRET = /^[\w-]{22}$/;

function createSecret() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function openRoom(secret, side, { onOpen, onMessage }) {
  const derive = async (purpose) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", utf8.encode(`dalliklick:${purpose}:${secret}`)));
  const key = await crypto.subtle.importKey("raw", await derive("key"), "AES-GCM", false, ["encrypt", "decrypt"]);
  const name = Array.from((await derive("topic")).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
  const inbox = `dalliklick/${name}/${side}`;
  const outbox = `dalliklick/${name}/${side === "tv" ? "phone" : "tv"}`;

  const me = createSecret();
  const seen = new Set();
  let counter = 0;

  const receive = async (bytes) => {
    let message;
    try {
      const params = { name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: utf8.encode(inbox) };
      message = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(params, key, bytes.slice(12))));
    } catch {
      return; // Fremde oder beschädigte Nachricht
    }
    // Jede Nachricht kommt über mehrere Dienste an, nur die erste zählt
    const id = `${message.from}:${message.n}`;
    if (seen.has(id)) return;
    seen.add(id);
    if (seen.size > 1000) seen.delete(seen.values().next().value);
    onMessage(message);
  };

  const clients = BROKERS.map((url) => connectMqtt(url, inbox, { onOpen, onMessage: receive }));

  return {
    me,
    // Liefert die laufende Nummer der Nachricht oder 0, wenn gerade kein Dienst erreichbar ist
    async send(message) {
      const n = ++counter;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const params = { name: "AES-GCM", iv, additionalData: utf8.encode(outbox) };
      const cipher = await crypto.subtle.encrypt(params, key, utf8.encode(JSON.stringify({ ...message, from: me, n })));
      const payload = new Uint8Array(12 + cipher.byteLength);
      payload.set(iv);
      payload.set(new Uint8Array(cipher), 12);
      return clients.filter((c) => c.publish(outbox, payload)).length > 0 ? n : 0;
    },
    wake: () => clients.forEach((c) => c.wake()),
    close: () => clients.forEach((c) => c.close()),
  };
}

const readSession = () => {
  try {
    const secret = sessionStorage.getItem(SESSION_KEY);
    return SECRET.test(secret || "") ? secret : null;
  } catch {
    return null;
  }
};
const writeSession = (secret) => {
  try {
    if (secret) sessionStorage.setItem(SESSION_KEY, secret);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ohne Speicher muss nach dem Neuladen neu gescannt werden
  }
};

/* ---------- Handy ---------- */

let phoneRun = 0;
let lastStateSent = 0;
let stopPhone = () => {};

function leaveTv() {
  phoneRun += 1;
  stopPhone();
  stopPhone = () => {};
  room?.close();
  room = null;
  writeSession(null);
  setLink("off");
}

async function joinTv(secret) {
  leaveTv();
  const run = phoneRun;
  writeSession(secret);
  setLink("connecting");
  let heardAt = 0;

  const opened = await openRoom(secret, "phone", {
    onOpen: () => room?.send({ type: "join" }),
    onMessage: (message) => {
      if (run !== phoneRun) return;
      heardAt = Date.now();
      if (message.type === "welcome") {
        // Ein anderes Handy hat den Fernseher übernommen
        if (message.to !== opened.me) return leaveTv();
        setLink("connected");
        emit({ type: "hello" });
        return;
      }
      if (link.status === "lost") setLink("connected");
      if (message.type === "pong") {
        // Dem Fernseher fehlt der letzte Stand, z. B. nach einem kurzen Verbindungsabbruch
        if (message.stateN !== lastStateSent) emit({ type: "hello" });
        return;
      }
      emit(message);
    },
  });
  if (run !== phoneRun) return opened.close();
  room = opened;

  const timer = setInterval(() => {
    opened.send({ type: "ping" });
    if (link.status === "connected" && Date.now() - heardAt > LOST_MS) setLink("lost");
  }, PING_MS);
  const onVisible = () => {
    if (document.visibilityState !== "visible") return;
    opened.wake();
    opened.send({ type: "ping" });
  };
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("online", onVisible);
  stopPhone = () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("online", onVisible);
  };
}

// Schlüssel aus dem QR-Code übernehmen und aus der Adresszeile entfernen
function joinFromAddress() {
  const secret = window.location.hash.match(/^#tv=(.+)$/)?.[1];
  if (!secret) return false;
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  if (!SECRET.test(secret)) return false;
  joinTv(secret).catch((e) => console.warn("Verbindung zum Fernseher fehlgeschlagen:", e));
  return true;
}

let phoneStarted = false;
export function startPhoneLink() {
  if (phoneStarted || !crypto.subtle) return;
  phoneStarted = true;
  window.addEventListener("hashchange", joinFromAddress);
  if (joinFromAddress()) return;
  const secret = readSession();
  if (secret) joinTv(secret).catch((e) => console.warn("Verbindung zum Fernseher fehlgeschlagen:", e));
}

export async function disconnectTv() {
  await room?.send({ type: "stop" });
  leaveTv();
}

export async function sendToTv(message) {
  const n = (await room?.send(message)) || 0;
  if (message.type === "state" && n > lastStateSent) lastStateSent = n;
  return n > 0;
}

/* ---------- Fernseher ---------- */

export const sendToPhone = (message) => room?.send(message);

let tvStarted = false;
export async function startTvReceiver() {
  if (tvStarted) return;
  tvStarted = true;
  if (!crypto.subtle) {
    console.error("Verschlüsselung nicht verfügbar, die Seite muss über https geöffnet werden");
    return;
  }

  const secret = readSession() || createSecret();
  writeSession(secret);
  setLink("connecting", `${window.location.origin}${window.location.pathname}#tv=${secret}`);

  let phone = null;
  let heardAt = 0;
  let stateN = 0;

  room = await openRoom(secret, "tv", {
    onOpen: () => {
      if (link.status === "connecting") setLink("waiting");
    },
    onMessage: (message) => {
      if (message.type === "join" || (message.type === "ping" && !phone)) {
        if (phone !== message.from) stateN = 0;
        phone = message.from;
        room.send({ type: "welcome", to: phone });
      }
      if (message.from !== phone) {
        if (message.type === "ping") room.send({ type: "welcome", to: phone });
        return;
      }
      heardAt = Date.now();
      if (message.type === "stop") {
        phone = null;
        setLink("waiting");
        emit(message);
        return;
      }
      setLink("paired");
      if (message.type === "ping") {
        room.send({ type: "pong", stateN });
      } else if (message.type === "state") {
        // Ältere Stände können über den langsameren Dienst später eintreffen
        if (message.n <= stateN) return;
        stateN = message.n;
        emit(message);
      } else {
        emit(message);
      }
    },
  });

  setInterval(() => {
    if (link.status === "paired" && Date.now() - heardAt > LOST_MS) setLink("lost");
  }, 2000);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && room.wake());
}
