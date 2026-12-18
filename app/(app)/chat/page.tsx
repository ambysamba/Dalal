"use client";
import { useEffect, useRef, useState } from "react";
import CrisisCard from "@/components/CrisisCard";

type Msg = { role: "user" | "assistant"; content: string };

// Repérage simple de mots de détresse pour afficher immédiatement les numéros d'urgence,
// en plus de la consigne donnée au modèle.
const DETRESSE = /suicid|me tuer|en finir|mourir|plus envie de vivre|me faire du mal|me couper|disparaître pour toujours|envie de disparaître/i;

const ACCUEIL: Msg = {
  role: "assistant",
  content:
    "Salut, je suis Dalal 🌿\nJe suis là pour t'écouter, sans jugement. Raconte-moi ce que tu ressens en ce moment, ou ce qui occupe ton esprit.",
};

const SUGGESTIONS = ["Je me sens stressé(e)", "J'ai du mal à dormir", "Je me sens seul(e)", "Je veux juste parler"];

export default function ChatPage() {
  const [messages, setMessages] = useState<Msg[]>([ACCUEIL]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [alerte, setAlerte] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    if (DETRESSE.test(content)) setAlerte(true);
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.filter((m) => m !== ACCUEIL) }),
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Erreur");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: acc }]);
      }
      if (/1515/.test(acc)) setAlerte(true);
    } catch (e) {
      setMessages([
        ...next,
        { role: "assistant", content: e instanceof Error && e.message !== "Erreur" ? e.message : "Je n'arrive pas à répondre pour l'instant. Réessaie dans un moment." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="stack" style={{ paddingBottom: "5rem" }}>
      <div className="header-row">
        <div>
          <h1>Parler</h1>
          <p className="muted small" style={{ margin: 0 }}>
            Dalal est une IA d'écoute, pas un psychologue. La conversation n'est pas enregistrée.
          </p>
        </div>
        {messages.length > 1 && (
          <button className="btn ghost small" onClick={() => { setMessages([ACCUEIL]); setAlerte(false); }}>
            Effacer
          </button>
        )}
      </div>

      {alerte && <CrisisCard compact />}

      <div className="chat" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role === "user" ? "user" : "bot"}`}>
            {m.content || <span className="muted">…</span>}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {messages.length === 1 && (
        <div className="chips">
          {SUGGESTIONS.map((s) => (
            <button key={s} className="chip" onClick={() => send(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="chat-input">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder="Écris ton message…"
            rows={1}
            maxLength={2000}
            aria-label="Message"
          />
          <button className="btn" disabled={loading || !input.trim()} aria-label="Envoyer">
            ➤
          </button>
        </form>
      </div>
    </div>
  );
}
