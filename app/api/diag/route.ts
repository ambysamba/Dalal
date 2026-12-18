import Anthropic from "@anthropic-ai/sdk";
import { anthropicKey, claudeClient, workspaceId } from "@/lib/anthropic-key";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Diagnostic de configuration — n'affiche jamais la clé complète
export async function GET() {
  const brute = process.env.ANTHROPIC_API_KEY ?? "";
  const k = anthropicKey();
  const info = {
    cle_presente: brute.length > 0,
    longueur_brute: brute.length,
    longueur_nettoyee: k.length,
    commence_par: k.slice(0, 16) + "…",
    finit_par: k.length > 20 ? "…" + k.slice(-4) : "",
    deploiement: (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7),
    format_anthropic: k.startsWith("sk-ant-"),
    type_de_cle: k.startsWith("sk-ant-api") ? "classique (x-api-key)" : k.startsWith("sk-ant-usr") ? "liée à un compte (Bearer)" : "autre (Bearer)",
    workspace_id_fourni: workspaceId() !== "",
    espaces_ou_guillemets_retires: brute !== k,
    modele: process.env.DALAL_MODEL || "claude-haiku-5-5",
    test_api: "",
  };
  if (k) {
    try {
      await claudeClient().messages.create({
        model: process.env.DALAL_MODEL || "claude-haiku-5-5",
        max_tokens: 5,
        messages: [{ role: "user", content: "ok" }],
      });
      info.test_api = "OK — la clé est acceptée";
    } catch (e) {
      const status = e instanceof Anthropic.APIError ? e.status : undefined;
      info.test_api = `ÉCHEC (code ${status ?? "réseau"}) : ${e instanceof Error ? e.message.slice(0, 200) : String(e)}`;
    }
  }
  return new Response(JSON.stringify(info, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
