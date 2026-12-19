"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import PasswordInput from "@/components/PasswordInput";

function traduireErreur(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email ou mot de passe incorrect.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Un compte existe déjà avec cet email. Connecte-toi, ou utilise « Mot de passe oublié ? ».";
  if (m.includes("email not confirmed")) return "Confirme d'abord ton email (regarde ta boîte de réception et les spams).";
  if (m.includes("rate limit") || m.includes("too many")) return "Trop de tentatives en peu de temps. Attends quelques minutes puis réessaie.";
  if (m.includes("database error")) return "Erreur de base de données à l'inscription (configuration Supabase à vérifier).";
  if (m.includes("password") && (m.includes("least") || m.includes("weak") || m.includes("characters"))) return "Mot de passe trop faible : utilise au moins 8 caractères, avec des lettres et des chiffres.";
  if (m.includes("invalid") && m.includes("email")) return "Adresse email invalide.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled")) return "Les inscriptions sont désactivées dans Supabase.";
  if (m.includes("fetch") || m.includes("network")) return "Problème de connexion internet. Réessaie.";
  return "Erreur : " + msg;
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accept, setAccept] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("erreur") === "lien") {
      setError("Ce lien a expiré ou a déjà été utilisé. Redemande-en un nouveau avec « Mot de passe oublié ? ».");
    }
    if (q.get("info") === "supprime") {
      setInfo("Ton compte et tes données ont été supprimés. Prends soin de toi 🌿");
    }
    if (q.get("info") === "mdp") {
      setInfo("Mot de passe modifié ✅ Connecte-toi avec ton nouveau mot de passe.");
    }
  }, []);

  async function motDePasseOublie() {
    setError(null);
    setInfo(null);
    if (!email) {
      setError("Écris d'abord ton email dans le champ ci-dessus.");
      return;
    }
    setLoading(true);
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    if (error) setError("Envoi impossible pour le moment. Réessaie dans une minute.");
    else setInfo("Si un compte existe avec cet email, tu vas recevoir un lien pour choisir un nouveau mot de passe.");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (mode === "signup" && password.length < 8) {
      setError("Le mot de passe doit faire au moins 8 caractères.");
      return;
    }
    if (mode === "signup" && !accept) {
      setError("Merci d'accepter les conditions pour créer ton compte.");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (error) throw error;
        router.replace("/");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: { prenom: prenom.trim(), nom: nom.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;
        if (data.session) {
          router.replace("/");
          router.refresh();
        } else {
          setInfo("Compte créé ! Clique sur le lien reçu par email pour l'activer, puis connecte-toi.");
          setMode("login");
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(traduireErreur(msg));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container" style={{ paddingBottom: "2rem", minHeight: "100dvh", display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
        <img src="/icons/icon-192.png" alt="" width={80} height={80} style={{ borderRadius: 24, boxShadow: "var(--glow)" }} />
        <h1 style={{ marginTop: "0.9rem", fontSize: "2.3rem" }}>Dalal</h1>
        <p className="muted">Un espace calme pour prendre soin de toi.</p>
      </div>

      <form onSubmit={onSubmit} className="card stack" style={{ maxWidth: 420, width: "100%", margin: "0 auto" }}>
        <h2>{mode === "login" ? "Connexion" : "Créer un compte"}</h2>

        {mode === "signup" && (
          <div className="grid2">
            <div>
              <label htmlFor="prenom">Prénom</label>
              <input id="prenom" value={prenom} onChange={(e) => setPrenom(e.target.value)} autoComplete="given-name" required />
            </div>
            <div>
              <label htmlFor="nom">Nom</label>
              <input id="nom" value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="family-name" required />
            </div>
          </div>
        )}
        <div>
          <label htmlFor="email">Email</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </div>
        <div>
          <label htmlFor="password">Mot de passe</label>
          <PasswordInput
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
          />
        </div>

        {mode === "signup" && (
          <label style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start", fontWeight: 400 }}>
            <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} style={{ width: "auto", marginTop: 4 }} />
            <span className="small">
              Je comprends que Dalal est un outil de bien-être et ne remplace pas un médecin ou un psychologue,
              et j'accepte que mes données de suivi soient enregistrées de façon privée sur mon compte, selon la{" "}
              <a href="/confidentialite" target="_blank">politique de confidentialité</a>.
            </span>
          </label>
        )}

        {mode === "login" && (
          <button type="button" className="btn ghost small" style={{ alignSelf: "flex-end", padding: 0 }} onClick={motDePasseOublie}>
            Mot de passe oublié ?
          </button>
        )}

        {error && <div className="alert error">{error}</div>}
        {info && <div className="alert info">{info}</div>}

        <button className="btn block" disabled={loading}>
          {loading ? "Patiente…" : mode === "login" ? "Se connecter" : "Créer mon compte"}
        </button>

        <button
          type="button"
          className="btn ghost block"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError(null);
          }}
        >
          {mode === "login" ? "Pas encore de compte ? S'inscrire" : "Déjà un compte ? Se connecter"}
        </button>
      </form>
      <p className="muted small" style={{ textAlign: "center", marginTop: "1rem" }}>
        <a href="/confidentialite">Politique de confidentialité</a>
      </p>
    </main>
  );
}
