"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CONSEILS } from "@/lib/prevention";

export default function ConseilsSante() {
  const [i, setI] = useState(0);
  const [pause, setPause] = useState(false);

  // Commence sur un conseil au hasard, puis défile toutes les 9 secondes
  useEffect(() => {
    setI(Math.floor(Math.random() * CONSEILS.length));
  }, []);
  useEffect(() => {
    if (pause) return;
    const t = setInterval(() => setI((x) => (x + 1) % CONSEILS.length), 9000);
    return () => clearInterval(t);
  }, [pause]);

  const c = CONSEILS[i];
  const aller = (d: number) => {
    setPause(true);
    setI((x) => (x + d + CONSEILS.length) % CONSEILS.length);
  };

  return (
    <div
      className="card stack"
      style={{ gap: "0.7rem", background: "linear-gradient(135deg, var(--accent-soft), var(--primary-soft))" }}
      aria-roledescription="carrousel"
      aria-label="Conseils de dépistage"
    >
      <div className="header-row">
        <strong>🩺 Prends soin de ta santé</strong>
        <span className="muted small">{i + 1} / {CONSEILS.length}</span>
      </div>

      <div key={i} style={{ display: "flex", gap: "0.8rem", alignItems: "flex-start", animation: "apparait 0.4s ease both", minHeight: 96 }} aria-live="polite">
        <span
          aria-hidden
          style={{
            fontSize: "1.6rem", width: 48, height: 48, borderRadius: 16, flexShrink: 0, display: "flex",
            alignItems: "center", justifyContent: "center", background: "var(--surface-strong)", border: "1px solid var(--glass-border)",
          }}
        >
          {c.emoji}
        </span>
        <div>
          <div style={{ fontWeight: 800, marginBottom: 2 }}>Dépistage · {c.titre}</div>
          <div className="small">{c.texte}</div>
        </div>
      </div>

      <div className="header-row">
        <div style={{ display: "flex", gap: 6 }} role="tablist">
          {CONSEILS.map((_, k) => (
            <button
              key={k}
              onClick={() => { setPause(true); setI(k); }}
              aria-label={`Conseil ${k + 1}`}
              aria-selected={k === i}
              role="tab"
              style={{
                width: k === i ? 18 : 7, height: 7, borderRadius: 99, border: "none", padding: 0, cursor: "pointer",
                background: k === i ? "var(--primary)" : "var(--border)", transition: "width 0.3s",
              }}
            />
          ))}
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          <button className="btn ghost small" style={{ padding: "0.2rem 0.6rem" }} onClick={() => aller(-1)} aria-label="Conseil précédent">‹</button>
          <button className="btn ghost small" style={{ padding: "0.2rem 0.6rem" }} onClick={() => aller(1)} aria-label="Conseil suivant">›</button>
        </div>
      </div>

      <Link href="/urgences" className="btn secondary block small">🏥 Trouver un centre de santé</Link>
    </div>
  );
}
