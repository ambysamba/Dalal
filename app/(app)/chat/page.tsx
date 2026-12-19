"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import CrisisCard from "@/components/CrisisCard";
import MicButton from "@/components/MicButton";
import ListenButton from "@/components/ListenButton";
import { createClient } from "@/lib/supabase/client";

type Msg = { role: "user" | "assistant"; content: string };
type Conv = { id: string; titre: string; updated_at: string };

// Repérage simple de mots de détresse pour afficher immédiatement les numéros d'urgence,
// en plus de la consigne donnée au modèle.
const DETRESSE = /suicid|me tuer|en finir|mourir|plus envie de vivre|me faire du mal|me couper|disparaître pour toujours|envie de disparaître/i;
const ERR = "\u001E"; // marqueur d'erreur envoyé par l'API

const ACCUEIL: Msg = {
  role: "assistant",
  content:
    "Salut, je suis Dalal 🌿\nJe suis là pour t'écouter, sans jugement. Raconte-moi ce que tu ressens en ce moment, ou ce qui occupe ton esprit.",
};

const SUGGESTIONS = ["Je me sens stressé(e)", "J'ai du mal à dormir", "Je me sens seul(e)", "Je veux juste parler"];

function dateCourte(iso: string) {
  const d = new Date(iso);
  const auj = new Date();
  if (d.toDateString() === auj.toDateString()) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export default function ChatPage() {
  const supabase = useRef(createClient()).current;
  const [messages, setMessages] = useState<Msg[]>([ACCUEIL]);
  const [convId, setConvId] = useState<string | null>(null);
  const [convs, setConvs] = useState<Conv[]>([]);
  const [vue, setVue] = useState<"chat" | "historique">("chat");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [alerte, setAlerte] = useState(false);
  const baseDictee = useRef("");
  const endRef = useRef<HTMLDivElement>(null);

  const chargerConvs = useCallback(async () => {
    const { data } = await supabase
      .from("conversations")
      .select("id, titre, updated_at")
      .order("updated_at", { ascending: false })
      .limit(50);
    setConvs(data ?? []);
  }, [supabase]);

  useEffect(() => {
    chargerConvs();
  }, [chargerConvs]);

  useEffect(() => {
    if (vue === "chat") endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, vue]);

  function nouvelle() {
    setMessages([ACCUEIL]);
    setConvId(null);
    setAlerte(false);
    setVue("chat");
  }

  async function ouvrir(c: Conv) {
    const { data } = await supabase
      .from("messages")
      .select("role, content")
      .eq("conversation_id", c.id)
      .order("id", { ascending: true });
    const msgs = (data as Msg[]) ?? [];
    setMessages([ACCUEIL, ...msgs]);
    setConvId(c.id);
    setAlerte(msgs.some((m) => (m.role === "user" && DETRESSE.test(m.content)) || /1515/.test(m.content)));
    setVue("chat");
  }

  async function supprimer(id: string) {
    if (!window.confirm("Supprimer définitivement cette conversation ?")) return;
    await supabase.from("conversations").delete().eq("id", id);
    if (id === convId) nouvelle();
    chargerConvs();
  }

  async function sauver(id: string | null, premierMessage: string, nouveaux: Msg[]): Promise<string | null> {
    let cid = id;
    if (!cid) {
      const titre = premierMessage.length > 60 ? premierMessage.slice(0, 57) + "…" : premierMessage;
      const { data, error } = await supabase.from("conversations").insert({ titre }).select("id").single();
      if (error || !data) return null;
      cid = data.id as string;
      setConvId(cid);
    }
    await supabase.from("messages").insert(nouveaux.map((m) => ({ conversation_id: cid, role: m.role, content: m.content })));
    await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", cid);
    return cid;
  }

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
        setMessages([...next, { role: "assistant", content: acc.replace(ERR, "\n\n") }]);
      }
      if (/1515/.test(acc)) setAlerte(true);
      // On n'enregistre que les échanges réussis
      if (!acc.includes(ERR) && acc.trim()) {
        const isFirst = !convId;
        await sauver(convId, content, [
          { role: "user", content },
          { role: "assistant", content: acc },
        ]);
        if (isFirst) chargerConvs();
      }
    } catch (e) {
      setMessages([
        ...next,
        { role: "assistant", content: e instanceof Error && e.message !== "Erreur" ? e.message : "Je n'arrive pas à répondre pour l'instant. Réessaie dans un moment." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  if (vue === "historique") {
    return (
      <div className="stack">
        <div className="header-row">
          <h1 style={{ margin: 0 }}>Historique</h1>
          <button className="btn small" onClick={nouvelle}>+ Nouvelle</button>
        </div>
        <p className="muted small" style={{ margin: 0 }}>Tes conversations sont privées : toi seul(e) peux les voir. Tu peux les supprimer à tout moment.</p>
        {convs.length === 0 ? (
          <div className="card muted">Aucune conversation pour l'instant.</div>
        ) : (
          <div className="stack" style={{ gap: "0.5rem" }}>
            {convs.map((c) => (
              <div key={c.id} className="option" style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.4rem 0.4rem 0.4rem 1rem", borderColor: c.id === convId ? "var(--primary)" : undefined }}>
                <button onClick={() => ouvrir(c)} style={{ all: "unset", cursor: "pointer", flex: 1, minWidth: 0, padding: "0.4rem 0" }}>
                  <div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.titre}</div>
                  <div className="muted small">{dateCourte(c.updated_at)}</div>
                </button>
                <button className="btn ghost small" onClick={() => supprimer(c.id)} aria-label={`Supprimer « ${c.titre} »`}>🗑</button>
              </div>
            ))}
          </div>
        )}
        <button className="btn secondary block" onClick={() => setVue("chat")}>← Retour au chat</button>
      </div>
    );
  }

  return (
    <div className="stack" style={{ paddingBottom: "5rem" }}>
      <div className="header-row">
        <div>
          <h1>Parler</h1>
          <p className="muted small" style={{ margin: 0 }}>
            Dalal est une IA d'écoute, pas un psychologue. Tes conversations sont enregistrées de façon privée.
          </p>
        </div>
        <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
          <button className="btn ghost small" onClick={() => { chargerConvs(); setVue("historique"); }} aria-label="Historique">🕘 Historique</button>
          {messages.length > 1 && (
            <button className="btn ghost small" onClick={nouvelle} aria-label="Nouvelle conversation">＋</button>
          )}
        </div>
      </div>

      {alerte && <CrisisCard compact />}

      <div className="chat" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role === "user" ? "user" : "bot"}`}>
            {m.content || <span className="muted">…</span>}
            {m.role === "assistant" && m.content && !(loading && i === messages.length - 1) && (
              <div><ListenButton texte={m.content} /></div>
            )}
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
          <MicButton
            disabled={loading}
            onStart={() => {
              baseDictee.current = input.trim() ? input.trimEnd() + " " : "";
            }}
            onText={(t) => setInput((baseDictee.current + t).trimStart())}
          />
          <button className="btn" disabled={loading || !input.trim()} aria-label="Envoyer">
            ➤
          </button>
        </form>
      </div>
    </div>
  );
}
