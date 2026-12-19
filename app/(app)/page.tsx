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
  const { data: profil } = await supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle();
  let photo: string | null = null;
  if (profil?.avatar_path) {
    const { data } = await supabase.storage.from("avatars").createSignedUrl(profil.avatar_path, 60 * 60);
    photo = data?.signedUrl ?? null;
  }
  const prenom = profil?.prenom || "";

  return (
    <div className="stack">
      <div className="hero">
        <div className="header-row" style={{ alignItems: "flex-start" }}>
          <div>
            <p className="muted small" style={{ margin: 0, fontWeight: 600 }}>{salutation()} 🌿</p>
            <h1 style={{ margin: "0.2rem 0 0.4rem", fontSize: "2rem" }}>{prenom || "Bienvenue"}</h1>
          </div>
          <Link href="/profil" aria-label="Mon profil" style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(255,255,255,0.25)", border: "1px solid rgba(255,255,255,0.4)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, overflow: "hidden", flexShrink: 0 }}>
            {photo ? <img src={photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : (prenom[0] || "🙂").toUpperCase()}
          </Link>
        </div>
        <p style={{ margin: 0, fontSize: "1.05rem" }}>Comment te sens-tu aujourd'hui ?</p>
        <Link href="/chat" className="btn" style={{ marginTop: "1rem", background: "rgba(255,255,255,0.95)", color: "var(--primary)", boxShadow: "0 6px 18px rgba(0,0,0,0.12)" }}>
          💬 En parler avec Dalal
        </Link>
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
