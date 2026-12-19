"use client";
import { useEffect, useState } from "react";

/* Lecture à voix haute avec la synthèse vocale du téléphone (gratuit, hors ligne sur la plupart des appareils). */
export default function ListenButton({ texte }: { texte: string }) {
  const [supporte, setSupporte] = useState(false);
  const [lecture, setLecture] = useState(false);

  useEffect(() => {
    setSupporte(typeof window !== "undefined" && "speechSynthesis" in window);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  if (!supporte || !texte) return null;

  function basculer() {
    const s = window.speechSynthesis;
    if (lecture) {
      s.cancel();
      setLecture(false);
      return;
    }
    s.cancel();
    const u = new SpeechSynthesisUtterance(texte.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""));
    u.lang = "fr-FR";
    u.rate = 0.95;
    const voix = s.getVoices().find((v) => v.lang.startsWith("fr"));
    if (voix) u.voice = voix;
    u.onend = () => setLecture(false);
    u.onerror = () => setLecture(false);
    setLecture(true);
    s.speak(u);
  }

  return (
    <button
      type="button"
      onClick={basculer}
      className="btn ghost small"
      style={{ padding: "0.2rem 0.4rem", marginTop: 4, fontSize: "0.8rem" }}
      aria-label={lecture ? "Arrêter la lecture" : "Écouter la réponse"}
    >
      {lecture ? "⏹ Arrêter" : "🔊 Écouter"}
    </button>
  );
}
