"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Celebration from "@/components/Celebration";

const SYMBOLES = ["🌊", "🌿", "🌙", "🌸", "🐦", "☀️", "🦋", "🌧️", "🐢", "🌻"];
const NIVEAUX = [
  { label: "Doux", paires: 6, cols: 3 },
  { label: "Moyen", paires: 8, cols: 4 },
  { label: "Calme profond", paires: 10, cols: 4 },
];

type Carte = { id: number; s: string; trouvee: boolean };

function melanger(paires: number): Carte[] {
  const choix = [...SYMBOLES].sort(() => Math.random() - 0.5).slice(0, paires);
  const cartes = [...choix, ...choix].map((s, id) => ({ id, s, trouvee: false }));
  for (let i = cartes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cartes[i], cartes[j]] = [cartes[j], cartes[i]];
  }
  return cartes;
}

export default function MemoryPage() {
  const [niveau, setNiveau] = useState(0);
  const [cartes, setCartes] = useState<Carte[]>([]);
  const [ouvertes, setOuvertes] = useState<number[]>([]);
  const [coups, setCoups] = useState(0);
  const [bloque, setBloque] = useState(false);

  const N = NIVEAUX[niveau];
  useEffect(() => {
    setCartes(melanger(N.paires));
    setOuvertes([]);
    setCoups(0);
  }, [N.paires]);

  const fini = cartes.length > 0 && cartes.every((c) => c.trouvee);

  function retourner(idx: number) {
    if (bloque || ouvertes.includes(idx) || cartes[idx].trouvee) return;
    const o = [...ouvertes, idx];
    setOuvertes(o);
    if (o.length < 2) return;
    setCoups((c) => c + 1);
    const [a, b] = o;
    if (cartes[a].s === cartes[b].s) {
      setTimeout(() => {
        setCartes((cs) => cs.map((c, i) => (i === a || i === b ? { ...c, trouvee: true } : c)));
        setOuvertes([]);
      }, 350);
    } else {
      setBloque(true);
      setTimeout(() => {
        setOuvertes([]);
        setBloque(false);
      }, 900);
    }
  }

  function rejouer() {
    setCartes(melanger(N.paires));
    setOuvertes([]);
    setCoups(0);
  }

  return (
    <div className="stack">
      <div className="header-row">
        <Link href="/quiz" className="btn ghost small">← Retour</Link>
        <span className="muted small">{coups} coup{coups > 1 ? "s" : ""}</span>
      </div>
      <div>
        <h1>Memory zen</h1>
        <p className="muted small" style={{ margin: 0 }}>
          Retrouve les paires, sans te presser. Il n'y a pas de chrono : prends ton temps.
        </p>
      </div>

      <div className="chips">
        {NIVEAUX.map((n, i) => (
          <button key={n.label} className={`chip ${niveau === i ? "on" : ""}`} onClick={() => setNiveau(i)}>
            {n.label}
          </button>
        ))}
      </div>

      <div style={{ position: "relative" }}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${N.cols}, 1fr)`, gap: 10 }}>
        {cartes.map((c, i) => {
          const visible = c.trouvee || ouvertes.includes(i);
          return (
            <button
              key={c.id}
              onClick={() => retourner(i)}
              aria-label={visible ? c.s : "Carte cachée"}
              style={{
                aspectRatio: "1", borderRadius: 16, cursor: "pointer", font: "inherit",
                fontSize: "2rem", display: "flex", alignItems: "center", justifyContent: "center",
                border: `1.5px solid ${c.trouvee ? "var(--primary)" : "var(--border)"}`,
                background: visible ? (c.trouvee ? "var(--primary-soft)" : "var(--surface)") : "var(--primary)",
                color: "#fff",
                transition: "transform 0.25s ease, background 0.25s",
                transform: visible ? "scale(1)" : "scale(0.97)",
                opacity: c.trouvee ? 0.75 : 1,
              }}
            >
              {visible ? c.s : <span style={{ opacity: 0.45, fontSize: "1.3rem" }}>✦</span>}
            </button>
          );
        })}
      </div>

      {fini && (
        <Celebration
          titre="Toutes les paires trouvées !"
          message={`En ${coups} coups 🌸 Ton esprit s'est posé quelques minutes, c'est déjà beaucoup.`}
          action="Rejouer 🃏"
          onAction={rejouer}
        />
      )}
      </div>
    </div>
  );
}
