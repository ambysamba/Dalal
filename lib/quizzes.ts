export type Quiz = {
  id: string;
  titre: string;
  emoji: string;
  intro: string;
  questions: { q: string; options: { t: string; s: number }[] }[];
  resultats: { max: number; titre: string; conseil: string }[]; // seuils en % du score max
};

const FREQ = [
  { t: "Jamais", s: 0 },
  { t: "Parfois", s: 1 },
  { t: "Souvent", s: 2 },
  { t: "Presque tout le temps", s: 3 },
];

// Questions formulées positivement : le score est inversé
const POSITIF = FREQ.map((o) => ({ t: o.t, s: 3 - o.s }));

export const QUIZZES: Quiz[] = [
  {
    id: "stress",
    titre: "Mon niveau de stress",
    emoji: "🌡️",
    intro: "Pense aux deux dernières semaines.",
    questions: [
      { q: "Je me suis senti(e) dépassé(e) par ce que j'avais à faire.", options: FREQ },
      { q: "J'ai eu du mal à me détendre, même pendant mon temps libre.", options: FREQ },
      { q: "Je me suis senti(e) irritable ou à fleur de peau.", options: FREQ },
      { q: "J'ai ressenti des tensions physiques (mâchoire, épaules, maux de tête, ventre).", options: FREQ },
      { q: "Mes pensées tournaient en boucle et m'empêchaient de me concentrer.", options: FREQ },
      { q: "J'ai eu l'impression de ne pas avoir de contrôle sur ma vie.", options: FREQ },
    ],
    resultats: [
      { max: 33, titre: "Stress faible", conseil: "Tu sembles bien gérer en ce moment. Continue ce qui te fait du bien : sommeil régulier, moments de pause, activité physique." },
      { max: 66, titre: "Stress modéré", conseil: "Ton corps et ton esprit envoient quelques signaux. Essaie la respiration 4-7-8, des pauses courtes dans la journée, et parle de ce qui te pèse à quelqu'un de confiance." },
      { max: 100, titre: "Stress élevé", conseil: "Tu portes beaucoup en ce moment. Ne reste pas seul(e) avec ça : en parler à un médecin ou à un psychologue peut vraiment aider. Tu peux aussi commencer par en discuter dans l'onglet « Parler »." },
    ],
  },
  {
    id: "sommeil",
    titre: "Mon sommeil",
    emoji: "🌙",
    intro: "Pense au dernier mois.",
    questions: [
      { q: "J'ai du mal à m'endormir (plus de 30 minutes).", options: FREQ },
      { q: "Je me réveille la nuit et j'ai du mal à me rendormir.", options: FREQ },
      { q: "Je me sens fatigué(e) au réveil.", options: FREQ },
      { q: "J'utilise mon téléphone au lit juste avant de dormir.", options: FREQ },
      { q: "Mes heures de coucher changent beaucoup d'un jour à l'autre.", options: FREQ },
    ],
    resultats: [
      { max: 33, titre: "Bon sommeil", conseil: "Ton sommeil a l'air réparateur. Garde des horaires réguliers, c'est la clé." },
      { max: 66, titre: "Sommeil fragile", conseil: "Quelques habitudes peuvent aider : écran éteint 30 minutes avant de dormir, chambre fraîche et sombre, pas de café après 15h. Les sons de pluie ou de mer peuvent t'aider à t'endormir." },
      { max: 100, titre: "Sommeil perturbé", conseil: "Un sommeil perturbé sur la durée mérite d'en parler à un médecin. En attendant, essaie un rituel calme le soir et des horaires fixes, même le week-end." },
    ],
  },
  {
    id: "humeur",
    titre: "Mon humeur",
    emoji: "☀️",
    intro: "Pense à la dernière semaine.",
    questions: [
      { q: "J'ai pris du plaisir à faire des choses que j'aime.", options: POSITIF },
      { q: "Je me suis senti(e) triste ou découragé(e).", options: FREQ },
      { q: "J'ai eu envie de m'isoler des autres.", options: FREQ },
      { q: "J'ai eu de l'énergie pour mes activités du quotidien.", options: POSITIF },
      { q: "J'ai été dur(e) avec moi-même.", options: FREQ },
    ],
    resultats: [
      { max: 33, titre: "Humeur plutôt stable", conseil: "Belle semaine dans l'ensemble. Note ce qui t'a fait du bien pour y revenir les jours plus difficiles." },
      { max: 66, titre: "Humeur en baisse", conseil: "Ça arrive à tout le monde. Fais une petite chose agréable chaque jour, bouge un peu, et garde le contact avec tes proches." },
      { max: 100, titre: "Humeur basse", conseil: "Si cette tristesse dure plus de deux semaines, parles-en à un professionnel de santé : ce n'est pas une faiblesse, c'est prendre soin de toi. Et si tu as des idées noires, appelle le 1515." },
    ],
  },
];
