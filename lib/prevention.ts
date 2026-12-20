// Messages de prévention affichés sur la page Sons.
// Conseils généraux de santé publique : ils invitent à consulter, sans donner de diagnostic.
export type Conseil = { emoji: string; titre: string; texte: string };

export const CONSEILS: Conseil[] = [
  {
    emoji: "🎀",
    titre: "Cancer du sein",
    texte:
      "Une boule, une rougeur ou un écoulement au sein ? N'attends pas. Le dépistage précoce sauve des vies : parles-en à un médecin ou une sage-femme.",
  },
  {
    emoji: "🌸",
    titre: "Cancer du col de l'utérus",
    texte:
      "Mesdames, un dépistage régulier permet de repérer les lésions avant qu'elles ne deviennent un cancer. Renseigne-toi dans ton centre de santé.",
  },
  {
    emoji: "👨🏾",
    titre: "Cancer de la prostate",
    texte:
      "Messieurs, à partir de 50 ans (ou plus tôt s'il y a des cas dans la famille), demandez conseil à un médecin sur le dépistage.",
  },
  {
    emoji: "🫁",
    titre: "Tuberculose",
    texte:
      "Tu tousses depuis plus de deux semaines, avec fièvre, sueurs la nuit ou perte de poids ? Fais-toi dépister : la tuberculose se soigne.",
  },
  {
    emoji: "🩸",
    titre: "Hépatites B et C",
    texte:
      "Elles peuvent rester silencieuses pendant des années. Une simple prise de sang suffit pour savoir. Un vaccin protège contre l'hépatite B.",
  },
  {
    emoji: "🍬",
    titre: "Diabète",
    texte:
      "Soif intense, envie fréquente d'uriner, fatigue ? Une mesure du sucre dans le sang (glycémie) est rapide. Fais-la contrôler régulièrement.",
  },
  {
    emoji: "❤️",
    titre: "Tension artérielle",
    texte:
      "L'hypertension ne fait souvent pas mal, mais elle fatigue le cœur. Fais mesurer ta tension régulièrement et note-la dans l'onglet Suivi.",
  },
  {
    emoji: "🎗️",
    titre: "VIH",
    texte:
      "Connaître son statut, c'est se protéger et protéger les autres. Le dépistage est rapide et confidentiel dans les centres de santé.",
  },
];
