// Nettoie la clé telle que collée dans Vercel (espaces, guillemets, "NOM=" devant, retours à la ligne)
export function anthropicKey(): string {
  let k = process.env.ANTHROPIC_API_KEY ?? "";
  k = k.replace(/[\r\n\t ]+/g, "");
  k = k.replace(/^ANTHROPIC_API_KEY=/i, "");
  k = k.replace(/^["'`]+|["'`]+$/g, "");
  return k;
}
