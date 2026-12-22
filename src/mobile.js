import { useEffect, useSyncExternalStore } from "react";

function useMedia(query) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches
  );
}

// Handy, egal ob hochkant oder quer gehalten
export const useCompact = () => useMedia("(max-width: 760px), (max-height: 520px)");
// Browser auf Samsung-, LG- und Fire-TV-Geräten: Dort startet die Seite gleich als Anzeige für das Handy
export const isTvBrowser = /SMART-TV|SmartTV|Web0S|NetCast|HbbTV|Android TV|GoogleTV|\bAFT[A-Z]/i.test(navigator.userAgent);
export const usePortrait = () => useMedia("(orientation: portrait)");

// Muss direkt aus einem Klick heraus aufgerufen werden. Android: Vollbild im Querformat.
// Das iPhone kann das im Browser nicht, dort hilft "Zum Home-Bildschirm".
export async function enterMobileFullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
    await window.screen.orientation?.lock?.("landscape");
  } catch {
    // Nicht unterstützt oder abgelehnt: Das Spiel läuft auch ohne Vollbild
  }
}

// Bildschirm während des Spiels anlassen, sonst bricht auch die Übertragung zum Fernseher ab
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return undefined;
    let lock = null;
    let stopped = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const l = await navigator.wakeLock.request("screen");
        if (stopped) l.release();
        else lock = l;
      } catch {
        // z. B. im Energiesparmodus nicht erlaubt
      }
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", request);
      lock?.release().catch(() => {});
    };
  }, [active]);
}
