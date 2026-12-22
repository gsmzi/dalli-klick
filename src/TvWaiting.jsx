import React from "react";
import TvQr from "./TvQr.jsx";

// Startbild auf dem Fernseher: erst QR-Code zum Verbinden, dann warten, bis auf dem Handy gestartet wird
export default function TvWaiting({ teams, link }) {
  const paired = link.status === "paired";
  return (
    <div className="tv-waiting">
      <h1>🎯 DALLI KLICK</h1>
      {paired ? (
        <>
          <p>Handy verbunden. Gleich geht es los, das Spiel wird auf dem Handy gestartet.</p>
          <div className="tv-waiting-teams">
            {teams.map((t) => (
              <span key={t.key} style={{ borderColor: t.color, color: t.color }}>{t.name}</span>
            ))}
          </div>
        </>
      ) : link.status === "off" ? (
        <p>Die Verbindung zum Handy geht nur, wenn die Seite über https geöffnet wird.</p>
      ) : (
        <>
          <TvQr url={link.url} size="42vh" />
          <p>
            {link.status === "connecting"
              ? "Verbindung ins Internet wird aufgebaut …"
              : "Mit der Handykamera scannen, dann wird das Handy zur Steuerung."}
          </p>
        </>
      )}
      <div className="tv-waiting-actions">
        <button autoFocus>⛶ Vollbild und Ton einschalten</button>
        <button onClick={() => window.location.assign("?role=main")}>Ohne Handy spielen</button>
      </div>
    </div>
  );
}
