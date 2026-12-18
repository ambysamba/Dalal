import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Lien email au format "code" (PKCE)
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Si une réinitialisation a été demandée il y a moins d'une heure, on va vers le nouveau mot de passe
      const sent = data.user?.recovery_sent_at ? new Date(data.user.recovery_sent_at).getTime() : 0;
      const recovery = next === "/reset-password" || Date.now() - sent < 60 * 60 * 1000;
      const dest = recovery ? "/reset-password" : next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
      return NextResponse.redirect(`${origin}${dest}`);
    }
  }
  return NextResponse.redirect(`${origin}/login?erreur=lien`);
}
