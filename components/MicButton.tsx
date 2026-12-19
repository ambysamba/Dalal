"use client";
import { useEffect, useRef, useState } from "react";

/* Dictée vocale avec la reconnaissance vocale intégrée au navigateur (Chrome Android, Safari iOS…).
   Gratuit, sans serveur. Le bouton est masqué si le navigateur ne la prend pas en charge. */

type Rec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

export default function MicButton({
  onText,
  onStart,
  disabled,
}: {
  onText: (texte: string, final: boolean) => void;
  onStart?: () => void;
  disabled?: boolean;
}) {
  const [supporte, setSupporte] = useState(false);
  const [ecoute, setEcoute] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const recRef = useRef<Rec | null>(null);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    setSupporte(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => recRef.current?.stop();
  }, []);

  function basculer() {
    if (ecoute) {
      recRef.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "fr-FR";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      let texte = "";
      let final = false;
      for (let i = 0; i < e.results.length; i++) {
        texte += e.results[i][0].transcript;
        if (e.results[i].isFinal) final = true;
      }
      onText(texte, final);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        setErreur("Autorise le micro pour ce site dans les réglages du navigateur.");
      else if (e.error === "no-speech") setErreur("Je n'ai rien entendu, réessaie.");
      else setErreur("La dictée n'a pas fonctionné, réessaie.");
      setTimeout(() => setErreur(null), 4000);
    };
    rec.onend = () => setEcoute(false);
    recRef.current = rec;
    onStart?.();
    setErreur(null);
    setEcoute(true);
    try {
      rec.start();
    } catch {
      setEcoute(false);
    }
  }

  if (!supporte) return null;

  return (
    <div style={{ position: "relative", flexShrink: 0 }}>
      <button
        type="button"
        onClick={basculer}
        disabled={disabled}
        className={`btn ${ecoute ? "" : "secondary"} mic ${ecoute ? "ecoute" : ""}`}
        aria-label={ecoute ? "Arrêter la dictée" : "Dicter un message"}
        aria-pressed={ecoute}
        style={{ width: 48, height: 48, padding: 0, background: ecoute ? "var(--danger)" : undefined }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="2" width="6" height="12" rx="3" />
          <path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8" />
        </svg>
      </button>
      {erreur && (
        <div className="alert error small" style={{ position: "absolute", bottom: 56, right: 0, width: 240, zIndex: 30 }}>
          {erreur}
        </div>
      )}
    </div>
  );
}
