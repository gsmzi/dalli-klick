// Sehr kleiner MQTT-Client (Version 3.1.1, nur QoS 0) über WebSocket.
// Er abonniert genau ein Thema und verbindet sich nach Abbrüchen von selbst neu.
const KEEPALIVE_MS = 15000;
const SILENCE_MS = 40000;
const MAX_RETRY_MS = 15000;

const utf8 = new TextEncoder();

function concat(...parts) {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}

function text(value) {
  const bytes = utf8.encode(value);
  return concat([bytes.length >> 8, bytes.length & 255], bytes);
}

function packet(header, ...body) {
  const content = concat(...body);
  const length = [];
  let rest = content.length;
  do {
    const digit = rest % 128;
    rest = Math.floor(rest / 128);
    length.push(rest > 0 ? digit | 128 : digit);
  } while (rest > 0);
  return concat([header], length, content);
}

// Liest das erste vollständige Paket aus dem Puffer, sonst null
function readPacket(buffer) {
  let length = 0;
  let pos = 1;
  for (let shift = 0; ; shift += 7) {
    if (pos >= buffer.length) return null;
    const digit = buffer[pos++];
    length += (digit & 127) * 2 ** shift;
    if (digit < 128) break;
    if (shift === 21) throw new Error("Ungültige Paketlänge");
  }
  if (buffer.length < pos + length) return null;
  return { header: buffer[0], body: buffer.subarray(pos, pos + length), rest: buffer.slice(pos + length) };
}

export function connectMqtt(url, topic, { onOpen, onMessage }) {
  let socket = null;
  let open = false;
  let closed = false;
  let retries = 0;
  let retryTimer = 0;
  let startedAt = 0;
  let lastPacketAt = 0;

  const handle = (ws, { header, body }) => {
    const type = header >> 4;
    if (type === 2) {
      if (body[1] !== 0) ws.close();
      else ws.send(packet(0x82, [0, 1], text(topic), [0]));
    } else if (type === 9) {
      open = true;
      retries = 0;
      onOpen();
    } else if (type === 3) {
      const qos = (header >> 1) & 3;
      onMessage(body.slice(2 + (body[0] << 8) + body[1] + (qos > 0 ? 2 : 0)));
    }
  };

  const drop = () => {
    clearTimeout(retryTimer);
    const old = socket;
    socket = null;
    open = false;
    old?.close();
  };

  const start = () => {
    drop();
    if (closed) return;
    startedAt = lastPacketAt = Date.now();
    const ws = new WebSocket(url, "mqtt");
    let buffer = new Uint8Array(0);
    socket = ws;
    ws.binaryType = "arraybuffer";
    ws.onopen = () => {
      const clientId = `dk${crypto.getRandomValues(new Uint32Array(2)).join("")}`;
      ws.send(packet(0x10, text("MQTT"), [4, 2, 0, 60], text(clientId)));
    };
    ws.onmessage = (e) => {
      if (ws !== socket) return;
      lastPacketAt = Date.now();
      buffer = concat(buffer, new Uint8Array(e.data));
      try {
        for (let p = readPacket(buffer); p; p = readPacket(buffer)) {
          buffer = p.rest;
          handle(ws, p);
        }
      } catch {
        ws.close();
      }
    };
    ws.onclose = () => {
      if (ws !== socket) return;
      drop();
      retryTimer = setTimeout(start, Math.min(1000 * 2 ** retries++, MAX_RETRY_MS));
    };
  };

  const keepalive = setInterval(() => {
    if (!socket) return;
    if (Date.now() - lastPacketAt > SILENCE_MS) start();
    else if (open) socket.send(packet(0xc0));
  }, KEEPALIVE_MS);

  start();

  return {
    publish(target, payload) {
      if (!open || socket.readyState !== WebSocket.OPEN) return false;
      socket.send(packet(0x30, text(target), payload));
      return true;
    },
    // Nach dem Aufwecken des Handys: tote Verbindung sofort ersetzen statt auf den Zeitablauf zu warten
    wake() {
      const stale = open ? Date.now() - lastPacketAt > 10000 : Date.now() - startedAt > 3000;
      if (stale) start();
    },
    close() {
      closed = true;
      clearInterval(keepalive);
      drop();
    },
  };
}
