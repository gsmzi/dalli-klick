// Spielstand vom Handy zum Fernseher übertragen.
// Mitgelieferte Bilder lädt der Fernseher selbst. Eigene Bilder liegen nur auf dem Handy,
// der Fernseher fordert sie einzeln an und bekommt sie verkleinert in Teilstücken.
import { useCallback, useEffect } from "react";
import { onTvMessage, sendToPhone, sendToTv, startTvReceiver } from "./tvLink.js";

const PART_LENGTH = 40000; // Kleine Stücke, damit der Spielstand dazwischen nicht warten muss
const TV_IMAGE_W = 1280;
const TV_IMAGE_H = 720;
const RETRY_MS = 8000;

const describeFile = (f) => (!f ? null : f.isDefault ? { name: f.name } : { name: f.name, upload: f.url });

function toTvState(state) {
  const { files, current, ...rest } = state;
  return {
    ...rest,
    current,
    fileCount: files.length,
    currentFile: describeFile(files[current]),
    nextFile: files.length > 1 ? describeFile(files[(current + 1) % files.length]) : null,
  };
}

async function sendImage(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const scale = Math.min(1, TV_IMAGE_W / image.naturalWidth, TV_IMAGE_H / image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  const data = canvas.toDataURL("image/jpeg", 0.82);

  const parts = Math.ceil(data.length / PART_LENGTH);
  for (let part = 0; part < parts; part++) {
    const chunk = data.slice(part * PART_LENGTH, (part + 1) * PART_LENGTH);
    if (!(await sendToTv({ type: "image", id: url, part, parts, chunk }))) return;
  }
}

// Handy: liefert eine Funktion, die den aktuellen Stand schickt, und beantwortet Anfragen des Fernsehers
export function useTvSender(connected, stateRef) {
  const sendState = useCallback(() => {
    if (connected) sendToTv({ type: "state", state: toTvState(stateRef.current) });
  }, [connected, stateRef]);

  useEffect(() => {
    if (!connected) return undefined;
    return onTvMessage((message) => {
      if (message.type === "hello") {
        sendState();
      } else if (message.type === "need-image" && stateRef.current.files.some((f) => f.url === message.id)) {
        sendImage(message.id).catch((e) => console.warn("Bild nicht übertragen:", e));
      }
    });
  }, [connected, sendState, stateRef]);

  return sendState;
}

// Fernseher: übernimmt jeden Stand vom Handy über applyState
export function useTvReceiver(active, applyState) {
  useEffect(() => {
    if (!active) return undefined;
    const uploads = new Map(); // id → { url, chunks, askedAt }
    let latest = null;
    let filesKey = "";

    const toFile = (f) => {
      if (!f) return { name: "", url: "", isDefault: false };
      if (f.upload) return { name: f.name, url: uploads.get(f.upload)?.url || "", isDefault: false };
      return { name: f.name, url: `./bilder/${f.name}`, isDefault: true };
    };

    const apply = () => {
      const { fileCount, currentFile, nextFile, ...state } = latest;
      const shown = toFile(currentFile);
      const upcoming = toFile(nextFile);
      // Bilderliste nur bei Änderungen ersetzen, sonst würde das Bild bei jedem Schritt neu geladen
      const key = [fileCount, state.current, currentFile?.upload, shown.name, shown.url.length, nextFile?.upload, upcoming.name, upcoming.url.length].join("|");
      if (key !== filesKey) {
        filesKey = key;
        const files = Array.from({ length: fileCount }, () => toFile(null));
        if (nextFile) files[(state.current + 1) % fileCount] = upcoming;
        if (currentFile) files[state.current] = shown;
        state.files = files;
      }
      applyState(state);
    };

    const requestUploads = () => {
      const wanted = [latest.currentFile, latest.nextFile].map((f) => f?.upload).filter(Boolean);
      for (const id of uploads.keys()) if (!wanted.includes(id)) uploads.delete(id);
      for (const id of wanted) {
        const entry = uploads.get(id);
        if (entry && (entry.url || Date.now() - entry.askedAt < RETRY_MS)) continue;
        uploads.set(id, { url: "", chunks: [], askedAt: Date.now() });
        sendToPhone({ type: "need-image", id });
      }
    };

    const stopListening = onTvMessage((message) => {
      if (message.type === "state") {
        latest = message.state;
        requestUploads();
        apply();
      } else if (message.type === "image") {
        const entry = uploads.get(message.id);
        if (!entry || entry.url) return;
        entry.askedAt = Date.now();
        entry.chunks[message.part] = message.chunk;
        if (entry.chunks.filter(Boolean).length === message.parts) {
          entry.url = entry.chunks.join("");
          entry.chunks = [];
          apply();
        }
      } else if (message.type === "stop") {
        applyState({ isGameActive: false, showFinale: false });
      }
    });
    startTvReceiver().catch((e) => console.error("Verbindung zum Handy nicht möglich:", e));
    // Unvollständig angekommene Bilder nach einer Wartezeit neu anfordern
    const retry = setInterval(() => latest && requestUploads(), 3000);
    return () => {
      clearInterval(retry);
      stopListening();
    };
  }, [active, applyState]);
}
