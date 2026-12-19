"use client";
import { useMemo } from "react";

/* Fin de partie : carte centrée par-dessus le jeu + feu d'artifice de pétales (CSS pur, sans bibliothèque).
   Le parent doit être en position: relative. */

const COULEURS = ["#4fb39b", "#e9a06f", "#b9b3f0", "#f6c39b", "#8fd6c1", "#f4a6b7", "#ffd66b"];

type P = { dx: number; dy: number; rot: number; delai: number; duree: number; taille: number; couleur: string; forme: "petale" | "rond" | "etincelle"; ox: number; oy: number };

function genere(): P[] {
  const out: P[] = [];
  // 3 bouquets qui éclatent à des endroits et moments différents
  const centres = [
    { ox: 50, oy: 42, delai: 0 },
    { ox: 25, oy: 30, delai: 0.35 },
    { ox: 75, oy: 30, delai: 0.6 },
  ];
  centres.forEach((c, k) => {
    const n = k === 0 ? 34 : 22;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      const dist = 70 + Math.random() * 90;
      out.push({
        ox: c.ox,
        oy: c.oy,
        dx: Math.cos(ang) * dist,
        dy: Math.sin(ang) * dist,
        rot: Math.random() * 540 - 270,
        delai: c.delai + Math.random() * 0.12,
        duree: 1.6 + Math.random() * 0.9,
        taille: 7 + Math.random() * 8,
        couleur: COULEURS[Math.floor(Math.random() * COULEURS.length)],
        forme: Math.random() < 0.55 ? "petale" : Math.random() < 0.6 ? "rond" : "etincelle",
      });
    }
  });
  return out;
}

export default function Celebration({
  titre,
  message,
  action,
  onAction,
}: {
  titre: string;
  message: string;
  action: string;
  onAction: () => void;
}) {
  const particules = useMemo(genere, []);

  return (
    <div className="celebration" role="dialog" aria-live="polite" aria-label={titre}>
      <div className="celebration-fond" />
      <div className="celebration-feux" aria-hidden="true">
        {particules.map((p, i) => (
          <span
            key={i}
            className={`particule ${p.forme}`}
            style={
              {
                left: `${p.ox}%`,
                top: `${p.oy}%`,
                width: p.forme === "etincelle" ? 3 : p.taille,
                height: p.forme === "etincelle" ? p.taille * 1.6 : p.forme === "petale" ? p.taille * 1.4 : p.taille,
                background: p.couleur,
                boxShadow: p.forme === "etincelle" ? `0 0 8px ${p.couleur}` : undefined,
                "--dx": `${p.dx}px`,
                "--dy": `${p.dy}px`,
                "--rot": `${p.rot}deg`,
                animationDelay: `${p.delai}s`,
                animationDuration: `${p.duree}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="celebration-carte">
        <div style={{ fontSize: "2.6rem", lineHeight: 1 }}>🌸</div>
        <h2 style={{ margin: "0.6rem 0 0.3rem" }}>{titre}</h2>
        <p className="muted" style={{ margin: "0 0 1rem" }}>{message}</p>
        <button className="btn block" onClick={onAction}>{action}</button>
      </div>

      <style>{`
        .celebration { position: absolute; inset: 0; z-index: 10; display: flex; align-items: center; justify-content: center; border-radius: var(--radius); overflow: hidden; }
        .celebration-fond { position: absolute; inset: 0; background: rgba(0,0,0,0.12); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); animation: apparait 0.3s ease both; }
        .celebration-carte {
          position: relative; z-index: 2; width: min(86%, 320px); text-align: center; padding: 1.4rem 1.2rem;
          border-radius: 26px; background: var(--surface-strong); border: 1px solid var(--glass-border);
          -webkit-backdrop-filter: var(--blur); backdrop-filter: var(--blur); box-shadow: var(--shadow), var(--glow);
          animation: pop-in 0.5s cubic-bezier(.2,1.4,.4,1) 0.15s both;
        }
        .celebration-feux { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
        .particule { position: absolute; opacity: 0; transform: translate(-50%, -50%); animation-name: eclat; animation-timing-function: cubic-bezier(.15,.7,.3,1); animation-fill-mode: forwards; }
        .particule.petale { border-radius: 80% 0 80% 0; }
        .particule.rond { border-radius: 50%; }
        .particule.etincelle { border-radius: 2px; }
        @keyframes eclat {
          0% { opacity: 0; transform: translate(-50%, -50%) scale(0.2) rotate(0); }
          12% { opacity: 1; }
          60% { opacity: 1; transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1) rotate(calc(var(--rot) * 0.6)); }
          100% { opacity: 0; transform: translate(calc(-50% + var(--dx) * 1.1), calc(-50% + var(--dy) + 90px)) scale(0.9) rotate(var(--rot)); }
        }
        @keyframes pop-in { from { opacity: 0; transform: scale(0.7); } to { opacity: 1; transform: scale(1); } }
        @media (prefers-reduced-motion: reduce) { .particule { display: none; } .celebration-carte { animation: none; } }
      `}</style>
    </div>
  );
}
