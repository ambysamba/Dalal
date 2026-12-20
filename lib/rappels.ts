"use client";
// Rappels de prise de médicaments
// 1) Fichier calendrier (.ics) : alarmes natives du téléphone, fiables même app fermée.
// 2) Notifications dans l'app : quand Dalal est ouverte (ou installée en appli sur Android).

export type Medicament = {
  id: string;
  nom: string;
  dosage: string | null;
  mode_emploi: string | null;
  heures: string[];
  date_debut: string; // YYYY-MM-DD
  date_fin: string | null;
  rappels: boolean;
};

const pad = (n: number) => String(n).padStart(2, "0");
export const aujourdhui = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Dakar" });

export function estActif(m: Medicament, jour = aujourdhui()) {
  return m.date_debut <= jour && (!m.date_fin || m.date_fin >= jour);
}

export function progression(m: Medicament, jour = aujourdhui()) {
  if (!m.date_fin) return null;
  const d = (s: string) => new Date(s + "T00:00:00Z").getTime();
  const total = Math.round((d(m.date_fin) - d(m.date_debut)) / 86400000) + 1;
  const fait = Math.min(total, Math.max(0, Math.round((d(jour) - d(m.date_debut)) / 86400000) + 1));
  return { jour: fait, total };
}

function echapper(t: string) {
  return t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

/** Génère un fichier .ics : un évènement récurrent par heure de prise, avec alarme. */
export function fichierCalendrier(m: Medicament): string {
  const debut = m.date_debut.replace(/-/g, "");
  const fin = m.date_fin ? m.date_fin.replace(/-/g, "") : null;
  const maintenant = new Date();
  const stamp = `${maintenant.getUTCFullYear()}${pad(maintenant.getUTCMonth() + 1)}${pad(maintenant.getUTCDate())}T${pad(maintenant.getUTCHours())}${pad(maintenant.getUTCMinutes())}00Z`;
  const titre = `💊 ${m.nom}${m.dosage ? " — " + m.dosage : ""}`;
  const desc = [m.dosage && `Dose : ${m.dosage}`, m.mode_emploi && `Mode d'emploi : ${m.mode_emploi}`, "Rappel créé avec Dalal."]
    .filter(Boolean)
    .join("\n");
  const lignes = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Dalal//Rappels medicaments//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  m.heures.forEach((h, i) => {
    const [hh, mm] = h.split(":");
    lignes.push(
      "BEGIN:VEVENT",
      `UID:${m.id}-${i}@dalal`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${debut}T${hh}${mm}00`,
      `DURATION:PT10M`,
      fin ? `RRULE:FREQ=DAILY;UNTIL=${fin}T235959` : "RRULE:FREQ=DAILY",
      `SUMMARY:${echapper(titre)}`,
      `DESCRIPTION:${echapper(desc)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${echapper("Heure de prendre : " + m.nom)}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT"
    );
  });
  lignes.push("END:VCALENDAR");
  return lignes.join("\r\n");
}

export function telechargerCalendrier(m: Medicament) {
  const blob = new Blob([fichierCalendrier(m)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rappel-${m.nom.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "medicament"}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function demanderNotifications(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  return (await Notification.requestPermission()) === "granted";
}

export async function notifier(titre: string, corps: string) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(titre, { body: corps, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", tag: titre });
    else new Notification(titre, { body: corps, icon: "/icons/icon-192.png" });
  } catch {}
}

/** Programme les notifications des prises restantes aujourd'hui (tant que l'app est ouverte). */
export function programmerRappels(meds: Medicament[], dejaPris: Set<string>): () => void {
  const timers: number[] = [];
  const jour = aujourdhui();
  const now = new Date();
  meds.filter((m) => m.rappels && estActif(m, jour)).forEach((m) => {
    m.heures.forEach((h) => {
      if (dejaPris.has(`${m.id}|${h}`)) return;
      const [hh, mm] = h.split(":").map(Number);
      const cible = new Date(now);
      cible.setHours(hh, mm, 0, 0);
      const delai = cible.getTime() - now.getTime();
      if (delai > 0 && delai < 24 * 3600 * 1000) {
        timers.push(
          window.setTimeout(
            () => notifier(`💊 ${m.nom}`, `C'est l'heure de ta prise${m.dosage ? " : " + m.dosage : ""}.${m.mode_emploi ? " " + m.mode_emploi : ""}`),
            delai
          )
        );
      }
    });
  });
  return () => timers.forEach(clearTimeout);
}
