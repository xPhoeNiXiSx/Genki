# Genki

**En ligne :** https://genki-eight.vercel.app

Application personnelle de sport : métronome de course, bibliothèque
d'exercices, programmes à timers enchaînés, mode séance et suivi. Les
spécifications sont dans le doc « Spécifications – Genki (web / PWA) ».

**L'application entière est privée.** Toute route autre que la page de
connexion redirige vers celle-ci tant que la session n'est pas ouverte. La
fermeture se fait dans `proxy.ts`, pour qu'une route ajoutée plus tard soit
fermée par défaut. La connexion est freinée au-delà de 5 mots de passe faux en
15 minutes depuis une même adresse (`lib/throttle.ts`).

Installée sur l'écran d'accueil de l'iPhone (Safari → Partager → Sur l'écran
d'accueil), elle s'ouvre en plein écran grâce au manifeste (`app/manifest.ts`).

## Design

Maquettes et direction graphique sur Figma (équipe TomaGrafik) :
https://www.figma.com/file/i3UlHOZ4pjOneQwEP7uqxs?node-id=1:129

Direction retenue : proposition 4, « Soleil × Piste » (page « 4 · Écrans » du
fichier Figma de propositions, équipe A5SYS) :
https://www.figma.com/design/cgqGjiQR8rAWOPNQ7aBbbw

## Stack

- **Next.js 16** (App Router) + React 19 + TypeScript
- **Postgres** (Neon), schéma dans `lib/schema.ts`, appliqué depuis
  l'application (Mon compte → Appliquer les migrations)

## Configuration Vercel

Variables d'environnement à poser (Settings → Environment Variables) :

- `DATABASE_URL` — chaîne de connexion Neon
- `APP_PASSWORD` — le mot de passe de connexion
- `AUTH_SECRET` — une longue chaîne aléatoire, qui signe la session

Import des sorties : facultatif, via [intervals.icu](https://intervals.icu)
(gratuit, relié à Garmin Connect). L'ID athlète et la clé API
(intervals.icu → Settings → Developer Settings) se saisissent dans Réglages ;
aucune variable Vercel n'est nécessaire. Les séances se valident à la main :
pour une séance de course, les sorties Garmin des jours autour sont proposées
et remplissent durée, km et D+ ; le renfo se valide sans Garmin.

Envoi à la montre : une sortie du plan peut partir dans le calendrier
intervals.icu, en entraînement structuré (allures en min/km). intervals.icu
la transmet à Garmin Connect si l'envoi des entraînements prévus est coché
dans ses réglages Garmin.

## Développement

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de production
npm run typecheck  # tsc --noEmit
npm test           # couche données, sur un Postgres en mémoire (PGlite)
```
