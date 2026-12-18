import Anthropic from "@anthropic-ai/sdk";

// Nettoie la clé telle que collée dans Vercel (espaces, guillemets, "NOM=" devant, retours à la ligne)
export function anthropicKey(): string {
  let k = process.env.ANTHROPIC_API_KEY ?? "";
  k = k.replace(/[\r\n\t ]+/g, "");
  k = k.replace(/^ANTHROPIC_API_KEY=/i, "");
  k = k.replace(/^["'`]+|["'`]+$/g, "");
  return k;
}

export function workspaceId(): string {
  return (process.env.ANTHROPIC_WORKSPACE_ID ?? "").trim();
}

/**
 * Crée le client Claude selon le type de clé :
 * - clé classique (sk-ant-api…)        → en-tête x-api-key
 * - clé liée à un compte (sk-ant-usr…)  → Authorization: Bearer (+ anthropic-workspace-id si fourni)
 */
export function claudeClient(): Anthropic {
  const k = anthropicKey();
  const ws = workspaceId();
  const headers: Record<string, string> = ws ? { "anthropic-workspace-id": ws } : {};
  if (k.startsWith("sk-ant-api")) {
    return new Anthropic({ apiKey: k, defaultHeaders: headers });
  }
  return new Anthropic({ apiKey: null, authToken: k, defaultHeaders: headers });
}
