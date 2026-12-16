# Équilibre — suivi d'habitudes

Application web (installable sur téléphone) pour suivre au même endroit :

| Domaine | Ce qu'on y fait |
| --- | --- |
| **Habitudes** | habitudes personnalisées (jours de la semaine, 1 à 5 fois par jour), séries 🔥, suivi sur 4 semaines, archivage |
| **Sport** | séances (activité, durée, intensité, distance), objectif quotidien et hebdomadaire, historique, poids |
| **Alimentation** | repas (petit-déj, déjeuner, dîner, collation), ressenti sain / équilibré / plaisir, calories facultatives, fruits & légumes |
| **Hydratation** | verres en un geste, objectif quotidien, historique des prises, jours d'affilée |
| **Sommeil** | coucher, réveil, qualité, moyenne, régularité, dette de sommeil |
| **Humeur & journal** | humeur du jour, note libre enregistrée automatiquement, historique |
| **Objectifs** | objectifs mesurables (cible, unité, échéance), progression, objectifs atteints |
| **Argent** | dépenses et revenus par catégorie, budget mensuel, reste à dépenser, dépenses par jour |
| **Projets** | projets avec statut, échéance et liste de tâches |

## Les widgets

L'accueil est un tableau de bord fait de **widgets** : chacun permet d'agir sans quitter l'accueil
(boire un verre, cocher une habitude, ajouter une séance ou une dépense, avancer un objectif, cocher la
prochaine tâche d'un projet…). Le bouton **Personnaliser** permet de les réordonner et d'en masquer.

En haut, la **roue du jour** résume les 5 domaines quotidiens (habitudes, eau, sport, sommeil,
alimentation) : chaque pétale se remplit à mesure que l'objectif est atteint, et le centre donne le score du jour.

Les flèches ‹ › autour de la date permettent de remplir un jour passé (ex. noter la séance d'hier).

## Utiliser l'application

### En local

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # version de production dans dist/
```

### En ligne avec GitHub Pages (gratuit)

1. Fusionner le code sur la branche `main`.
2. Dans le dépôt GitHub : **Settings → Pages → Source : GitHub Actions**.
3. Le workflow `.github/workflows/deploy.yml` publie l'app à chaque push sur `main`
   (adresse du type `https://<utilisateur>.github.io/<dépôt>/`).

### L'installer sur son téléphone

Ouvrir l'adresse de l'app dans le navigateur du téléphone, puis :

- **iPhone (Safari)** : bouton Partager → « Sur l'écran d'accueil » ;
- **Android (Chrome)** : menu ⋮ → « Installer l'application ».

L'app s'ouvre alors en plein écran comme une application et fonctionne **hors connexion**.
Un appui long sur son icône (Android) propose des raccourcis : boire un verre, mes habitudes, ajouter une dépense.

## Données et vie privée

- Toutes les données restent **dans le navigateur de l'appareil** (`localStorage`) : aucun compte, aucun serveur.
- Quand l'app est ouverte comme **artefact Claude**, elle se synchronise en plus dans l'espace privé de
  l'utilisateur (`data/users/<id>/…`), ce qui permet de retrouver ses données sur téléphone et ordinateur.
- **Réglages → Mes données** : télécharger / copier une sauvegarde JSON, l'importer sur un autre appareil,
  charger des données d'exemple pour découvrir l'app, ou tout effacer (chaque action peut être annulée juste après).

## Structure du code

```
src/
  lib/          modèle de données, stockage + synchro, dates, formats, libellés, exemple
  components/   éléments d'interface (anneau, barres, feuilles, formulaires, roue du jour)
  widgets/      les widgets de l'accueil
  pages/        une page par domaine + réglages
  App.tsx       navigation (barre latérale sur ordinateur, onglets + bouton « + » sur mobile)
public/         manifeste PWA, service worker, icônes
```

Stack : React 18, TypeScript, Vite, icônes Lucide, polices Inter et Outfit (embarquées, donc disponibles hors ligne).

Les couleurs des domaines viennent d'une palette vérifiée pour le daltonisme : les pétales voisins de la roue
restent distinguables, et chaque couleur est toujours accompagnée d'un libellé.

Pour régénérer les icônes : `node scripts/make-icons.mjs` (nécessite Playwright).
