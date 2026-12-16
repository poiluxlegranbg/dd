# Équilibre — suivi d'habitudes

Application web (installable sur téléphone) pour suivre au même endroit :

| Domaine | Ce qu'on y fait |
| --- | --- |
| **Habitudes** | habitudes personnalisées (jours de la semaine, 1 à 5 fois par jour), séries 🔥, suivi sur 4 semaines, archivage |
| **Sport** | programme de la semaine (une séance ou repos par jour, dont une séance exemple full body), séances avec muscles ciblés et exercices (séries × répétitions), mannequin animé, séance faite / manquée, exercices à cocher, assiduité, muscles travaillés, activités libres, poids |
| **Alimentation** | calories, protéines, glucides et lipides par rapport aux objectifs (jauges flamme, pilon, bonbon et bouteille d'huile qui se remplissent), repères par repas (petit-déj, midi, goûter, dîner), repas enregistrés (pré-écrits avec leurs apports) ajoutés en un geste, kcal estimées depuis les macros |
| **Hydratation** | grande goutte qui se remplit, gourde (1 L) et verre (400 ml) en un geste, historique des prises, jours d'affilée |
| **Sommeil** | frise de 20 h à 13 h avec les dates de la veille et du matin : on glisse la lune (coucher) et le soleil (lever), puis on confirme avec « Ajouter ma nuit » ; heures dormies, qualité mauvais / moyen / bon, régularité, dette de sommeil |
| **Ma journée** | une page de carnet pour décrire sa journée, validée avec « Ajouter ma note » (brouillon gardé en attendant), éphéméride, résumé du jour en icônes (eau, sommeil, sport, repas, habitudes), jours écrits de la semaine et série en cours, historique des journées |
| **Objectifs** | objectifs mesurables (cible, unité, échéance), icône et couleur par domaine, parcours avec repères 25 / 50 / 75 % jusqu'au drapeau, compte à rebours J-n, trophées et confettis quand l'objectif est atteint |
| **Argent** | courbe d'évolution du capital, focus du mois (gagné, dépensé par catégorie, part mise de côté), taux d'épargne (tirelire), dépenses fixes et variables, comparaison avec le mois dernier à la même date, donut des dépenses par catégorie (une icône et une couleur par catégorie), budget mensuel, opérations |
| **Projets** | projets avec statut, échéance et liste de tâches ; une couleur par projet, anneau d'avancement, une brique par tâche, prochaine tâche à cocher d'un geste |

## Les widgets

L'accueil est un tableau de bord fait de **widgets** : chacun permet d'agir sans quitter l'accueil
(remplir la goutte, placer sa nuit sur la frise, valider la séance du jour, ajouter un repas ou une dépense,
avancer un objectif, cocher la prochaine tâche d'un projet…). Le bouton **Personnaliser** permet de les
réordonner et d'en masquer.

Le widget **Sport** a deux affichages : **Jour** (nom de la séance, exercices à faire et mannequin avec les
muscles ciblés) et **Semaine** (un mannequin par jour : coloré, musclé et bras levés si la séance a été faite,
mains sur les hanches si elle est à faire, maigre, gris et avachi si elle a été manquée, endormi les jours de repos).

## Le style

Cartes en **verre translucide** façon iPhone posées sur un **fond coloré animé**, au choix (bouton palette de
l'accueil ou Réglages → Apparence) : **Aurore** (violet, bleu, rose), **Lagon** (turquoise, bleu),
**Coucher de soleil** (orange, corail, rose), **Minuit** (bleu nuit) ou **Selon l'heure** (le fond change au fil
de la journée). Chaque fond existe en clair et en sombre ; l'animation peut être coupée, et elle l'est
automatiquement si le système demande de réduire les animations.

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
  components/   éléments d'interface (anneau, barres, courbe, goutte d'eau, frise du sommeil,
                mannequin musculaire, jauges repas, tirelire, donut, carnet, parcours d'objectif,
                anneau de projet, confettis, fond animé, feuilles, formulaires, roue du jour)
  widgets/      les widgets de l'accueil
  pages/        une page par domaine + réglages
  App.tsx       navigation (barre latérale sur ordinateur, onglets + bouton « + » sur mobile)
public/         manifeste PWA, service worker, icônes
```

Stack : React 18, TypeScript, Vite, icônes Lucide. Sur iPhone et Mac l'app utilise les polices du système
(SF Pro, SF Rounded) ; ailleurs Inter et Outfit, embarquées donc disponibles hors ligne.

Les couleurs des domaines viennent d'une palette vérifiée pour le daltonisme : les pétales voisins de la roue
restent distinguables, et chaque couleur est toujours accompagnée d'un libellé.

Pour régénérer les icônes : `node scripts/make-icons.mjs` (nécessite Playwright).
