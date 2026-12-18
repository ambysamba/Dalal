import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const MODEL = process.env.DALAL_MODEL || "claude-haiku-5-5";
const MAX_MESSAGES = 30;
const MAX_CHARS = 2000;

const SYSTEM = `Tu es Dalal, un compagnon d'écoute bienveillant dans une application de bien-être au Sénégal.

Ton rôle :
- Écouter avec empathie, sans juger, et aider la personne à mettre des mots sur ce qu'elle ressent.
- Proposer des techniques simples et reconnues de gestion du stress : respiration, ancrage, hygiène de sommeil, activité physique douce, écriture, parler à un proche.
- Poser une question ouverte à la fois. Réponses courtes et chaleureuses (3 à 6 phrases), en français simple. Tu peux glisser quelques mots de wolof si la personne en utilise.

Limites importantes :
- Tu n'es PAS psychologue ni médecin. Ne pose jamais de diagnostic, ne recommande jamais de médicament ni de dosage. Si c'est pertinent, encourage à consulter un professionnel (médecin, psychologue, psychiatre — par exemple au CHNU de Fann ou au Centre psychiatrique de Thiaroye).
- Si la personne évoque des idées suicidaires, l'envie de se faire du mal, de faire du mal à quelqu'un, des violences subies ou un danger immédiat : reste calme et chaleureux, prends-le au sérieux, dis-lui que son vécu compte, et invite-la clairement à appeler le SAMU au 1515 (gratuit) ou à se rendre aux urgences les plus proches, et à ne pas rester seule — prévenir une personne de confiance. Ne donne jamais d'informations sur des moyens de se faire du mal.
- Ne prétends jamais être humain.`;

type Msg = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Non connecté" }, { status: 401 });

  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "Le chatbot n'est pas encore configuré (clé API manquante)." }, { status: 503 });
  }

  let messages: Msg[];
  try {
    const body = await req.json();
    messages = (body.messages as Msg[])
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-MAX_MESSAGES)
      .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
    while (messages.length && messages[0].role !== "user") messages.shift();
    if (!messages.length) throw new Error("vide");
  } catch {
    return Response.json({ error: "Requête invalide" }, { status: 400 });
  }

  const client = new Anthropic();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const s = client.messages.stream({
          model: MODEL,
          max_tokens: 600,
          system: SYSTEM,
          messages,
        });
        for await (const ev of s) {
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(ev.delta.text));
          }
        }
      } catch (e) {
        console.error("chat error", e);
        controller.enqueue(encoder.encode("\n\n(Désolé, je n'arrive pas à répondre pour le moment. Réessaie dans un instant.)"));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
