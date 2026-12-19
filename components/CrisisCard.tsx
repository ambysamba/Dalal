export default function CrisisCard({ compact = false }: { compact?: boolean }) {
  return (
    <div className="card" style={{ background: "var(--accent-soft)", borderColor: "transparent" }}>
      <strong>{compact ? "Besoin d'aide tout de suite ?" : "🆘 Si tu es en danger ou en détresse"}</strong>
      <p className="small" style={{ margin: "0.4rem 0 0.6rem" }}>
        Dalal ne remplace pas un professionnel. Si tu penses à te faire du mal ou si tu es en danger, appelle
        maintenant :
      </p>
      <div className="chips">
        <a className="chip on" href="tel:1515">SAMU · 1515</a>
        <a className="chip" href="tel:18">Pompiers · 18</a>
        <a className="chip" href="tel:17">Police · 17</a>
      </div>
      <p className="small" style={{ margin: "0.6rem 0 0" }}>
        <a href="/urgences">🏥 Voir les hôpitaux et cliniques ouverts 24h/24 →</a>
      </p>
      {!compact && (
        <p className="muted small" style={{ margin: "0.4rem 0 0" }}>
          Tu peux aussi en parler à une personne de confiance.
        </p>
      )}
    </div>
  );
}
