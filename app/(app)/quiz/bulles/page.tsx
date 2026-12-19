"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Celebration from "@/components/Celebration";

const COLS = 6;
const ROWS = 8;
const TOTAL = COLS * ROWS;

// Couleurs bien distinctes + un symbole discret pour les personnes daltoniennes
const COULEURS = [
  { id: "vert", nom: "verte", pluriel: "vertes", c1: "#bff0e0", c2: "#2f9c82", sym: "●" },
  { id: "corail", nom: "corail", pluriel: "corail", c1: "#ffd9c9", c2: "#e0704f", sym: "▲" },
  { id: "lavande", nom: "lavande", pluriel: "lavande", c1: "#e2dcff", c2: "#7b6be0", sym: "■" },
  { id: "soleil", nom: "jaune", pluriel: "jaunes", c1: "#fff1b8", c2: "#e0a821", sym: "★" },
] as const;
type CId = (typeof COULEURS)[number]["id"];

type Bulle = { couleur: CId; eclatee: boolean };

function nouvelleFeuille(): Bulle[] {
  return Array.from({ length: TOTAL }, () => ({
    couleur: COULEURS[Math.floor(Math.random() * COULEURS.length)].id,
    eclatee: false,
  }));
}

// Petit "pop" synthétisé : aucun fichier audio
function useSons() {
  const ctxRef = useRef<AudioContext | null>(null);
  const ctx = () => {
    if (!ctxRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctxRef.current = new AC();
    }
    if (ctxRef.current.state === "suspended") ctxRef.current.resume();
    return ctxRef.current;
  };
  const pop = useCallback(() => {
    try {
      const c = ctx();
      const t = c.currentTime;
      const len = Math.floor(c.sampleRate * 0.05);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = c.createBufferSource();
      src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 900 + Math.random() * 900;
      bp.Q.value = 1.5;
      const g = c.createGain();
      g.gain.setValueAtTime(0.9, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      src.connect(bp).connect(g).connect(c.destination);
      src.start(t);
    } catch {}
    navigator.vibrate?.(12);
  }, []);
  const doux = useCallback(() => {
    // petit son grave et doux pour une mauvaise couleur (pas punitif)
    try {
      const c = ctx();
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(160, t + 0.15);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.2);
    } catch {}
    navigator.vibrate?.([8, 40, 8]);
  }, []);
  const bravo = useCallback(() => {
    try {
      const c = ctx();
      [523, 659, 784].forEach((f, i) => {
        const t = c.currentTime + i * 0.09;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "sine";
        o.frequency.value = f;
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        o.connect(g).connect(c.destination);
        o.start(t);
        o.stop(t + 0.4);
      });
    } catch {}
  }, []);
  return { pop, doux, bravo };
}

export default function BullesPage() {
  const [mode, setMode] = useState<"libre" | "couleurs">("couleurs");
  const [bulles, setBulles] = useState<Bulle[]>([]);
  const [cible, setCible] = useState<CId>("vert");
  const [son, setSon] = useState(true);
  const [secoue, setSecoue] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [manches, setManches] = useState(0);
  const [feuilles, setFeuilles] = useState(0);
  const { pop, doux, bravo } = useSons();

  // Génère la feuille côté client uniquement (évite les écarts serveur/client)
  useEffect(() => {
    setBulles(nouvelleFeuille());
  }, []);

  const restantes = (b: Bulle[]) => b.filter((x) => !x.eclatee);
  const nbCible = bulles.filter((b) => !b.eclatee && b.couleur === cible).length;
  const fini = bulles.length > 0 && restantes(bulles).length === 0;
  const C = COULEURS.find((c) => c.id === cible)!;

  function choisirCible(b: Bulle[], actuelle?: CId): CId | null {
    const dispo = Array.from(new Set(restantes(b).map((x) => x.couleur))).filter((c) => c !== actuelle);
    if (dispo.length === 0) return restantes(b).length ? restantes(b)[0].couleur : null;
    return dispo[Math.floor(Math.random() * dispo.length)];
  }

  useEffect(() => {
    if (mode === "couleurs" && bulles.length && !bulles.some((b) => !b.eclatee && b.couleur === cible)) {
      const n = choisirCible(bulles, cible);
      if (n) setCible(n);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, bulles.length]);

  function eclate(i: number) {
    setBulles((p) => {
      const b = p[i];
      if (!b || b.eclatee) return p;
      if (mode === "couleurs" && b.couleur !== cible) {
        if (son) doux();
        setSecoue(i);
        setTimeout(() => setSecoue((s) => (s === i ? null : s)), 350);
        return p;
      }
      if (son) pop();
      const n = [...p];
      n[i] = { ...b, eclatee: true };
      if (mode === "couleurs") {
        setScore((s) => s + 1);
        const encore = n.some((x) => !x.eclatee && x.couleur === cible);
        if (!encore) {
          setManches((m) => m + 1);
          if (son) setTimeout(bravo, 80);
          navigator.vibrate?.(!n.some((x) => !x.eclatee) ? [30, 60, 30, 60, 60] : 0);
          const suivante = choisirCible(n, cible);
          if (suivante) setTimeout(() => setCible(suivante), 250);
        }
      }
      return n;
    });
  }

  function nouvelle() {
    const n = nouvelleFeuille();
    if (fini) setFeuilles((f) => f + 1);
    setBulles(n);
    setManches(0);
    const c = choisirCible(n);
    if (c) setCible(c);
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
          {mode === "couleurs"
            ? "Éclate seulement les bulles de la couleur demandée. Prends ton temps, il n'y a pas de chrono."
            : "Éclate les bulles une à une, ou glisse ton doigt dessus. Respire doucement pendant ce temps."}
        </p>
      </div>

      <div className="chips">
        <button className={`chip ${mode === "couleurs" ? "on" : ""}`} onClick={() => setMode("couleurs")}>🎨 Couleurs</button>
        <button className={`chip ${mode === "libre" ? "on" : ""}`} onClick={() => setMode("libre")}>🫧 Libre</button>
      </div>

      {mode === "couleurs" && !fini && (
        <div className="card" style={{ display: "flex", alignItems: "center", gap: "0.9rem", padding: "0.9rem 1rem" }} aria-live="polite">
          <span
            key={cible}
            style={{
              width: 46, height: 46, borderRadius: "50%", flexShrink: 0,
              background: `radial-gradient(circle at 32% 30%, #ffffffdd 0 14%, ${C.c1} 32%, ${C.c2} 100%)`,
              boxShadow: `0 4px 14px ${C.c2}66`, display: "flex", alignItems: "center", justifyContent: "center",
              color: "#ffffffcc", fontSize: "0.9rem", animation: "apparait 0.3s ease both",
            }}
          >
            {C.sym}
          </span>
          <div style={{ flex: 1 }}>
            <strong>Touche les bulles {C.pluriel}</strong>
            <div className="muted small">Encore {nbCible} · {score} éclatée{score > 1 ? "s" : ""}</div>
          </div>
        </div>
      )}

      <div style={{ position: "relative" }}>
      <div
        className="card"
        style={{ display: "grid", gridTemplateColumns: `repeat(${COLS}, 1fr)`, gap: 8, padding: 14, touchAction: "none", userSelect: "none" }}
        onPointerMove={(e) => {
          if (mode !== "libre") return;
          if (e.buttons !== 1 && e.pointerType === "mouse") return;
          const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
          const idx = el?.dataset.i;
          if (idx !== undefined) eclate(Number(idx));
        }}
      >
        {bulles.map((b, i) => {
          const col = COULEURS.find((c) => c.id === b.couleur)!;
          const c1 = mode === "couleurs" ? col.c1 : "#bfe3da";
          const c2 = mode === "couleurs" ? col.c2 : "#2f7a6a";
          return (
            <button
              key={i}
              data-i={i}
              aria-label={b.eclatee ? "Bulle éclatée" : mode === "couleurs" ? `Bulle ${col.nom}` : "Bulle"}
              onPointerDown={() => eclate(i)}
              style={{
                aspectRatio: "1", borderRadius: "50%", border: "none", padding: 0, cursor: "pointer",
                transition: "transform 0.12s ease, background 0.2s, opacity 0.2s",
                transform: b.eclatee ? "scale(0.8)" : "scale(1)",
                animation: secoue === i ? "secoue 0.3s ease" : undefined,
                background: b.eclatee
                  ? "var(--border)"
                  : `radial-gradient(circle at 32% 30%, #ffffffcc 0 14%, ${c1} 32%, ${c2} 100%)`,
                boxShadow: b.eclatee ? "inset 0 2px 4px rgba(0,0,0,0.15)" : `0 2px 6px ${c2}55`,
                opacity: b.eclatee ? 0.5 : 1,
                color: "#ffffff99", fontSize: "0.7rem",
              }}
            >
              {!b.eclatee && mode === "couleurs" ? col.sym : ""}
            </button>
          );
        })}
      </div>
      {fini && (
        <Celebration
          titre="Bravo, feuille terminée !"
          message={mode === "couleurs" ? `${manches} couleur${manches > 1 ? "s" : ""} terminée${manches > 1 ? "s" : ""}. Prends une grande inspiration… et relâche.` : "Prends une grande inspiration… et relâche."}
          action="Une autre feuille 🫧"
          onAction={nouvelle}
        />
      )}
      </div>

      <div className="header-row">
        <span className="muted small">
          {restantes(bulles).length} bulle{restantes(bulles).length > 1 ? "s" : ""} restante{restantes(bulles).length > 1 ? "s" : ""}
          {mode === "couleurs" && manches > 0 && ` · ${manches} couleur${manches > 1 ? "s" : ""} terminée${manches > 1 ? "s" : ""}`}
          {feuilles > 0 && ` · ${feuilles} feuille${feuilles > 1 ? "s" : ""}`}
        </span>
        <button className="btn secondary small" onClick={nouvelle}>Nouvelle feuille</button>
      </div>


      <style>{`@keyframes secoue { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-4px) } 75% { transform: translateX(4px) } }`}</style>
    </div>
  );
}
