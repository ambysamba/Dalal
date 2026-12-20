"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  aujourdhui,
  demanderNotifications,
  estActif,
  programmerRappels,
  progression,
  telechargerCalendrier,
  type Medicament,
} from "@/lib/rappels";

const PRESETS = [
  { label: "🌅 Matin", h: "08:00" },
  { label: "☀️ Midi", h: "13:00" },
  { label: "🌇 Soir", h: "20:00" },
  { label: "🌙 Coucher", h: "22:00" },
];

const dateFr = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

function ajouterJours(d: string, n: number) {
  const x = new Date(d + "T12:00:00");
  x.setDate(x.getDate() + n);
  return x.toLocaleDateString("en-CA");
}

const VIDE = { nom: "", dosage: "", mode_emploi: "", heures: ["08:00"], date_debut: aujourdhui(), duree: "7", sansFin: false, rappels: true };

export default function Medicaments() {
  const supabase = useMemo(() => createClient(), []);
  const [meds, setMeds] = useState<Medicament[]>([]);
  const [pris, setPris] = useState<Set<string>>(new Set());
  const [form, setForm] = useState(VIDE);
  const [ouvert, setOuvert] = useState(false);
  const [msg, setMsg] = useState<{ type: "error" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notifOk, setNotifOk] = useState(false);
  const [voirTermines, setVoirTermines] = useState(false);
  const jour = aujourdhui();

  const charger = useCallback(async () => {
    const [{ data: m }, { data: p }] = await Promise.all([
      supabase.from("medicaments").select("*").order("date_debut", { ascending: false }),
      supabase.from("prises").select("medicament_id, heure").eq("jour", aujourdhui()),
    ]);
    setMeds((m as Medicament[]) ?? []);
    setPris(new Set((p ?? []).map((x) => `${x.medicament_id}|${x.heure}`)));
  }, [supabase]);

  useEffect(() => {
    charger();
    setNotifOk(typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted");
  }, [charger]);

  // Notifications des prises restantes aujourd'hui (pendant que l'app est ouverte)
  useEffect(() => programmerRappels(meds, pris), [meds, pris]);

  const actifs = meds.filter((m) => estActif(m, jour));
  const aVenir = meds.filter((m) => m.date_debut > jour);
  const termines = meds.filter((m) => m.date_fin && m.date_fin < jour);

  const prisesDuJour = actifs
    .flatMap((m) => m.heures.map((h) => ({ m, h })))
    .sort((a, b) => a.h.localeCompare(b.h));
  const faites = prisesDuJour.filter((x) => pris.has(`${x.m.id}|${x.h}`)).length;

  async function basculerPrise(m: Medicament, h: string) {
    const cle = `${m.id}|${h}`;
    const deja = pris.has(cle);
    const n = new Set(pris);
    if (deja) n.delete(cle);
    else n.add(cle);
    setPris(n);
    navigator.vibrate?.(15);
    if (deja) await supabase.from("prises").delete().match({ medicament_id: m.id, jour, heure: h });
    else await supabase.from("prises").insert({ medicament_id: m.id, jour, heure: h });
  }

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const heures = Array.from(new Set(form.heures.filter(Boolean))).sort();
    if (!form.nom.trim()) return setMsg({ type: "error", text: "Indique le nom du médicament." });
    if (heures.length === 0) return setMsg({ type: "error", text: "Ajoute au moins une heure de prise." });
    const duree = parseInt(form.duree, 10);
    if (!form.sansFin && (!duree || duree < 1 || duree > 365)) return setMsg({ type: "error", text: "Durée entre 1 et 365 jours." });
    setBusy(true);
    const ligne = {
      nom: form.nom.trim(),
      dosage: form.dosage.trim() || null,
      mode_emploi: form.mode_emploi.trim() || null,
      heures,
      date_debut: form.date_debut,
      date_fin: form.sansFin ? null : ajouterJours(form.date_debut, duree - 1),
      rappels: form.rappels,
    };
    const { data, error } = await supabase.from("medicaments").insert(ligne).select().single();
    setBusy(false);
    if (error || !data) return setMsg({ type: "error", text: "Enregistrement impossible. Réessaie." });
    if (form.rappels) setNotifOk(await demanderNotifications());
    setForm({ ...VIDE, date_debut: aujourdhui() });
    setOuvert(false);
    setMsg({ type: "info", text: `${ligne.nom} ajouté ✅${form.rappels ? " Ajoute-le à ton calendrier pour être alerté même app fermée." : ""}` });
    await charger();
  }

  async function supprimer(m: Medicament) {
    if (!window.confirm(`Supprimer « ${m.nom} » et son historique de prises ?`)) return;
    await supabase.from("medicaments").delete().eq("id", m.id);
    charger();
  }

  async function arreter(m: Medicament) {
    const hier = ajouterJours(jour, -1);
    await supabase.from("medicaments").update({ date_fin: hier < m.date_debut ? m.date_debut : hier }).eq("id", m.id);
    charger();
  }

  const setH = (i: number, v: string) => setForm((f) => ({ ...f, heures: f.heures.map((h, j) => (j === i ? v : h)) }));

  return (
    <div className="stack">
      <div className="alert info small">
        💡 Note ton traitement tel que ton médecin ou ton pharmacien l'a prescrit. Dalal te rappelle les prises, mais ne
        donne aucun conseil de dosage. En cas de doute, demande à ton pharmacien.
      </div>

      {/* Prises du jour */}
      <div className="card stack" style={{ gap: "0.7rem" }}>
        <div className="header-row">
          <h2 style={{ margin: 0 }}>Aujourd'hui</h2>
          {prisesDuJour.length > 0 && <span className="muted small">{faites} / {prisesDuJour.length} prises</span>}
        </div>
        {prisesDuJour.length > 0 && (
          <div className="progress"><div style={{ width: `${(faites / prisesDuJour.length) * 100}%` }} /></div>
        )}
        {prisesDuJour.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>Aucune prise prévue aujourd'hui.</p>
        ) : (
          prisesDuJour.map(({ m, h }) => {
            const ok = pris.has(`${m.id}|${h}`);
            return (
              <button
                key={m.id + h}
                className={`option ${ok ? "selected" : ""}`}
                onClick={() => basculerPrise(m, h)}
                style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}
                aria-pressed={ok}
              >
                <span
                  style={{
                    width: 28, height: 28, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
                    border: `2px solid ${ok ? "var(--primary)" : "var(--border)"}`, background: ok ? "var(--primary)" : "transparent", color: "#fff", fontWeight: 800,
                  }}
                >
                  {ok ? "✓" : ""}
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ textDecoration: ok ? "line-through" : "none", opacity: ok ? 0.7 : 1 }}>{m.nom}</strong>
                  <span className="muted small" style={{ display: "block" }}>
                    {[m.dosage, m.mode_emploi].filter(Boolean).join(" · ") || "—"}
                  </span>
                </span>
                <span style={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{h}</span>
              </button>
            );
          })
        )}
      </div>

      {msg && <div className={`alert ${msg.type}`}>{msg.text}</div>}

      {/* Formulaire */}
      {!ouvert ? (
        <button className="btn block" onClick={() => { setOuvert(true); setMsg(null); }}>＋ Ajouter un médicament</button>
      ) : (
        <form className="card stack" onSubmit={enregistrer} style={{ gap: "0.85rem" }}>
          <div className="header-row">
            <h2 style={{ margin: 0 }}>Nouveau traitement</h2>
            <button type="button" className="btn ghost small" onClick={() => setOuvert(false)}>Annuler</button>
          </div>
          <div>
            <label htmlFor="nom">Nom du médicament *</label>
            <input id="nom" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} placeholder="ex : Paracétamol" maxLength={120} required />
          </div>
          <div>
            <label htmlFor="dosage">Dose à chaque prise</label>
            <input id="dosage" value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} placeholder="ex : 1 comprimé de 500 mg" maxLength={200} />
          </div>
          <div>
            <label htmlFor="mode">Mode d'emploi</label>
            <textarea id="mode" rows={2} value={form.mode_emploi} onChange={(e) => setForm({ ...form, mode_emploi: e.target.value })} placeholder="ex : après le repas, avec un grand verre d'eau" maxLength={500} />
          </div>

          <div>
            <label>Heures de prise *</label>
            <div className="chips" style={{ marginBottom: "0.5rem" }}>
              {PRESETS.map((p) => (
                <button
                  key={p.h}
                  type="button"
                  className={`chip ${form.heures.includes(p.h) ? "on" : ""}`}
                  onClick={() =>
                    setForm((f) => ({ ...f, heures: f.heures.includes(p.h) ? f.heures.filter((x) => x !== p.h) : [...f.heures, p.h].sort() }))
                  }
                >
                  {p.label} {p.h}
                </button>
              ))}
            </div>
            <div className="stack" style={{ gap: "0.4rem" }}>
              {form.heures.map((h, i) => (
                <div key={i} style={{ display: "flex", gap: "0.5rem" }}>
                  <input type="time" value={h} onChange={(e) => setH(i, e.target.value)} aria-label={`Heure ${i + 1}`} />
                  <button type="button" className="btn secondary" style={{ padding: "0 1rem" }} onClick={() => setForm((f) => ({ ...f, heures: f.heures.filter((_, j) => j !== i) }))} aria-label="Retirer cette heure">✕</button>
                </div>
              ))}
              <button type="button" className="btn ghost small" style={{ alignSelf: "flex-start" }} onClick={() => setForm((f) => ({ ...f, heures: [...f.heures, "12:00"] }))}>＋ Ajouter une heure</button>
            </div>
          </div>

          <div className="grid2">
            <div>
              <label htmlFor="debut">Début</label>
              <input id="debut" type="date" value={form.date_debut} onChange={(e) => setForm({ ...form, date_debut: e.target.value })} required />
            </div>
            <div>
              <label htmlFor="duree">Durée (jours)</label>
              <input id="duree" inputMode="numeric" value={form.sansFin ? "" : form.duree} disabled={form.sansFin} onChange={(e) => setForm({ ...form, duree: e.target.value.replace(/\D/g, "") })} placeholder="ex : 7" />
            </div>
          </div>
          {!form.sansFin && parseInt(form.duree) > 0 && (
            <p className="muted small" style={{ margin: "-0.4rem 0 0" }}>
              Du {dateFr(form.date_debut)} au {dateFr(ajouterJours(form.date_debut, parseInt(form.duree) - 1))} inclus
            </p>
          )}
          <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontWeight: 500 }}>
            <input type="checkbox" checked={form.sansFin} onChange={(e) => setForm({ ...form, sansFin: e.target.checked })} style={{ width: "auto" }} />
            Traitement au long cours (pas de date de fin)
          </label>
          <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontWeight: 500 }}>
            <input type="checkbox" checked={form.rappels} onChange={(e) => setForm({ ...form, rappels: e.target.checked })} style={{ width: "auto" }} />
            🔔 Me rappeler aux heures de prise
          </label>

          <button className="btn block" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer le traitement"}</button>
        </form>
      )}

      {/* Traitements */}
      {[...actifs, ...aVenir].length > 0 && (
        <div className="stack" style={{ gap: "0.7rem" }}>
          <h2 style={{ margin: "0.3rem 0 0" }}>Mes traitements</h2>
          {[...actifs, ...aVenir].map((m) => {
            const prog = progression(m, jour);
            const futur = m.date_debut > jour;
            return (
              <div key={m.id} className="card stack" style={{ gap: "0.6rem" }}>
                <div className="header-row" style={{ alignItems: "flex-start" }}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: "1.05rem" }}>💊 {m.nom}</strong>
                    {m.dosage && <div className="small">{m.dosage}</div>}
                    {m.mode_emploi && <div className="muted small">{m.mode_emploi}</div>}
                  </div>
                  {m.rappels && <span title="Rappels activés">🔔</span>}
                </div>
                <div className="chips">
                  {m.heures.map((h) => <span key={h} className="chip" style={{ cursor: "default" }}>⏰ {h}</span>)}
                </div>
                <div className="muted small">
                  {futur
                    ? `Commence le ${dateFr(m.date_debut)}`
                    : m.date_fin
                    ? `Du ${dateFr(m.date_debut)} au ${dateFr(m.date_fin)} · jour ${prog!.jour} / ${prog!.total}`
                    : `Depuis le ${dateFr(m.date_debut)} · au long cours`}
                </div>
                {prog && !futur && <div className="progress"><div style={{ width: `${(prog.jour / prog.total) * 100}%`, background: "linear-gradient(90deg, var(--accent), var(--primary-2))" }} /></div>}
                <div className="chips">
                  {m.rappels && (
                    <button className="chip on" onClick={() => telechargerCalendrier(m)}>📅 Ajouter au calendrier</button>
                  )}
                  {!futur && <button className="chip" onClick={() => arreter(m)}>⏹ Arrêter</button>}
                  <button className="chip" onClick={() => supprimer(m)}>🗑 Supprimer</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Aide rappels */}
      {meds.some((m) => m.rappels) && (
        <div className="card small stack" style={{ gap: "0.4rem" }}>
          <strong>🔔 Comment recevoir les rappels ?</strong>
          <span>
            <b>Le plus fiable :</b> touche « 📅 Ajouter au calendrier » sur chaque traitement. Ton téléphone sonnera à chaque
            heure de prise, même si Dalal est fermée, jusqu'à la fin du traitement.
          </span>
          <span className="muted">
            Notifications de Dalal : {notifOk ? "activées ✅ (quand l'app est ouverte ou installée)" : "désactivées."}
            {!notifOk && (
              <button className="btn ghost small" style={{ padding: "0 0.3rem" }} onClick={async () => setNotifOk(await demanderNotifications())}>
                Activer
              </button>
            )}
          </span>
        </div>
      )}

      {termines.length > 0 && (
        <div className="stack" style={{ gap: "0.5rem" }}>
          <button className="btn ghost small" style={{ alignSelf: "flex-start" }} onClick={() => setVoirTermines(!voirTermines)}>
            {voirTermines ? "▲" : "▼"} Traitements terminés ({termines.length})
          </button>
          {voirTermines &&
            termines.map((m) => (
              <div key={m.id} className="card header-row small" style={{ padding: "0.7rem 1rem" }}>
                <span>
                  <b>{m.nom}</b> <span className="muted">· {dateFr(m.date_debut)} → {dateFr(m.date_fin!)}</span>
                </span>
                <button className="btn ghost small" onClick={() => supprimer(m)} aria-label={`Supprimer ${m.nom}`}>🗑</button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
