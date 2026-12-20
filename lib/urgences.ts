// Numéros vérifiés le 19/12/2026 en recoupant au moins deux sources
// (Ambassade de France, Ambassade d'Allemagne, Ministère de la Santé, annuaires SenPages / BCEAO).
// À revérifier régulièrement : un numéro peut changer.
export const VERIFIE_LE = "19 décembre 2026";

export type Lieu = {
  nom: string;
  tel: string[]; // format affichable "33 839 50 50"
  adresse?: string;
  info: string;
  zone: string;
};

export const NUMEROS_NATIONAUX = [
  { nom: "SAMU national", tel: "1515", info: "Urgence vitale, gratuit, 24h/24" },
  { nom: "Pompiers", tel: "18", info: "Accident, incendie, secours" },
  { nom: "Police", tel: "17", info: "Danger, violence" },
];

export const HOPITAUX: Lieu[] = [
  {
    nom: "Hôpital Principal de Dakar",
    tel: ["33 839 50 50"],
    adresse: "1, avenue Nelson Mandela, Plateau",
    info: "Urgences 24h/24 · service de psychiatrie",
    zone: "Dakar Plateau",
  },
  {
    nom: "CHNU de Fann",
    tel: ["33 869 18 18"],
    adresse: "Avenue Cheikh Anta Diop, Fann",
    info: "Service d'accueil des urgences 24h/24 · clinique psychiatrique Moussa Diop",
    zone: "Fann",
  },
  {
    nom: "Hôpital Abass Ndao",
    tel: ["33 849 78 00"],
    adresse: "Avenue Cheikh Anta Diop",
    info: "Ouvert 24h/24, 7j/7",
    zone: "Gueule Tapée",
  },
  {
    nom: "Centre Hospitalier National Psychiatrique de Thiaroye",
    tel: ["33 834 01 58", "33 834 05 60"],
    adresse: "Km 18, route de Rufisque, Thiaroye",
    info: "Urgences en santé mentale",
    zone: "Pikine",
  },
];

export const CLINIQUES: Lieu[] = [
  {
    nom: "SOS Médecin Sénégal",
    tel: ["33 889 15 15"],
    adresse: "Rue 64, Baie de Soumbédioune",
    info: "Médecin à domicile et ambulances, 24h/24, 7j/7",
    zone: "Gueule Tapée",
  },
  {
    nom: "Clinique du Cap",
    tel: ["33 889 02 02"],
    adresse: "Avenue Pasteur, Plateau",
    info: "Salle de soins 24h/24",
    zone: "Dakar Plateau",
  },
  {
    nom: "Clinique Casahous",
    tel: ["33 889 72 00"],
    adresse: "5, rue de Thiong, Plateau",
    info: "Ouverte 24h/24",
    zone: "Dakar Plateau",
  },
  {
    nom: "Clinique Pasteur",
    tel: ["33 849 28 10"],
    adresse: "50, rue Carnot, Plateau",
    info: "Ouverte 24h/24, toutes spécialités",
    zone: "Dakar Plateau",
  },
  {
    nom: "Urgences Cardio",
    tel: ["33 824 84 00"],
    adresse: "Mermoz",
    info: "Urgences cardiologiques 24h/24, 7j/7",
    zone: "Mermoz",
  },
  {
    nom: "SUMA Assistance",
    tel: ["33 824 24 18"],
    adresse: "Km 5, av. Cheikh Anta Diop × av. des Ambassadeurs, Fann",
    info: "Assistance médicale et évacuations 24h/24",
    zone: "Fann",
  },
];

// Pharmacies signalées ouvertes 24h/24, 7j/7 par au moins deux annuaires (Pharmanuit, Pikabou, Dimomed, Google Maps).
// Les gardes tournent chaque semaine : toujours appeler avant de se déplacer.
export const PHARMACIES: Lieu[] = [
  { nom: "Pharmacie Cheikh Ahmadou Bamba", tel: ["33 848 35 75"], adresse: "95, avenue Place 116 (rue Mangin), Plateau", info: "Ouverte 24h/24, 7j/7", zone: "Plateau" },
  { nom: "Pharmacie Anna Kadet", tel: ["33 849 50 90"], adresse: "Route de la Corniche Est, face à l'hôpital Le Dantec, Plateau", info: "Ouverte 24h/24, 7j/7", zone: "Plateau" },
  { nom: "Pharmacie Aimé Césaire", tel: ["33 825 44 23"], adresse: "Rue FN 20, Fann", info: "Ouverte 24h/24, 7j/7", zone: "Fann" },
  { nom: "Pharmacie Demba Koïta", tel: ["33 825 79 79"], adresse: "Immeuble Helysée, 1 rue MZ 83, Mermoz", info: "Ouverte 24h/24, 7j/7", zone: "Mermoz" },
  { nom: "Pharmacie de l'Emmanuel", tel: ["33 864 44 03"], adresse: "Rue GD 26, Grand Dakar", info: "Ouverte 24h/24, 7j/7", zone: "Grand Dakar" },
  { nom: "Pharmacie de la Renaissance", tel: ["33 860 24 82"], adresse: "Avenue Cheikh Anta Diop, vers la mairie, Ouakam", info: "Ouverte 24h/24, 7j/7", zone: "Ouakam" },
  { nom: "Pharmacie des Mamelles", tel: ["33 820 56 65"], adresse: "Rond-point des Mamelles, Ouakam", info: "Ouverte 24h/24, 7j/7", zone: "Ouakam" },
];

export const telHref = (t: string) => "tel:" + (t.length <= 4 ? t : "+221" + t.replace(/\s/g, ""));
