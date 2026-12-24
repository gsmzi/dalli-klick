import React, { useState } from "react";

// Steuerung auf dem Handy, während der Fernseher das Bild und den Punktestand zeigt
export default function PhoneRemote({
  lost,
  file,
  solution,
  imageLabel,
  modeLabel = "",
  stepIndex,
  stepsTotal,
  points,
  teams,
  lastAward,
  isLastImage,
  autoInterval,
  autoPaused,
  soundOn,
  showFinale,
  onAdvance,
  onPrevStep,
  onSolve,
  onNextImage,
  onReset,
  onAward,
  onUndo,
  onToggleAuto,
  onToggleSound,
  onOpenFinale,
  onCloseFinale,
  onNewGame,
  onHome,
  onDisconnect,
}) {
  const [showSolution, setShowSolution] = useState(true);
  const solved = stepIndex >= stepsTotal;

  return (
    <div className="game-root remote">
      <header className="remote-bar">
        <span className="remote-tv" style={lost ? { color: "#fbbf24" } : undefined}>
          📺 {lost ? "Fernseher antwortet nicht …" : "Mit Fernseher verbunden"}
        </span>
        <button className="menu-btn" onClick={onDisconnect}>Trennen</button>
      </header>

      {showFinale ? (
        <section className="remote-finale">
          <div style={{ fontSize: "3rem" }}>🏆</div>
          <strong style={{ fontSize: "1.2rem" }}>Die Siegerehrung läuft auf dem Fernseher.</strong>
          <button className="menu-btn" onClick={onCloseFinale}>◀ Zurück zum Spiel</button>
          <button className="menu-btn" onClick={onNewGame} style={{ background: "#4f46e5" }}>🔄 Neues Spiel</button>
          <button className="menu-btn" onClick={onHome}>🏠 Startseite</button>
        </section>
      ) : (
        <>
          <section className="remote-main">
            <button
              className="remote-solution"
              onClick={() => setShowSolution((v) => !v)}
              aria-label={showSolution ? "Lösung verdecken" : "Lösung zeigen"}
            >
              {showSolution && file?.url ? <img src={file.url} alt="" /> : <span className="remote-hidden">🙈</span>}
              <span style={{ minWidth: 0 }}>
                <small>{imageLabel} · nur hier zu sehen</small>
                <strong>{showSolution ? solution : "Lösung verdeckt"}</strong>
              </span>
            </button>

            <div className="remote-progress">
              <span>Schritt {stepIndex} / {stepsTotal}{modeLabel ? ` · ${modeLabel}` : ""}</span>
              <strong style={{ color: lastAward ? "#64748b" : "#4ade80" }}>
                {lastAward ? "Vergeben ✓" : points === 1 ? "1 Punkt" : `${points} Punkte`}
              </strong>
              <div><div style={{ width: `${(stepIndex / stepsTotal) * 100}%` }} /></div>
            </div>

            <button className="remote-advance" onClick={onAdvance}>
              {solved ? (isLastImage ? "🏆 Zum Finale" : "Nächstes Bild ▶") : "Aufdecken"}
            </button>

            <div className="remote-row">
              <button className="menu-btn" onClick={onPrevStep} disabled={stepIndex === 0 || !!lastAward}>◀ Zurück</button>
              <button className="menu-btn" onClick={onSolve} disabled={solved}>💡 Auflösen</button>
              <button className="menu-btn" onClick={onNextImage}>{isLastImage ? "🏆 Finale" : "⏭ Bild"}</button>
              {autoInterval > 0 && (
                <button className="menu-btn" onClick={onToggleAuto}>{autoPaused ? "▶ Automatik" : "⏸ Automatik"}</button>
              )}
            </div>
          </section>

          <section className="remote-side">
            <div className="remote-teams">
              {teams.map((t, i) => {
                const isWinner = lastAward?.teamIdx === i;
                return (
                  <button
                    key={t.key}
                    onClick={() => onAward(i)}
                    disabled={!!lastAward}
                    style={{
                      borderLeft: `8px solid ${t.color}`,
                      background: isWinner ? `${t.color}33` : "#151b2c",
                      opacity: lastAward && !isWinner ? 0.45 : 1,
                    }}
                  >
                    <span style={{ color: t.color }}>{t.name}</span>
                    <strong>
                      {t.score}
                      {isWinner && <small style={{ color: t.color }}> +{lastAward.pts}</small>}
                    </strong>
                  </button>
                );
              })}
            </div>
            {lastAward && (
              <button className="menu-btn" onClick={onUndo} style={{ background: "#450a0a", borderColor: "#991b1b", color: "#fecaca" }}>
                ↩ Punkte rückgängig
              </button>
            )}
            <div className="remote-row remote-extras">
              <button className="menu-btn" onClick={onReset} aria-label="Bild neu verdecken">↺ Verdecken</button>
              <button className="menu-btn" onClick={onToggleSound} aria-label={soundOn ? "Ton ausschalten" : "Ton einschalten"}>
                {soundOn ? "🔊" : "🔇"}
              </button>
              <button className="menu-btn" onClick={onOpenFinale} aria-label="Zum Finale">🏆</button>
              <button className="menu-btn" onClick={onHome} aria-label="Startseite">🏠</button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
