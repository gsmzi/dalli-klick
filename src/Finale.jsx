import React, { useEffect, useMemo, useRef } from "react";

const PODIUM_STYLE = {
  1: { color: "#facc15", height: 220, medal: "🥇", label: "1. Platz" },
  2: { color: "#cbd5e1", height: 160, medal: "🥈", label: "2. Platz" },
  3: { color: "#d97706", height: 115, medal: "🥉", label: "3. Platz" },
};

const CONFETTI_COLORS = ["#facc15", "#4ade80", "#38bdf8", "#f472b6", "#a78bfa", "#fb923c"];

// Teams nach Punkten sortieren; Gleichstand teilt sich den Platz (1, 1, 3, ...)
function rankTeams(teams) {
  const sorted = teams
    .map((t, idx) => ({ ...t, idx }))
    .sort((a, b) => b.score - a.score || a.idx - b.idx);
  let lastScore = null;
  let lastRank = 0;
  return sorted.map((t, i) => {
    const rank = t.score === lastScore ? lastRank : i + 1;
    lastScore = t.score;
    lastRank = rank;
    return { ...t, rank };
  });
}

function Confetti() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return undefined;

    let raf = 0;
    const started = performance.now();
    const spawnUntil = 6000;
    const particles = [];

    const spawn = (w, burst) => {
      particles.push({
        x: burst ? w / 2 + (Math.random() - 0.5) * w * 0.3 : Math.random() * w,
        y: burst ? canvas.clientHeight * 0.35 : -20,
        vx: burst ? (Math.random() - 0.5) * 14 : (Math.random() - 0.5) * 2,
        vy: burst ? -Math.random() * 12 - 4 : Math.random() * 2 + 2,
        size: Math.random() * 8 + 6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      });
    };

    for (let i = 0; i < 160; i++) spawn(canvas.clientWidth, true);

    const draw = (now) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (now - started < spawnUntil && particles.length < 400) {
        for (let i = 0; i < 3; i++) spawn(w, false);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy += 0.18;
        p.vx *= 0.99;
        p.vy = Math.min(p.vy, 5);
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y > h + 30) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }

      if (particles.length > 0 || now - started < spawnUntil) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
    />
  );
}

export default function Finale({ compact = false, showButtons = true, teams, imagesPlayed, onClose, onNewGame }) {
  const ranked = useMemo(() => rankTeams(teams), [teams]);
  const winners = ranked.filter((t) => t.rank === 1);
  const isTie = winners.length > 1;

  // Podest: Platz 2 links, Platz 1 Mitte, Platz 3 rechts
  const podiumTeams = ranked.filter((t) => t.rank <= 3).slice(0, 3);
  const podiumOrder = [podiumTeams[1], podiumTeams[0], podiumTeams[2]].filter(Boolean);
  const rest = ranked.slice(podiumTeams.length);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 40,
        background: "radial-gradient(ellipse at center, #1e1b4b 0%, #0c0e14 75%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: compact ? 8 : 24,
        padding: compact ? 8 : 24,
        overflow: "hidden",
        animation: "finaleFadeIn 0.5s ease-out",
      }}
    >
      <Confetti />

      <div style={{ textAlign: "center", position: "relative" }}>
        <div style={{ fontSize: "clamp(1rem, 2vw, 1.3rem)", color: "#a5b4fc", fontWeight: 700, letterSpacing: 2 }}>
          🏁 FINALE · {imagesPlayed} {imagesPlayed === 1 ? "Bild" : "Bilder"} gespielt
        </div>
        <h1 style={{ margin: compact ? 0 : "8px 0 0", fontSize: compact ? "1.7rem" : "clamp(2.2rem, 6vw, 4.5rem)", lineHeight: 1.1, color: "#fff" }}>
          {isTie
            ? `🤝 Gleichstand: ${winners.map((t) => t.name).join(" & ")}!`
            : `🏆 ${winners[0]?.name} gewinnt!`}
        </h1>
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", gap: compact ? 8 : 18, position: "relative" }}>
        {podiumOrder.map((t, i) => {
          const style = PODIUM_STYLE[t.rank] || PODIUM_STYLE[3];
          return (
            <div
              key={t.key}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "clamp(110px, 16vw, 190px)" }}
            >
              <div style={{ fontSize: compact ? "1.5rem" : "clamp(2rem, 4vw, 3rem)", lineHeight: 1.2 }}>{style.medal}</div>
              <div style={{ fontSize: compact ? "1rem" : "clamp(1.2rem, 2.5vw, 1.8rem)", lineHeight: 1.25, fontWeight: 800, color: t.color || "#fff" }}>{t.name}</div>
              <div style={{ fontSize: compact ? "1.3rem" : "clamp(1.6rem, 3.5vw, 2.6rem)", lineHeight: 1.25, fontWeight: 900, color: style.color, marginBottom: compact ? 4 : 8 }}>
                {t.score} Pkt
              </div>
              <div
                style={{
                  width: "100%",
                  height: compact ? `${Math.round(style.height / 10)}vh` : style.height,
                  background: `linear-gradient(180deg, ${style.color} 0%, rgba(15, 23, 42, 0.9) 100%)`,
                  borderRadius: "12px 12px 0 0",
                  display: "grid",
                  placeItems: "start center",
                  paddingTop: 10,
                  fontSize: "1.1rem",
                  fontWeight: 800,
                  color: "#0f172a",
                  transformOrigin: "bottom",
                  animation: `podiumRise 0.8s cubic-bezier(0.2, 0.9, 0.3, 1.2) ${0.2 + (2 - i) * 0.15}s both`,
                }}
              >
                {style.label}
              </div>
            </div>
          );
        })}
      </div>

      {rest.length > 0 && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", position: "relative" }}>
          {rest.map((t) => (
            <div
              key={t.key}
              style={{
                padding: "6px 14px",
                background: "rgba(30, 41, 59, 0.8)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 10,
                color: "#cbd5e1",
                fontWeight: 700,
              }}
            >
              {t.rank}. {t.name}: {t.score} Pkt
            </div>
          ))}
        </div>
      )}

      {showButtons && <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", position: "relative" }}>
        <button onClick={onClose} style={{ background: "#1e293b" }} title="Finale schließen (Esc)">
          ◀ Zurück zum Spiel
        </button>
        <button
          onClick={onNewGame}
          style={{ background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)", border: "none", color: "#fff" }}
        >
          🔄 Neues Spiel
        </button>
      </div>}
    </div>
  );
}
