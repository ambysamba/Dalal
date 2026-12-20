"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import PasswordInput from "@/components/PasswordInput";
import { envoyerAvatar, retirerAvatar, urlAvatar } from "@/lib/avatar";

type Msg = { type: "error" | "info"; text: string } | null;

export default function ProfilPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [depuis, setDepuis] = useState("");
  const [prenom, setPrenom] = useState("");
  const [nom, setNom] = useState("");
  const [msgProfil, setMsgProfil] = useState<Msg>(null);
  const [ouvrirInfos, setOuvrirInfos] = useState(false);
  const [sauve, setSauve] = useState({ prenom: "", nom: "" });
  const [mdp, setMdp] = useState("");
  const [mdp2, setMdp2] = useState("");
  const [msgMdp, setMsgMdp] = useState<Msg>(null);
  const [ouvrirMdp, setOuvrirMdp] = useState(false);
  const [ouvrirSuppr, setOuvrirSuppr] = useState(false);
  const [confirmSuppr, setConfirmSuppr] = useState("");
  const [msgSuppr, setMsgSuppr] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [userId, setUserId] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [msgPhoto, setMsgPhoto] = useState<Msg>(null);
  const [menuPhoto, setMenuPhoto] = useState(false);
  const fichierRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setEmail(user.email ?? "");
      setUserId(user.id);
      if (user.created_at) setDepuis(new Date(user.created_at).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      const p = data?.prenom ?? (user.user_metadata?.prenom as string) ?? "";
      const n = data?.nom ?? (user.user_metadata?.nom as string) ?? "";
      setPrenom(p);
      setNom(n);
      setSauve({ prenom: p, nom: n });
      setPhoto(await urlAvatar(data?.avatar_path));
    })();
  }, []);

  const modifie = prenom.trim() !== sauve.prenom.trim() || nom.trim() !== sauve.nom.trim();
  const initiales = ((prenom[0] ?? "") + (nom[0] ?? "")).toUpperCase() || "🙂";

  async function enregistrerProfil(e: React.FormEvent) {
    e.preventDefault();
    setMsgProfil(null);
    setBusy(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("profiles").update({ prenom: prenom.trim(), nom: nom.trim() }).eq("id", user!.id);
    setBusy(false);
    if (error) {
      setMsgProfil({ type: "error", text: "Enregistrement impossible. Réessaie." });
      return;
    }
    setSauve({ prenom: prenom.trim(), nom: nom.trim() });
    setOuvrirInfos(false);
    setMsgProfil({ type: "info", text: "Profil mis à jour ✅" });
    setTimeout(() => setMsgProfil(null), 3000);
    router.refresh();
  }

  async function choisirPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    setMenuPhoto(false);
    if (!f || !userId) return;
    if (!f.type.startsWith("image/")) return setMsgPhoto({ type: "error", text: "Choisis une image." });
    if (f.size > 15 * 1024 * 1024) return setMsgPhoto({ type: "error", text: "Image trop lourde (15 Mo max)." });
    setMsgPhoto(null);
    setPhotoBusy(true);
    try {
      const path = await envoyerAvatar(userId, f);
      setPhoto(await urlAvatar(path));
      router.refresh();
    } catch {
      setMsgPhoto({ type: "error", text: "Envoi impossible. Vérifie ta connexion et réessaie." });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function supprimerPhoto() {
    setMenuPhoto(false);
    setPhotoBusy(true);
    try {
      await retirerAvatar(userId);
      setPhoto(null);
      router.refresh();
    } finally {
      setPhotoBusy(false);
    }
  }

  async function changerMdp(e: React.FormEvent) {
    e.preventDefault();
    setMsgMdp(null);
    if (mdp.length < 8) return setMsgMdp({ type: "error", text: "8 caractères minimum." });
    if (mdp !== mdp2) return setMsgMdp({ type: "error", text: "Les deux mots de passe ne correspondent pas." });
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password: mdp });
    setBusy(false);
    if (error) {
      setMsgMdp({ type: "error", text: /same|different/i.test(error.message) ? "Choisis un mot de passe différent de l'actuel." : "Modification impossible. Déconnecte-toi puis utilise « Mot de passe oublié ? »." });
      return;
    }
    setMdp("");
    setMdp2("");
    setMsgMdp({ type: "info", text: "Mot de passe modifié ✅" });
  }

  async function deconnexion() {
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  async function supprimerCompte() {
    setMsgSuppr(null);
    setBusy(true);
    const supabase = createClient();
    try { if (userId) await retirerAvatar(userId); } catch {}
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      setBusy(false);
      setMsgSuppr({ type: "error", text: "Suppression impossible pour le moment. Écris-nous à devassist@gmail.com." });
      return;
    }
    await supabase.auth.signOut();
    router.replace("/login?info=supprime");
    router.refresh();
  }

  return (
    <div className="stack">
      <div className="header-row">
        <Link href="/" className="btn ghost small">← Accueil</Link>
      </div>
      <h1 style={{ marginTop: "-0.5rem" }}>Mon profil</h1>

      <div className="card stack" style={{ gap: ouvrirInfos ? "1rem" : 0 }}>
        <button
          type="button"
          onClick={() => setOuvrirInfos(!ouvrirInfos)}
          aria-expanded={ouvrirInfos}
          style={{ all: "unset", cursor: "pointer", display: "flex", alignItems: "center", gap: "1rem" }}
        >
          <span
            role="button"
            tabIndex={0}
            aria-label={photo ? "Changer ma photo" : "Ajouter une photo"}
            onClick={(e) => { e.stopPropagation(); if (photo) setMenuPhoto(!menuPhoto); else fichierRef.current?.click(); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); fichierRef.current?.click(); } }}
            style={{ position: "relative", flexShrink: 0, cursor: "pointer" }}
          >
            <span
              style={{
                width: 68, height: 68, borderRadius: "50%", overflow: "hidden",
                background: "linear-gradient(135deg, var(--primary), var(--primary-2))", color: "#fff", display: "flex",
                alignItems: "center", justifyContent: "center", fontSize: "1.5rem", fontWeight: 700, boxShadow: "var(--glow)",
                border: "2px solid var(--glass-border)", opacity: photoBusy ? 0.5 : 1,
              }}
            >
              {photo ? <img src={photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initiales}
            </span>
            <span
              aria-hidden
              style={{
                position: "absolute", right: -2, bottom: -2, width: 26, height: 26, borderRadius: "50%",
                background: "var(--surface-strong)", border: "1px solid var(--glass-border)", display: "flex",
                alignItems: "center", justifyContent: "center", fontSize: "0.8rem", boxShadow: "var(--shadow-sm)",
              }}
            >
              {photoBusy ? "⏳" : "📷"}
            </span>
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <strong style={{ fontSize: "1.1rem" }}>{[sauve.prenom, sauve.nom].filter(Boolean).join(" ") || "—"}</strong>
            <div className="muted small" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{email}</div>
            {depuis && <div className="muted small">Membre depuis {depuis}</div>}
          </div>
          <span className="muted small" style={{ flexShrink: 0 }}>{ouvrirInfos ? "▲" : "Modifier ▼"}</span>
        </button>

        <input ref={fichierRef} type="file" accept="image/*" onChange={choisirPhoto} style={{ display: "none" }} />
        {menuPhoto && (
          <div className="chips" style={{ marginTop: "0.8rem" }}>
            <button type="button" className="chip on" onClick={() => fichierRef.current?.click()}>📷 Changer la photo</button>
            <button type="button" className="chip" onClick={supprimerPhoto}>🗑 Retirer</button>
            <button type="button" className="chip" onClick={() => setMenuPhoto(false)}>Annuler</button>
          </div>
        )}
        {msgPhoto && <div className={`alert ${msgPhoto.type}`} style={{ marginTop: "0.8rem" }}>{msgPhoto.text}</div>}

        {ouvrirInfos && (
          <form className="stack" onSubmit={enregistrerProfil} style={{ gap: "0.8rem", borderTop: "1px solid var(--border)", paddingTop: "1rem" }}>
            <div className="grid2">
              <div>
                <label htmlFor="prenom">Prénom</label>
                <input id="prenom" value={prenom} onChange={(e) => setPrenom(e.target.value)} autoComplete="given-name" />
              </div>
              <div>
                <label htmlFor="nom">Nom</label>
                <input id="nom" value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="family-name" />
              </div>
            </div>
            <div>
              <label htmlFor="email">Email</label>
              <input id="email" value={email} disabled />
            </div>
            {modifie && (
              <div className="grid2">
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => { setPrenom(sauve.prenom); setNom(sauve.nom); setOuvrirInfos(false); }}
                >
                  Annuler
                </button>
                <button className="btn" disabled={busy || !prenom.trim()}>{busy ? "…" : "Enregistrer"}</button>
              </div>
            )}
            {msgProfil?.type === "error" && <div className="alert error">{msgProfil.text}</div>}
          </form>
        )}
      </div>

      {msgProfil?.type === "info" && <div className="alert info">{msgProfil.text}</div>}

      <div className="card stack" style={{ gap: "0.8rem" }}>
        <button type="button" onClick={() => setOuvrirMdp(!ouvrirMdp)} style={{ all: "unset", cursor: "pointer", display: "flex", justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>🔒 Changer de mot de passe</h2>
          <span className="muted">{ouvrirMdp ? "▲" : "▼"}</span>
        </button>
        {ouvrirMdp && (
          <form className="stack" onSubmit={changerMdp} style={{ gap: "0.8rem" }}>
            <div>
              <label htmlFor="mdp">Nouveau mot de passe</label>
              <PasswordInput id="mdp" value={mdp} onChange={(e) => setMdp(e.target.value)} autoComplete="new-password" />
            </div>
            <div>
              <label htmlFor="mdp2">Confirme le mot de passe</label>
              <PasswordInput id="mdp2" value={mdp2} onChange={(e) => setMdp2(e.target.value)} autoComplete="new-password" />
            </div>
            {msgMdp && <div className={`alert ${msgMdp.type}`}>{msgMdp.text}</div>}
            <button className="btn block" disabled={busy}>Modifier le mot de passe</button>
          </form>
        )}
      </div>

      <div className="card stack" style={{ gap: 0, padding: 0, overflow: "hidden" }}>
        {[
          { href: "/urgences", label: "🏥 Urgences et hôpitaux 24h/24" },
          { href: "/suivi", label: "📈 Mon suivi santé" },
          { href: "/suivi?onglet=medicaments", label: "💊 Mes médicaments" },
          { href: "/confidentialite", label: "🔐 Politique de confidentialité" },
        ].map((l, i) => (
          <Link key={l.href} href={l.href} style={{ padding: "0.95rem 1.1rem", color: "var(--text)", borderTop: i ? "1px solid var(--border)" : "none", display: "flex", justifyContent: "space-between" }}>
            <span>{l.label}</span>
            <span className="muted">›</span>
          </Link>
        ))}
      </div>

      <button className="btn secondary block" onClick={deconnexion}>Se déconnecter</button>

      <div className="card stack" style={{ gap: "0.8rem", borderColor: "var(--danger)" }}>
        <button type="button" onClick={() => setOuvrirSuppr(!ouvrirSuppr)} style={{ all: "unset", cursor: "pointer", display: "flex", justifyContent: "space-between" }}>
          <h2 style={{ margin: 0, color: "var(--danger)" }}>Supprimer mon compte</h2>
          <span className="muted">{ouvrirSuppr ? "▲" : "▼"}</span>
        </button>
        {ouvrirSuppr && (
          <>
            <p className="small" style={{ margin: 0 }}>
              Ton compte et <b>toutes tes données</b> (suivi santé, quiz, conversations) seront effacés définitivement.
              Cette action est irréversible.
            </p>
            <div>
              <label htmlFor="confirm">Écris SUPPRIMER pour confirmer</label>
              <input id="confirm" value={confirmSuppr} onChange={(e) => setConfirmSuppr(e.target.value)} autoCapitalize="characters" />
            </div>
            {msgSuppr && <div className={`alert ${msgSuppr.type}`}>{msgSuppr.text}</div>}
            <button
              className="btn block"
              style={{ background: "var(--danger)" }}
              disabled={busy || confirmSuppr.trim().toUpperCase() !== "SUPPRIMER"}
              onClick={supprimerCompte}
            >
              Supprimer définitivement
            </button>
          </>
        )}
      </div>
    </div>
  );
}
