"use client";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";

const COLS = 6;
const ROWS = 8;
const TOTAL = COLS * ROWS;

// Petit "pop" synthétisé : aucun fichier audio
function usePop() {
  const ctxRef = useRef<AudioContext | null>(null);
  return useCallback(() => {
    try {
      if (!ctxRef.current) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ctxRef.current = new AC();
      }
      const ctx = ctxRef.current;
      if (ctx.state === "suspended") ctx.resume();
      const t = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.05);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 900 + Math.random() * 900;
      bp.Q.value = 1.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.9, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(t);
    } catch {}
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(12);
  }, []);
}

export default function BullesPage() {
  const [popped, setPopped] = useState<boolean[]>(() => Array(TOTAL).fill(false));
  const [feuilles, setFeuilles] = useState(0);
  const [son, setSon] = useState(true);
  const pop = usePop();
  const count = popped.filter(Boolean).length;
  const fini = count === TOTAL;

  function eclate(i: number) {
    setPopped((p) => {
      if (p[i]) return p;
      if (son) pop();
      const n = [...p];
      n[i] = true;
      return n;
    });
  }

  function nouvelle() {
    setPopped(Array(TOTAL).fill(false));
    if (fini) setFeuilles((f) => f + 1);
  }

  return (
    <div className="stack">
      <div className="header-row">
        <Link href="/quiz" className="btn ghost small">← Retour</Link>
        <button className="btn ghost small" onClick={() => setSon(!son)} aria-pressed={son}>
          {son ? "🔊 Son" : "🔇 Muet"}
        </button>
      </div>
      <div>
        <h1>Papier bulle</h1>
        <p className="muted small" style={{ margin: 0 }}>
          Éclate les bulles une à une, ou glisse ton doigt dessus. Respire doucement pendant ce temps.
        </p>
      </div>

      <div
        className="card"
        style={{ display: "grid", gridTemplateColumns: `repeat(${COLS}, 1fr)`, gap: 8, padding: 14, touchAction: "none", userSelect: "none" }}
        onPointerMove={(e) => {
          if (e.buttons !== 1 && e.pointerType === "mouse") return;
          const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
          const idx = el?.dataset.i;
          if (idx !== undefined) eclate(Number(idx));
        }}
      >
        {popped.map((p, i) => (
          <button
            key={i}
            data-i={i}
            aria-label={p ? "Bulle éclatée" : "Bulle"}
            onPointerDown={() => eclate(i)}
            style={{
              aspectRatio: "1", borderRadius: "50%", border: "none", padding: 0, cursor: "pointer",
              transition: "transform 0.12s ease, background 0.2s",
              transform: p ? "scale(0.82)" : "scale(1)",
              background: p
                ? "var(--border)"
                : "radial-gradient(circle at 32% 30%, #ffffffcc 0 14%, #bfe3da 30%, var(--primary) 100%)",
              boxShadow: p ? "inset 0 2px 4px rgba(0,0,0,0.15)" : "0 2px 6px rgba(47,111,98,0.35)",
              opacity: p ? 0.6 : 1,
            }}
          />
        ))}
      </div>

      <div className="header-row">
        <span className="muted small">
          {count} / {TOTAL} bulles{feuilles > 0 && ` · ${feuilles} feuille${feuilles > 1 ? "s" : ""} terminée${feuilles > 1 ? "s" : ""}`}
        </span>
        <button className="btn secondary small" onClick={nouvelle}>Nouvelle feuille</button>
      </div>

      {fini && (
        <div className="alert info" style={{ textAlign: "center" }}>
          Bravo 🌿 Prends une grande inspiration… et relâche. Une autre feuille ?
        </div>
      )}
    </div>
  );
}
