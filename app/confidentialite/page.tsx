import Link from "next/link";

export const metadata = { title: "Politique de confidentialité — Dalal" };

const MAJ = "18 décembre 2026";
const CONTACT = "devassist@gmail.com";

export default function Confidentialite() {
  return (
    <main className="container" style={{ paddingBottom: "3rem" }}>
      <div className="stack">
        <Link href="/" className="small">← Retour</Link>
        <h1>Politique de confidentialité</h1>
        <p className="muted small">Dernière mise à jour : {MAJ}</p>

        <div className="card stack">
          <h2>1. Qui sommes-nous ?</h2>
          <p>
            Dalal est une application de bien-être éditée au Sénégal. Elle propose un espace d'écoute par intelligence
            artificielle, des quiz de réflexion personnelle, des sons apaisants et un suivi de mesures de santé.
            Dalal n'est pas un service médical et ne remplace pas un professionnel de santé.
          </p>
          <p>Contact pour toute question sur tes données : <a href={`mailto:${CONTACT}`}>{CONTACT}</a></p>
        </div>

        <div className="card stack">
          <h2>2. Données que nous collectons</h2>
          <p><b>Compte :</b> prénom, nom, adresse email et mot de passe (stocké sous forme chiffrée, jamais lisible par nous).</p>
          <p><b>Photo de profil (facultative) :</b> si tu en ajoutes une, elle est réduite sur ton téléphone puis stockée dans un espace privé. Elle n'est visible que par toi. Tu peux la retirer à tout moment depuis ton profil.</p>
          <p><b>Suivi santé :</b> les mesures que tu choisis de saisir — tension artérielle, poids, taille, heures de sommeil, quantité d'eau.</p>
          <p><b>Médicaments :</b> les traitements que tu choisis de noter (nom, dose, mode d'emploi, heures de prise, dates) et les prises que tu coches. Ce sont des données de santé : elles ne sont visibles que par toi. Les rappels « Ajouter au calendrier » créent un fichier qui reste sur ton téléphone.</p>
          <p><b>Quiz :</b> le score de chaque quiz et sa date (pas le détail de tes réponses).</p>
          <p>
            <b>Conversations avec le chatbot :</b> tes messages et les réponses de Dalal sont
            enregistrés sur ton compte pour que tu puisses retrouver ton historique. Toi seul(e) peux les consulter.
            Tu peux supprimer une conversation à tout moment depuis l'onglet « Parler » → « Historique » : elle est alors
            effacée définitivement. Les échanges qui échouent (erreur technique) ne sont pas enregistrés.
          </p>
          <p>
            <b>Dictée vocale et lecture à voix haute :</b> elles utilisent les fonctions vocales de ton téléphone ou de
            ton navigateur. Dalal n'enregistre pas ta voix ; seul le texte obtenu est envoyé au chat. Selon ton appareil,
            la reconnaissance vocale peut être traitée par Google (Android/Chrome) ou Apple (iPhone/Safari).
          </p>
          <p><b>Sons :</b> générés directement sur ton appareil, aucune donnée n'est collectée.</p>
          <p>Nous ne collectons ni ta localisation, ni tes contacts, ni tes autres photos, et nous n'utilisons aucun traceur publicitaire.</p>
        </div>

        <div className="card stack">
          <h2>3. Pourquoi nous les utilisons</h2>
          <p>
            Uniquement pour faire fonctionner l'application : te connecter, afficher ton historique et tes graphiques,
            répondre à tes messages et te permettre de retrouver tes conversations passées. Tes données ne sont <b>jamais vendues</b>, ni utilisées pour de la publicité.
          </p>
          <p>Base légale : ton consentement, donné lors de la création du compte. Tu peux le retirer à tout moment en supprimant ton compte depuis l'onglet « Profil ».</p>
        </div>

        <div className="card stack">
          <h2>4. Qui y a accès</h2>
          <p>Nous faisons appel à des prestataires techniques, qui traitent les données pour notre compte :</p>
          <p>• <b>Supabase</b> — hébergement de la base de données et de l'authentification.</p>
          <p>• <b>Vercel</b> — hébergement de l'application.</p>
          <p>• <b>Anthropic</b> — génération des réponses du chatbot (les messages envoyés ne servent pas à entraîner leurs modèles dans le cadre de l'offre API commerciale).</p>
          <p>Ces prestataires peuvent stocker des données hors du Sénégal. Chaque utilisateur ne peut accéder qu'à ses propres données : un système de contrôle d'accès empêche toute consultation par d'autres comptes.</p>
        </div>

        <div className="card stack">
          <h2>5. Durée de conservation</h2>
          <p>Tes données sont conservées tant que ton compte existe. Tu peux supprimer une mesure ou un médicament depuis l'écran Suivi, et une conversation depuis l'historique du chat, à tout moment. Pour supprimer ton compte et toutes tes données, va dans « Profil » → « Supprimer mon compte » : l'effacement est immédiat et définitif. Tu peux aussi nous écrire à <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
        </div>

        <div className="card stack">
          <h2>6. Tes droits</h2>
          <p>
            Conformément à la loi sénégalaise n° 2008-12 sur la protection des données personnelles, tu disposes d'un droit
            d'accès, de rectification, d'opposition et de suppression de tes données. Pour l'exercer, écris-nous à{" "}
            <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Tu peux aussi saisir la Commission de protection des données
            personnelles (CDP) du Sénégal.
          </p>
        </div>

        <div className="card stack">
          <h2>7. Sécurité et urgences</h2>
          <p>Les échanges sont chiffrés (HTTPS). Malgré nos précautions, aucun système n'est infaillible.</p>
          <p>Dalal ne surveille pas les conversations et ne peut pas intervenir en cas d'urgence. Si tu es en danger, appelle le <a href="tel:1515">SAMU au 1515</a>.</p>
        </div>

        <div className="card stack">
          <h2>8. Mineurs</h2>
          <p>Dalal est destinée aux personnes de 18 ans et plus.</p>
        </div>

        <p className="muted small">Cette politique peut évoluer ; la date de mise à jour en haut de page sera alors modifiée.</p>
      </div>
    </main>
  );
}
