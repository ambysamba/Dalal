"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { createClient } from "@/lib/supabase/client";
import Medicaments from "@/components/Medicaments";

type Entry = {
  id: number;
  date: string;
  systolique: number | null;
  diastolique: number | null;
  poids_kg: number | null;
  taille_cm: number | null;
  sommeil_h: number | null;
  eau_l: number | null;
};

const METRICS = [
  { key: "tension", label: "Tension", unit: "mmHg" },
  { key: "poids_kg", label: "Poids", unit: "kg" },
  { key: "sommeil_h", label: "Sommeil", unit: "h" },
  { key: "eau_l", label: "Eau", unit: "L" },
] as const;

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Dakar" });
const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));

export default function SuiviPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [form, setForm] = useState({ date: today(), systolique: "", diastolique: "", poids_kg: "", taille_cm: "", sommeil_h: "", eau_l: "" });
  const [metric, setMetric] = useState<(typeof METRICS)[number]["key"]>("tension");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "error" | "info"; text: string } | null>(null);
  const [open, setOpen] = useState(true);
  const [onglet, setOnglet] = useState<"mesures" | "meds">("mesures");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("onglet") === "medicaments") setOnglet("meds");
  }, []);

  const load = useCallback(async () => {
    const { data } = await createClient()
      .from("health_entries")
      .select("id, date, systolique, diastolique, poids_kg, taille_cm, sommeil_h, eau_l")
      .order("date", { ascending: true })
      .limit(365);
    setEntries((data as Entry[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // pré-remplit la taille avec la dernière connue
  useEffect(() => {
    const t = [...entries].reverse().find((e) => e.taille_cm)?.taille_cm;
    if (t && !form.taille_cm) setForm((f) => ({ ...f, taille_cm: String(t) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const row = {
      date: form.date,
      systolique: num(form.systolique),
      diastolique: num(form.diastolique),
      poids_kg: num(form.poids_kg),
      taille_cm: num(form.taille_cm),
      sommeil_h: num(form.sommeil_h),
      eau_l: num(form.eau_l),
    };
    if ((row.systolique === null) !== (row.diastolique === null)) {
      setMsg({ type: "error", text: "Pour la tension, indique les deux valeurs (ex : 12/8 → 120 et 80)." });
      return;
    }
    if ([row.systolique, row.poids_kg, row.sommeil_h, row.eau_l].every((v) => v === null)) {
      setMsg({ type: "error", text: "Remplis au moins une mesure." });
      return;
    }
    if (Object.values(row).some((v) => typeof v === "number" && Number.isNaN(v))) {
      setMsg({ type: "error", text: "Vérifie les valeurs saisies (nombres uniquement)." });
      return;
    }
    setSaving(true);
    const { error } = await createClient().from("health_entries").insert(row);
    setSaving(false);
    if (error) {
      setMsg({ type: "error", text: "Enregistrement impossible : une valeur semble hors limites." });
      return;
    }
    setMsg({ type: "info", text: "Mesures enregistrées ✅" });
    setForm((f) => ({ ...f, systolique: "", diastolique: "", poids_kg: "", sommeil_h: "", eau_l: "" }));
    load();
  }

  async function remove(id: number) {
    await createClient().from("health_entries").delete().eq("id", id);
    load();
  }

  const last = useMemo(() => {
    const find = <K extends keyof Entry>(k: K) => [...entries].reverse().find((e) => e[k] !== null);
    return { tension: find("systolique"), poids: find("poids_kg"), taille: find("taille_cm"), sommeil: find("sommeil_h"), eau: find("eau_l") };
  }, [entries]);

  const imc =
    last.poids?.poids_kg && last.taille?.taille_cm
      ? Number(last.poids.poids_kg) / (Number(last.taille.taille_cm) / 100) ** 2
      : null;

  const chartData = entries.map((e) => ({
    date: new Date(e.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
    systolique: e.systolique,
    diastolique: e.diastolique,
    poids_kg: e.poids_kg !== null ? Number(e.poids_kg) : null,
    sommeil_h: e.sommeil_h !== null ? Number(e.sommeil_h) : null,
    eau_l: e.eau_l !== null ? Number(e.eau_l) : null,
  }));

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="stack">
      <div>
        <h1>Suivi santé</h1>
        <p className="muted" style={{ margin: 0 }}>
          {onglet === "mesures" ? "Note tes mesures régulièrement pour voir leur évolution." : "Tes traitements, tes heures de prise et tes rappels."}
        </p>
      </div>

      <div className="chips">
        <button className={`chip ${onglet === "mesures" ? "on" : ""}`} onClick={() => setOnglet("mesures")}>📈 Mesures</button>
        <button className={`chip ${onglet === "meds" ? "on" : ""}`} onClick={() => setOnglet("meds")}>💊 Médicaments</button>
      </div>

      {onglet === "meds" ? <Medicaments /> : (<>

      <div className="grid2">
        <div className="card stat">
          <span className="muted small">Tension</span>
          <b>{last.tension ? `${last.tension.systolique}/${last.tension.diastolique}` : "—"}</b>
          {last.tension && last.tension.systolique! >= 140 && (
            <span className="small" style={{ color: "var(--danger)" }}>Élevée : à surveiller avec un médecin</span>
          )}
        </div>
        <div className="card stat">
          <span className="muted small">IMC</span>
          <b>{imc ? imc.toFixed(1) : "—"}</b>
          <span className="muted small">{last.poids ? `${Number(last.poids.poids_kg)} kg` : "poids + taille requis"}</span>
        </div>
        <div className="card stat">
          <span className="muted small">Sommeil</span>
          <b>{last.sommeil ? `${Number(last.sommeil.sommeil_h)} h` : "—"}</b>
          <span className="muted small">Repère adulte : 7 à 9 h</span>
        </div>
        <div className="card stat">
          <span className="muted small">Eau</span>
          <b>{last.eau ? `${Number(last.eau.eau_l)} L` : "—"}</b>
          <span className="muted small">Repère : environ 1,5 à 2 L</span>
        </div>
      </div>

      <form className="card stack" onSubmit={save} style={{ gap: "0.8rem" }}>
        <button type="button" className="header-row" onClick={() => setOpen(!open)} style={{ all: "unset", cursor: "pointer", display: "flex", justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>Nouvelle mesure</h2>
          <span className="muted">{open ? "▲" : "▼"}</span>
        </button>
        {open && (
          <>
            <div>
              <label htmlFor="date">Date</label>
              <input id="date" type="date" value={form.date} max={today()} onChange={set("date")} required />
            </div>
            <div className="grid2">
              <div>
                <label htmlFor="sys">Tension haute</label>
                <input id="sys" inputMode="numeric" placeholder="ex : 120" value={form.systolique} onChange={set("systolique")} />
              </div>
              <div>
                <label htmlFor="dia">Tension basse</label>
                <input id="dia" inputMode="numeric" placeholder="ex : 80" value={form.diastolique} onChange={set("diastolique")} />
              </div>
              <div>
                <label htmlFor="poids">Poids (kg)</label>
                <input id="poids" inputMode="decimal" placeholder="ex : 70" value={form.poids_kg} onChange={set("poids_kg")} />
              </div>
              <div>
                <label htmlFor="taille">Taille (cm)</label>
                <input id="taille" inputMode="decimal" placeholder="ex : 175" value={form.taille_cm} onChange={set("taille_cm")} />
              </div>
              <div>
                <label htmlFor="sommeil">Sommeil (heures)</label>
                <input id="sommeil" inputMode="decimal" placeholder="ex : 7,5" value={form.sommeil_h} onChange={set("sommeil_h")} />
              </div>
              <div>
                <label htmlFor="eau">Eau (litres)</label>
                <input id="eau" inputMode="decimal" placeholder="ex : 1,5" value={form.eau_l} onChange={set("eau_l")} />
              </div>
            </div>
            {msg && <div className={`alert ${msg.type}`}>{msg.text}</div>}
            <button className="btn block" disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </button>
          </>
        )}
      </form>

      <div className="card stack" style={{ gap: "0.75rem" }}>
        <h2 style={{ margin: 0 }}>Évolution</h2>
        <div className="chips">
          {METRICS.map((m) => (
            <button key={m.key} className={`chip ${metric === m.key ? "on" : ""}`} onClick={() => setMetric(m.key)}>
              {m.label}
            </button>
          ))}
        </div>
        {entries.length < 2 ? (
          <p className="muted small" style={{ margin: 0 }}>Ajoute au moins deux mesures pour voir le graphique.</p>
        ) : (
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer>
              <LineChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--muted)" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", background: "var(--surface)" }} />
                {metric === "tension" ? (
                  <>
                    <Line type="monotone" dataKey="systolique" name="Haute" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                    <Line type="monotone" dataKey="diastolique" name="Basse" stroke="var(--accent)" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                  </>
                ) : (
                  <Line
                    type="monotone"
                    dataKey={metric}
                    name={METRICS.find((m) => m.key === metric)!.label}
                    stroke="var(--primary)"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {entries.length > 0 && (
        <div className="card stack" style={{ gap: "0.5rem" }}>
          <h2 style={{ margin: 0 }}>Historique</h2>
          {[...entries].reverse().slice(0, 10).map((e) => (
            <div key={e.id} className="header-row small" style={{ borderTop: "1px solid var(--border)", paddingTop: "0.5rem" }}>
              <span>
                <b>{new Date(e.date).toLocaleDateString("fr-FR")}</b>{" "}
                <span className="muted">
                  {[
                    e.systolique && `${e.systolique}/${e.diastolique}`,
                    e.poids_kg && `${Number(e.poids_kg)} kg`,
                    e.sommeil_h && `${Number(e.sommeil_h)} h`,
                    e.eau_l && `${Number(e.eau_l)} L`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <button className="btn ghost small" onClick={() => remove(e.id)} aria-label="Supprimer">
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="muted small">
        Ces repères sont généraux. Pour toute valeur inhabituelle ou inquiétante, demande l'avis d'un médecin.
      </p>
      </>)}
    </div>
  );
}
