"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("Le mot de passe doit faire au moins 8 caractères.");
    if (password !== confirm) return setError("Les deux mots de passe ne correspondent pas.");
    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (error) return setError("Impossible de modifier le mot de passe. Redemande un lien depuis la page de connexion.");
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="container" style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <form onSubmit={onSubmit} className="card stack" style={{ maxWidth: 420, width: "100%", margin: "0 auto" }}>
        <h2>Nouveau mot de passe</h2>
        <div>
          <label htmlFor="p1">Nouveau mot de passe</label>
          <input id="p1" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
        </div>
        <div>
          <label htmlFor="p2">Confirme le mot de passe</label>
          <input id="p2" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
        </div>
        {error && <div className="alert error">{error}</div>}
        <button className="btn block" disabled={loading}>{loading ? "Patiente…" : "Enregistrer"}</button>
      </form>
    </main>
  );
}
