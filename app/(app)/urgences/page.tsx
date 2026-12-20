import Link from "next/link";
import { CLINIQUES, HOPITAUX, NUMEROS_NATIONAUX, PHARMACIES, VERIFIE_LE, telHref, type Lieu } from "@/lib/urgences";

export const metadata = { title: "Urgences 24h/24 — Dalal" };

function Carte({ l }: { l: Lieu }) {
  return (
    <div className="card" style={{ padding: "0.9rem 1rem" }}>
      <div className="header-row" style={{ alignItems: "flex-start" }}>
        <div style={{ minWidth: 0 }}>
          <strong>{l.nom}</strong>
          <div className="muted small">{l.info}</div>
          {l.adresse && <div className="muted small">📍 {l.adresse}</div>}
        </div>
      </div>
      <div className="chips" style={{ marginTop: "0.6rem" }}>
        {l.tel.map((t) => (
          <a key={t} className="chip on" href={telHref(t)}>
            📞 {t}
          </a>
        ))}
        <a
          className="chip"
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.nom + " " + (l.adresse ?? "") + " Dakar")}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          🗺️ Itinéraire
        </a>
      </div>
    </div>
  );
}

export default function UrgencesPage() {
  return (
    <div className="stack">
      <div>
        <h1>Urgences 24h/24</h1>
        <p className="muted small" style={{ margin: 0 }}>
          Hôpitaux, cliniques et pharmacies de la région de Dakar ouverts jour et nuit. Touche un numéro pour appeler directement.
        </p>
      </div>

      <div className="card" style={{ background: "var(--accent-soft)", borderColor: "transparent" }}>
        <strong>🆘 Danger immédiat ? Appelle d'abord :</strong>
        <div className="chips" style={{ marginTop: "0.6rem" }}>
          {NUMEROS_NATIONAUX.map((n) => (
            <a key={n.tel} className={`chip ${n.tel === "1515" ? "on" : ""}`} href={telHref(n.tel)}>
              {n.nom} · {n.tel}
            </a>
          ))}
        </div>
        <p className="muted small" style={{ margin: "0.6rem 0 0" }}>
          Le SAMU (1515) est gratuit et peut envoyer une ambulance.
        </p>
      </div>

      <h2 style={{ marginTop: "0.5rem" }}>Hôpitaux publics</h2>
      {HOPITAUX.map((l) => (
        <Carte key={l.nom} l={l} />
      ))}

      <h2 style={{ marginTop: "0.5rem" }}>Cliniques et services privés</h2>
      {CLINIQUES.map((l) => (
        <Carte key={l.nom} l={l} />
      ))}

      <h2 style={{ marginTop: "0.5rem" }}>💊 Pharmacies ouvertes 24h/24</h2>
      <p className="muted small" style={{ margin: "-0.6rem 0 0" }}>
        Ouvertes jour et nuit, 7j/7. Appelle avant de te déplacer pour vérifier qu'elles ont ton médicament.
      </p>
      {PHARMACIES.map((l) => (
        <Carte key={l.nom} l={l} />
      ))}
      <div className="card small stack" style={{ gap: "0.4rem" }}>
        <strong>🌙 Pharmacies de garde de la semaine</strong>
        <span className="muted">
          En plus de celles-ci, d'autres pharmacies assurent la garde à tour de rôle chaque semaine (la nuit, le dimanche et
          les jours fériés). La liste est affichée sur la porte de toute pharmacie fermée.
        </span>
        <a className="chip" style={{ alignSelf: "flex-start" }} href="https://senego.com/services/pharmacie-de-garde" target="_blank" rel="noopener noreferrer">
          🔎 Voir les gardes de la semaine
        </a>
      </div>

      <p className="muted small">
        Numéros vérifiés le {VERIFIE_LE}. Ils peuvent changer : si un numéro ne répond pas, appelle le 1515.
        Un numéro erroné ? <a href="mailto:devassist@gmail.com?subject=Dalal%20-%20num%C3%A9ro%20d'urgence">Signale-le-nous</a>.
      </p>
      <Link href="/" className="btn secondary block">← Accueil</Link>
    </div>
  );
}
