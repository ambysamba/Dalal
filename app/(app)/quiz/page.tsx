"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { QUIZZES, type Quiz } from "@/lib/quizzes";
import { createClient } from "@/lib/supabase/client";

type Hist = { quiz_id: string; score: number; max_score: number; created_at: string };

export default function QuizPage() {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [hist, setHist] = useState<Hist[]>([]);

  useEffect(() => {
    createClient()
      .from("quiz_results")
      .select("quiz_id, score, max_score, created_at")
      .order("created_at", { ascending: false })
      .limit(30)
      .then(({ data }) => setHist(data ?? []));
  }, [done]);

  function start(q: Quiz) {
    setQuiz(q);
    setStep(0);
    setAnswers([]);
    setDone(false);
  }

  async function answer(score: number) {
    if (!quiz) return;
    const next = [...answers];
    next[step] = score;
    setAnswers(next);
    if (step < quiz.questions.length - 1) {
      setTimeout(() => setStep(step + 1), 180);
    } else {
      const total = next.reduce((a, b) => a + b, 0);
      const max = quiz.questions.length * 3;
      await createClient().from("quiz_results").insert({ quiz_id: quiz.id, score: total, max_score: max });
      setDone(true);
    }
  }

  if (!quiz) {
    return (
      <div className="stack">
        <div>
          <h1>Quiz bien-être</h1>
          <p className="muted">Quelques questions pour faire le point. Ce ne sont pas des diagnostics, juste des repères pour mieux te connaître.</p>
        </div>
        {QUIZZES.map((q) => {
          const last = hist.find((h) => h.quiz_id === q.id);
          return (
            <button key={q.id} className="option" onClick={() => start(q)}>
              <div className="header-row">
                <span>
                  <span style={{ fontSize: "1.4rem", marginRight: 8 }}>{q.emoji}</span>
                  <strong>{q.titre}</strong>
                </span>
                <span className="muted small">{q.questions.length} questions</span>
              </div>
              {last && (
                <div className="muted small" style={{ marginTop: 6 }}>
                  Dernier résultat : {resultat(q, last.score, last.max_score).titre} ·{" "}
                  {new Date(last.created_at).toLocaleDateString("fr-FR")}
                </div>
              )}
            </button>
          );
        })}

        <div style={{ marginTop: "0.75rem" }}>
          <h2>Jeux apaisants</h2>
          <p className="muted small" style={{ margin: 0 }}>Quelques minutes pour faire une pause.</p>
        </div>
        <div className="grid2">
          <Link href="/quiz/bulles" className="tile">
            <span className="emoji">🫧</span>
            <strong>Papier bulle</strong>
            <span className="muted small">Éclate des bulles, relâche la pression</span>
          </Link>
          <Link href="/quiz/memory" className="tile">
            <span className="emoji">🃏</span>
            <strong>Memory zen</strong>
            <span className="muted small">Retrouve les paires, sans chrono</span>
          </Link>
        </div>
      </div>
    );
  }

  if (done) {
    const total = answers.reduce((a, b) => a + b, 0);
    const max = quiz.questions.length * 3;
    const r = resultat(quiz, total, max);
    return (
      <div className="stack">
        <h1>
          {quiz.emoji} {r.titre}
        </h1>
        <div className="progress" aria-label={`Score ${total} sur ${max}`}>
          <div style={{ width: `${(total / max) * 100}%`, background: "var(--accent)" }} />
        </div>
        <div className="card">
          <p style={{ margin: 0 }}>{r.conseil}</p>
        </div>
        <p className="muted small">Ce quiz est un outil de réflexion personnelle et ne remplace pas l'avis d'un professionnel de santé.</p>
        <button className="btn block" onClick={() => setQuiz(null)}>
          Retour aux quiz
        </button>
      </div>
    );
  }

  const q = quiz.questions[step];
  return (
    <div className="stack">
      <div className="header-row">
        <button className="btn ghost small" onClick={() => (step ? setStep(step - 1) : setQuiz(null))}>
          ← Retour
        </button>
        <span className="muted small">
          {step + 1} / {quiz.questions.length}
        </span>
      </div>
      <div className="progress">
        <div style={{ width: `${(step / quiz.questions.length) * 100}%` }} />
      </div>
      <p className="muted small" style={{ margin: 0 }}>{quiz.intro}</p>
      <h2>{q.q}</h2>
      <div className="stack" style={{ gap: "0.6rem" }}>
        {q.options.map((o) => (
          <button key={o.t} className={`option ${answers[step] === o.s ? "selected" : ""}`} onClick={() => answer(o.s)}>
            {o.t}
          </button>
        ))}
      </div>
    </div>
  );
}

function resultat(q: Quiz, score: number, max: number) {
  const pct = (score / max) * 100;
  return q.resultats.find((r) => pct <= r.max) ?? q.resultats[q.resultats.length - 1];
}
