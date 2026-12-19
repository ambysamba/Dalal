import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CrisisCard from "@/components/CrisisCard";

function salutation() {
  const h = Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", timeZone: "Africa/Dakar" }).format(new Date()));
  if (h < 12) return "Bonjour";
  if (h < 18) return "Bon après-midi";
  return "Bonsoir";
}

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profil } = await supabase.from("profiles").select("prenom").eq("id", user!.id).maybeSingle();
  const prenom = profil?.prenom || "";

  return (
    <div className="stack">
      <div className="header-row">
        <div>
          <h1>
            {salutation()}
            {prenom ? `, ${prenom}` : ""} 🌿
          </h1>
          <p className="muted">Comment te sens-tu aujourd'hui ?</p>
        </div>
        <Link href="/profil" className="btn ghost small" aria-label="Mon profil">👤</Link>
      </div>

      <div className="grid2">
        <Link href="/chat" className="tile">
          <span className="emoji">💬</span>
          <strong>Parler</strong>
          <span className="muted small">Un espace d'écoute, sans jugement</span>
        </Link>
        <Link href="/quiz" className="tile">
          <span className="emoji">🧩</span>
          <strong>Quiz</strong>
          <span className="muted small">Faire le point sur ton état</span>
        </Link>
        <Link href="/sons" className="tile">
          <span className="emoji">🌊</span>
          <strong>Sons de nature</strong>
          <span className="muted small">Pluie, mer, oiseaux…</span>
        </Link>
        <Link href="/suivi" className="tile">
          <span className="emoji">📈</span>
          <strong>Suivi santé</strong>
          <span className="muted small">Tension, poids, sommeil, eau</span>
        </Link>
      </div>

      <div className="card">
        <h2>Respiration 4-7-8</h2>
        <p className="muted small" style={{ marginBottom: 0 }}>
          Inspire par le nez pendant 4 secondes, retiens ton souffle 7 secondes, puis expire lentement par la bouche
          pendant 8 secondes. Répète 4 fois.
        </p>
      </div>

      <CrisisCard />

      <p className="muted small" style={{ textAlign: "center" }}>
        <Link href="/confidentialite">Politique de confidentialité</Link>
      </p>
    </div>
  );
}
