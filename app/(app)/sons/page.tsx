"use client";
import { useEffect, useState } from "react";
import { SOUNDS, useSounds } from "@/components/SoundEngine";
import ConseilsSante from "@/components/ConseilsSante";

const TIMERS = [10, 20, 30, 60];

function useRemaining(end: number | null) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!end) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [end]);
  if (!end) return null;
  const s = Math.max(0, Math.round((end - now) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function SonsPage() {
  const { active, toggle, setVolume, stopAll, timerEnd, setTimer } = useSounds();
  const remaining = useRemaining(timerEnd);
  const anyOn = Object.keys(active).length > 0;

  return (
    <div className="stack">
      <div>
        <h1>Sons de nature</h1>
        <p className="muted">Combine plusieurs sons et règle leur volume. Ils continuent pendant que tu navigues dans l'app.</p>
      </div>

      <div className="grid2">
        {SOUNDS.map((s) => {
          const on = s.id in active;
          return (
            <div key={s.id} className={`sound ${on ? "on" : ""}`}>
              <button
                onClick={() => toggle(s.id)}
                style={{ all: "unset", cursor: "pointer", display: "flex", flexDirection: "column", gap: 4 }}
                aria-pressed={on}
              >
                <span className="emoji">{s.emoji}</span>
                <strong>{s.label}</strong>
                <span className="muted small">{on ? "En lecture · toucher pour arrêter" : "Toucher pour écouter"}</span>
              </button>
              {on && (
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={active[s.id]}
                  onChange={(e) => setVolume(s.id, Number(e.target.value))}
                  aria-label={`Volume ${s.label}`}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="card stack" style={{ gap: "0.6rem" }}>
        <div className="header-row">
          <strong>Minuteur</strong>
          {remaining && <span className="muted">Arrêt dans {remaining}</span>}
        </div>
        <div className="chips">
          {TIMERS.map((m) => (
            <button key={m} className="chip" onClick={() => setTimer(m)} disabled={!anyOn}>
              {m} min
            </button>
          ))}
          {timerEnd && (
            <button className="chip" onClick={() => setTimer(null)}>
              Annuler
            </button>
          )}
        </div>
      </div>

      {anyOn && (
        <button className="btn secondary block" onClick={stopAll}>
          Tout arrêter
        </button>
      )}

      <ConseilsSante />
    </div>
  );
}
