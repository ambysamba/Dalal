# Dalal 🌿

Application de bien-être (web + mobile installable) : chatbot d'écoute, quiz, sons de nature et suivi santé.

**Stack** : Next.js 15 (App Router) · Supabase (auth + PostgreSQL avec RLS) · API Claude · Recharts · PWA · Vercel

## Fonctionnalités

| Écran | Contenu |
|---|---|
| Connexion | Inscription / connexion email + mot de passe (Supabase Auth), consentement à l'inscription |
| Accueil | Salutation, accès rapide, exercice de respiration, numéros d'urgence |
| Parler | Chatbot d'écoute en streaming (Claude), consignes de sécurité, carte d'urgence si détresse détectée. Conversations **non enregistrées** |
| Quiz | Stress, sommeil, humeur — résultats enregistrés et historique |
| Sons | Pluie, mer, vent, oiseaux, rivière, feu de bois — **synthétisés en direct** (Web Audio, aucun fichier, aucun droit d'auteur), mixage, minuteur |
| Suivi | Tension, poids, taille (IMC), sommeil, eau — graphiques d'évolution, historique |

## Mise en route

### 1. Supabase
1. Crée un projet sur [supabase.com](https://supabase.com).
2. **SQL Editor** → colle le contenu de `supabase/schema.sql` → *Run*.
3. **Authentication > URL Configuration** : mets l'URL Vercel dans *Site URL* (après le premier déploiement).
4. **Project Settings > API** : récupère `Project URL` et la clé `anon public`.

### 2. Clé Anthropic
Sur [console.anthropic.com](https://console.anthropic.com) → *API Keys* → crée une clé. Ajoute un peu de crédit.

### 3. En local
```bash
cp .env.example .env.local   # remplis les 3 valeurs
npm install
npm run dev                  # http://localhost:3000
```

### 4. Déploiement Vercel
1. Pousse le code sur GitHub.
2. Sur Vercel : *Add New > Project* → importe le dépôt.
3. Dans *Environment Variables*, ajoute :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (ou `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `ANTHROPIC_API_KEY`
   - (optionnel) `DALAL_MODEL` — par défaut `claude-haiku-5-5`
4. *Deploy*. Chaque `git push` redéploie automatiquement.

### 5. Installer sur téléphone
Ouvre l'URL dans Chrome (Android) → menu → *Installer l'application*. Sur iPhone : Safari → Partager → *Sur l'écran d'accueil*.

## Sécurité et conformité

- **RLS** activé : chaque utilisateur ne lit et n'écrit que ses propres lignes.
- La clé Anthropic reste côté serveur (`/api/chat`), qui vérifie la session avant chaque appel.
- Le chatbot ne pose aucun diagnostic et oriente vers le **SAMU (1515)** en cas de détresse.
- **Données de santé** : au Sénégal, la loi n° 2008-12 encadre les données personnelles, et la CDP (Commission de protection des données personnelles) en assure le contrôle. Les données de santé sont sensibles. Avant un lancement public, vérifie les formalités auprès de la CDP et rédige une politique de confidentialité.

## Structure

```
app/
  login/            connexion / inscription
  (app)/            pages protégées + barre de navigation
    page.tsx        accueil
    chat/ quiz/ sons/ suivi/
  api/chat/         route serveur du chatbot
components/         SoundEngine, BottomNav, CrisisCard…
lib/                clients Supabase, contenu des quiz
supabase/schema.sql tables + RLS + trigger profil
middleware.ts       protection des routes
```
