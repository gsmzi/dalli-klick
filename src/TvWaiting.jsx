import React from "react";

// Startbild auf dem Fernseher, bis auf dem Handy das Spiel gestartet wird
export default function TvWaiting({ teams }) {
  return (
    <div className="tv-waiting">
      <div style={{ fontSize: "7vw", lineHeight: 1 }}>🎯</div>
      <h1>DALLI KLICK</h1>
      <p>Gleich geht es los. Das Spiel wird auf dem Handy gestartet.</p>
      <div className="tv-waiting-teams">
        {teams.map((t) => (
          <span key={t.key} style={{ borderColor: t.color, color: t.color }}>{t.name}</span>
        ))}
      </div>
    </div>
  );
}
