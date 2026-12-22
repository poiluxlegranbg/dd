# Prompts Gemini : les visuels de l'appli Équilibre

## Comment s'en servir

1. Ouvre Gemini (gemini.google.com), de préférence avec le modèle le plus puissant (« Pro »). C'est lui qui écrit le mieux du code SVG.
2. Ouvre **une nouvelle conversation par partie** (A, B, C…). Colle d'abord le **bloc commun**, puis les prompts de la partie, un par un.
3. Gemini doit répondre avec du **code SVG**, dans un bloc de code pour chaque fichier. Garde ses réponses en entier, ou enregistre chaque bloc dans un fichier `.svg` qui porte le nom demandé.
4. Renvoie-moi le tout avec le **numéro du prompt** (V01, V02…). Je l'intègre dans l'appli : je branche les animations, les couleurs des rangs, le remplissage, etc.

Pourquoi du SVG et pas des images : l'appli dessine tout en vectoriel. Ça reste net à toutes les tailles, léger, utilisable hors ligne, et surtout **animable** (le mannequin bouge, l'eau monte, les poissons nagent). C'est pour ça que chaque prompt donne des dimensions, des points d'ancrage et des noms de groupes précis : sans eux, je ne pourrai pas réutiliser les dessins.

Si tu veux juste une **image d'inspiration** (pour me montrer un style), ajoute à la fin d'un prompt : « Génère aussi une image de rendu (PNG) de ce que tu as dessiné. »

---

## Bloc commun (à coller au début de chaque conversation)

```text
Tu es illustrateur et intégrateur SVG. Tu vas dessiner des éléments pour une application mobile française de suivi du quotidien appelée « Équilibre » (habitudes, sport et musculation, hydratation, sommeil, alimentation, argent, objectifs, projets, journal). Le style de l'appli : moderne, joyeux, très coloré, animé, avec des panneaux en verre dépoli (« liquid glass »), des formes arrondies et des dégradés doux.

STYLE GRAPHIQUE
- Illustration plate moderne, avec des dégradés doux, de petits reflets lumineux et un contour légèrement plus foncé que le remplissage. Formes rondes et amicales, élégant et pas enfantin. Style des belles applis de bien-être et de sport.
- Ne copie aucun personnage ni décor d'un jeu, d'un dessin animé ou d'une marque existante.
- Palette de l'appli : sport #f47230 (orange), eau #257de0 (bleu), sommeil #6a4ce2 (violet), habitudes #ee7fac (rose), alimentation #008a17 (vert), objectifs #f2a600 (or), argent #00b894 (vert menthe), projets #ec4647 (rouge corail), journal #b8691d (brun doré).
- Couleurs des rangs (de E à SSS) : E #8b97ad, D #22a861, C #2a86f0, B #7a56ff, A #ff8414, S #ef3b3b, SS #e0258f, SSS #f0a800.

RÈGLES TECHNIQUES (très importantes, le code sera repris tel quel)
1. Réponds uniquement avec du code SVG valide, dans un bloc de code par fichier, avec le nom du fichier juste au-dessus.
2. Respecte exactement le viewBox, les dimensions et les points d'ancrage donnés. Fond transparent sauf demande contraire.
3. Pas d'image intégrée (png/jpg/base64), pas de lien externe, pas de script, pas de police, pas de balise <text> sauf si on te le demande.
4. Mets les dégradés dans <defs>, avec des id préfixés par le numéro du prompt (par exemple « v05-ciel »), pour éviter les doublons.
5. Donne aux groupes (<g>) et aux formes les id et class demandés : ils servent à animer et à colorer l'élément par le code. Ne fusionne pas ces groupes, et garde chaque pièce animable séparée.
6. Code léger : moins de 30 Ko par fichier, peu de filtres (un flou léger au maximum), pas de masques compliqués. Coordonnées arrondies à 1 décimale.
7. Quand une zone doit se « remplir » (eau, jauge), fournis à la fois le contour (id="outline") et une forme intérieure fermée (id="inside") qui me servira de zone de découpe. Ne dessine pas le liquide.
8. Après le code, ajoute une ou deux lignes qui expliquent ce que tu as dessiné et où sont les points d'ancrage.
```

---

## A. Les mannequins

### V01 : mannequin articulé, vue de profil (pièces détachées)

```text
V01 — Dessine les pièces détachées d'un mannequin sportif articulé, vu de PROFIL, tourné vers la droite (+x = devant). Le code place et fait tourner chaque pièce pour créer les mouvements (pompes, squats, tractions…). Chaque pièce a donc SON PROPRE repère, avec l'origine à l'articulation du haut.

Personnage : athlète musclé et sympathique, peau gris-lavande très clair (#e6e2f0, ombré #c1bad6), short bleu nuit (#34385a), chaussures blanches à semelle gris-bleu, bandeau orange sur le front, cheveux courts brun-violet foncé. Les muscles sont des formes séparées : le code les colorie en orange vif quand ils travaillent.

Pièces, chacune dans un <g id="..."> centré sur son articulation (unités = celles du repère, 1 unité ≈ 2 cm) :
- "thigh" (cuisse) : origine à la hanche (0,0), le segment descend le long de +y jusqu'au genou en (0,20). Largeur environ 9,4 (x de -4,7 à +4,4). Contient : la peau (class="skin"), le muscle "quad" (devant, x>0, id="m-quad"), le muscle "ham" (ischios, derrière, id="m-ham"), et le haut du short (class="shorts") qui couvre y de -3 à 8.
- "shin" (jambe) : origine au genou, jusqu'à la cheville en (0,19). Largeur environ 6,6. Contient : la peau, un rond de genou de rayon 3,2 en (0,0), et le mollet (derrière, x<0, id="m-calf").
- "foot" (pied) : origine à la cheville, la chaussure s'étend vers +y sur 6,4 unités (l'orteil est au bout). Contient la chaussure (class="shoe"), la semelle (class="sole"), un lacet.
- "upper" (bras) : origine à l'épaule, jusqu'au coude en (0,14,5). Largeur environ 7. Contient : la peau, le biceps (devant, id="m-biceps"), le triceps (derrière, id="m-triceps"), l'épaule/deltoïde (id="m-delt") qui déborde un peu au-dessus de l'origine.
- "fore" (avant-bras + main) : origine au coude, la main est au bout en (0,13,6). Largeur environ 5,6. Contient : la peau, un rond de coude, le muscle de l'avant-bras (id="m-fore"), la main (ellipse de 2,3 × 2,7 en (0,13,6)).
- "torso" (tronc) : origine aux hanches (0,0), le cou est en (0,-27) : le tronc monte vers -y. +x = la poitrine (devant), -x = le dos. Largeur environ 12 (x de -6 à +5,5). Contient : la peau du tronc, le cou (de y=-25 à -32), et les muscles pectoraux (id="m-pecs", devant en haut), abdos (id="m-abs", en tablette, devant), obliques (id="m-obl", sur le côté), grand dorsal (id="m-dos", dos en haut), lombaires (id="m-lomb", dos en bas), trapèzes (id="m-trap", entre le cou et l'épaule), fessiers (id="m-fess", à l'arrière des hanches). Ajoute le bas du short (class="shorts") de y=-4,6 à 5,6 avec une ceinture (class="belt").
- "head" (tête) : origine au centre de la tête, +x = le visage. Rayon environ 6,5. Contient : la tête (class="skin"), l'oreille, les cheveux (class="hair"), le bandeau (class="band") avec son nœud qui flotte derrière, l'œil (un point) et un petit sourire (class="face").

Fichier attendu : « v01-mannequin-profil.svg », viewBox="-20 -40 40 80", avec les 7 groupes posés côte à côte (translate) pour que je les voie, chacun avec son origine bien à son articulation. Ajoute un commentaire SVG au-dessus de chaque groupe avec son origine et sa longueur.
```

### V02 : mannequin articulé, vue de face (pièces détachées)

```text
V02 — Même mannequin que V01 (même style, mêmes couleurs, mêmes noms de groupes et de muscles), mais vu de FACE, pour les exercices vus de face (élévations latérales, squat de face…).

Différences avec la vue de profil :
- "torso" de face : origine au milieu des hanches (0,0), cou en (0,-27). Largeur aux épaules environ 22 (x de -11 à +11). Dessine seulement la moitié gauche (x ≤ 0) : le code la recopie en miroir. Muscles : pectoraux, abdos (3 carrés), obliques, trapèzes, et le short sur les hanches.
- "thigh" de face : muscle du quadriceps centré (id="m-quad"), short en haut.
- "shin" de face : deux petits muscles de mollet visibles sur les côtés (id="m-calf"), et la chaussure vue de face directement en bas de la jambe (de y=17,8 à 23,6).
- "upper" de face : biceps centré (id="m-biceps") et deltoïde (id="m-delt").
- "fore" de face : muscle de l'avant-bras centré, et la main.
- "head" de face : visage de face, deux yeux, sourire, oreilles des deux côtés, cheveux, bandeau.

Fichier : « v02-mannequin-face.svg », viewBox="-30 -40 60 80", pièces posées côte à côte comme pour V01.
```

### V03 : l'avatar musclé du tableau de bord (face et dos)

```text
V03 — Dessine l'avatar en pied qui montre les muscles travaillés sur le tableau de bord, en DEUX vues : face et dos. Le personnage est le même athlète que V01 (peau gris-lavande très clair, short bleu nuit, chaussures blanches, bandeau orange), plus « héroïque » et plus musclé, debout, bras légèrement écartés du corps.

Chaque vue a son propre viewBox="0 0 100 162". Le personnage est centré sur x=50, les pieds touchent y=156, et le haut de la tête est vers y=4.
Points d'ancrage (le code fait tourner les membres autour d'eux pour changer de pose : bras fléchis façon « muscles », bras le long du corps, avachi…) :
- épaules : (34,4 ; 36) et (65,6 ; 36) ;
- coudes : 23 unités sous l'épaule ;
- hanches : (43,4 ; 86) et (56,6 ; 86) ;
- genoux : environ 34 unités sous la hanche ;
- centre de la tête : (50 ; 15).

Structure à respecter : <g id="torse">, <g id="tete">, <g id="bras-g"> (qui contient <g id="avant-bras-g">), <g id="bras-d"> (qui contient <g id="avant-bras-d">), <g id="jambe-g"> (qui contient <g id="mollet-g">), <g id="jambe-d"> (qui contient <g id="mollet-d">). Chaque groupe de membre doit tourner proprement autour de son articulation.

Les 14 muscles doivent être des formes SÉPARÉES (une forme par muscle et par côté), avec class="muscle" et un attribut data-m qui prend l'une de ces valeurs : pecs, epaules, biceps, triceps, avant-bras, abdos, obliques, dos, trapezes, lombaires, fessiers, quadriceps, ischios, mollets. Vue de face : pecs, épaules, biceps, avant-bras, abdos, obliques, quadriceps, mollets. Vue de dos : trapèzes, dos, triceps, lombaires, fessiers, ischios, mollets, épaules. Mets-les en gris-lavande neutre (#d9d4e6) : le code les colorie.

Fichiers : « v03-avatar-face.svg » et « v03-avatar-dos.svg ».
```

---

## B. Le matériel de sport

### V04 : le matériel des exercices

```text
V04 — Dessine le matériel de musculation utilisé par le mannequin de V01, vu de profil (ou de face pour les haltères), dans un SEUL fichier « v04-materiel.svg » qui contient un <symbol> par objet, avec l'id et le viewBox indiqués. Repère commun : le sol est à y=94. Le mannequin debout mesure environ 80 unités (sa tête est vers y=14), donc 1 unité ≈ 2 cm.

Style : métal gris-bleu brillant (#c9cedd, ombré #6a7088), coussins de banc en similicuir bleu nuit (#363b60) avec coutures, bois chaud pour la box, tapis violet. Petits reflets.

Symboles (viewBox en « x y largeur hauteur ») :
- "banc" (banc plat) : viewBox="0 70 34 26", assise de 30 de long et 4,5 d'épaisseur, posée à y=76, deux pieds jusqu'au sol (y=94).
- "banc-incline" : viewBox="0 50 40 46", dossier incliné à 30°, assise horizontale à y=76.
- "barre-traction" : viewBox="20 4 80 92", barre horizontale à y=12 (de x=26 à x=96), deux montants jusqu'au sol, avec des poignées en mousse.
- "barre-basse" (rowing inversé) : viewBox="20 46 44 50", barre à y=50, de x=22 à x=60.
- "barres-dips" : viewBox="44 46 32 50", deux barres parallèles à y=50.
- "chaise" : viewBox="20 46 22 50", assise à y=70, dossier à gauche.
- "box" (box de pliométrie en bois) : viewBox="76 60 24 36", dessus à y=64.
- "tapis" (tapis de sol) : viewBox="0 88 100 8", 92 de long, posé sur le sol.
- "haltere-face" (haltère vu de bout, tenu en main) : viewBox="-6 -6 12 12", disque de rayon 3,6 centré en (0,0).
- "haltere-profil" : viewBox="-7 -4 14 8", barre de 10 de long et deux disques, centré en (0,0).
- "gros-haltere" : comme "haltere-face" mais de rayon 4,6.
- "disque" (disque de barre) : viewBox="-10 -10 20 20", rayon 8,6, avec une couronne et un trou central, centré en (0,0).
- "kettlebell" : viewBox="-6 -6 12 13", poignée en haut, boule de rayon 4,4 centrée en (0,1,8).
- "gourde" (gourde du mannequin) : viewBox="-3 -8 6 14", corps de 4,4 × 10,4 centré en (0,0), bouchon en haut, couleur turquoise #22c0a0 avec une étiquette blanche.
- "elastique" : une bande élastique (ligne épaisse rouge, ondulée).
```

---

## C. La salle de sport (écran de séance)

### V05 : la salle de sport, panorama en plein écran

```text
V05 — Dessine le décor d'une salle de sport moderne et chaleureuse, vue de côté comme une scène de théâtre : un mur au fond et un sol devant. C'est le fond plein écran de la séance guidée. Le mannequin fait ses exercices au centre, puis va boire à la fontaine pendant la récup. Le code déplace une caméra : le décor doit donc être LARGE et HAUT.

Fichier : « v05-salle.svg », viewBox="-280 -340 760 806" (x de -280 à 480, y de -340 à 466). La ligne du sol, là où le mannequin pose les pieds, est à y=126. Le mur va de tout en haut jusqu'à y=116, puis vient une plinthe et le sol jusqu'en bas, en perspective (lignes de carrelage qui s'écartent vers le bas).

Zones à respecter :
- ZONE DE TRAVAIL : de x=40 à x=160, juste au-dessus du sol. Laisse-la dégagée (seulement le mur et le sol), car le code y dessine le matériel de l'exercice. Ajoute-y juste un halo de lumière au sol, en ellipse (id="spot").
- MINUTEUR : la zone de x=44 à x=156 et de y=-20 à y=26 doit rester VIDE (le code y accroche un minuteur LED).
- Une fontaine à eau (bonbonne bleue sur un distributeur blanc) de x=5 à x=21, posée sur le sol, avec des bulles dans la bonbonne (id="bulles").
- Des fenêtres à petits carreaux tous les 120 unités, à partir de x=22 (largeur 36, de y=16 à y=74), avec dedans 3 ciels superposés : <g id="ciel-jour">, <g id="ciel-couchant">, <g id="ciel-nuit"> (avec lune et étoiles). Le code en affiche un seul selon l'heure. Ajoute des rayons de lumière qui tombent des fenêtres jusqu'au sol (id="rayons").
- Des suspensions industrielles au plafond (id="lampes"), qui pendent du haut jusque vers y=-30.
- Une bande de couleur décorative sur le mur (orange #f47230, avec une fine ligne rose en dessous) à y=96.
- À droite de la zone de travail : un râtelier d'haltères (x 164 à 200) avec des haltères de tailles croissantes, des disques posés contre le mur, des kettlebells colorés, un banc et une cage à squat au fond (x 320 à 370).
- À gauche : une porte « vestiaires » (x -74 à -40, avec un panneau vert) et des casiers bleus (x -190 à -90), et une plante en pot.

Ambiance : mur gris-violet sombre et doux (#2a2346) avec de grands panneaux verticaux, sol caoutchouc sombre (#1c1830). La salle doit être lisible derrière des panneaux de verre posés par-dessus.
```

### V06 : le parc (street workout)

```text
V06 — Même principe, même viewBox et mêmes zones que V05 (sol à y=126, zone de travail x 40–160 dégagée, minuteur x 44–156 / y -20–26 vide, fontaine à x 5–21), mais en EXTÉRIEUR : un parc de street workout.

Fichier : « v06-parc.svg », viewBox="-280 -340 760 806".
Éléments : ciel (avec les 3 ciels superposés <g id="ciel-jour">, <g id="ciel-couchant">, <g id="ciel-nuit">), skyline de ville au loin, arbres ronds de chaque côté (un tous les 200 unités environ), pelouse verte avec un chemin en pointillés, une fontaine à boire en pierre à x 5–21 avec un petit jet d'eau (id="jet"), un portique métallique (deux poteaux en x=64 et x=133 et une poutre en haut, sous laquelle se trouve la zone du minuteur), des bancs publics et des barres de street workout au fond, des nuages (id="nuages") et des oiseaux (id="oiseaux").
```

### V07 : la maison

```text
V07 — Même principe, même viewBox et mêmes zones que V05, mais à la MAISON : un salon lumineux et cosy.

Fichier : « v07-maison.svg », viewBox="-280 -340 760 806".
Éléments : mur avec un papier peint à rayures discrètes, parquet en chevrons ou en lames, un grand tapis sous la zone de travail, une fenêtre avec rideaux roses (x 30–66, avec les 3 ciels superposés), une deuxième fenêtre plus loin à gauche, une étagère avec des livres et une plante, un lampadaire, un canapé violet (x 212–302), une grande plante verte, et une fontaine à eau (ou une carafe sur un meuble) à x 5–21.
```

### V08 : le minuteur mural LED

```text
V08 — Dessine le boîtier d'un minuteur LED accroché au mur d'une salle de sport (sans les chiffres : le code les écrit).

Fichier : « v08-minuteur.svg », viewBox="0 -10 56 30". Boîtier noir mat arrondi de 56 × 20 (de y=0 à y=20), avec un écran noir profond à l'intérieur (de x=1,8 à 54,2 et de y=1,8 à 18,2, id="ecran"), un liseré lumineux, deux câbles ou deux pattes de fixation qui montent vers y=-10, des vis et un petit reflet sur la vitre. Laisse un emplacement pour une barre de progression fine en bas de l'écran (y=16).
```

---

## D. Les rangs et les récompenses

### V09 : les badges de rang E → SSS

```text
V09 — Dessine 8 emblèmes de rang pour un jeu de progression en musculation, du plus simple au plus prestigieux : E, D, C, B, A, S, SS, SSS. Chaque emblème montre la LETTRE du rang au centre (exceptionnellement, tu peux utiliser <text> avec une police serif grasse, ou dessiner les lettres en formes : je préfère des formes).

Fichiers : un par rang, « v09-rang-E.svg » … « v09-rang-SSS.svg », viewBox="0 0 64 64".
Couleurs : E #8b97ad, D #22a861, C #2a86f0, B #7a56ff, A #ff8414, S #ef3b3b, SS #e0258f, SSS #f0a800 (or).
Progression : E = simple écusson arrondi ; D et C = écusson avec un liseré et des petites ailes ; B et A = médaille avec des rayons et une étoile ; S = médaille enflammée ; SS = médaille avec des ailes et des flammes ; SSS = couronne d'or, lauriers et rayons de lumière (le plus spectaculaire). Groupe la lettre dans <g id="lettre"> et les effets lumineux dans <g id="eclat"> (je les anime).
```

### V10 : les effets « feu et or » de la montée de rang

```text
V10 — Dessine les éléments de l'animation de montée de rang, style « feu et or » (épique, flamboyant, braises dorées).

Fichier : « v10-feu-et-or.svg » avec des <symbol> :
- "flamme" : viewBox="0 0 60 90", une grande flamme stylisée en 3 couches (rouge-orange au fond, orange, cœur jaune-blanc), chaque couche dans son groupe (id="f1", "f2", "f3") pour les faire onduler.
- "braise" : viewBox="0 0 10 10", une petite braise lumineuse.
- "rayons" : viewBox="-100 -100 200 200", une couronne de rayons de lumière dorée autour du centre.
- "eclats" : viewBox="0 0 100 100", 6 éclats de pierre ou de verre (un id par éclat, de "e1" à "e6"), pour montrer l'ancienne lettre qui se brise.
- "cadre-carte" : viewBox="0 0 320 200", un cadre de carte doré et lumineux (bordure ornée, coins), avec l'intérieur vide.
```

---

## E. Le Panthéon

### V11 : la campagne romaine au coucher du soleil (fond plein écran)

```text
V11 — Dessine le fond plein écran du « Panthéon » de l'appli : une vue sur la campagne de la Rome antique au coucher du soleil, vue depuis une terrasse en marbre.

Fichier : « v11-rome.svg », viewBox="0 0 1000 640". L'horizon (le bord de la terrasse) est à y=425 : au-dessus, le paysage ; en dessous, le sol de la terrasse en marbre clair et rosé, avec des dalles en perspective qui fuient vers x=500 et un reflet du soleil.
Paysage : ciel dégradé violet nuit → magenta → corail → orange doré à l'horizon ; un soleil couchant énorme (id="soleil", centré en (500,378), dans son propre groupe pour que je puisse le déplacer) avec un halo et des rayons (id="rayons") ; de longs nuages roses étirés (id="nuages") ; des montagnes violettes au loin ; des collines ; un aqueduc romain en silhouette (x 58 à 528) ; un temple à colonnes sur une colline (x 630 à 794) ; des cyprès sombres (un id par cyprès, pour qu'ils se balancent) ; des oiseaux (id="oiseaux").
Rends-le majestueux, chaud et très coloré.
```

### V12 : les rideaux de velours rouge et le lambrequin

```text
V12 — Dessine des rideaux de théâtre en velours rouge, avec de beaux plis lumineux et des embrasses dorées à pompon.

Fichiers :
- « v12-rideau-gauche.svg », viewBox="0 0 140 600" : le rideau gauche, large en haut (de x=0 à 140), serré par une embrasse dorée vers y=330 (il s'arrondit vers x=70), puis il s'évase jusqu'en bas (x≈110 à y=600). Le bord droit est libre (c'est l'ouverture de la scène). Mets l'embrasse et son pompon dans <g id="embrasse">. Le code étire ce fichier sur toute la hauteur de l'écran : évite les détails qui se déformeraient trop.
- « v12-lambrequin.svg », viewBox="0 0 1000 80" : la draperie du haut, avec 10 festons de velours rouge, une frange dorée et une tringle dorée tout en haut. Ce fichier sera étiré en largeur.
Je ferai le rideau droit en miroir du gauche.
```

### V13 : la colonne ionique et la couronne de laurier

```text
V13 — Dessine le HAUT d'une colonne ionique grecque en marbre blanc veiné, qui sort du bas de l'écran. Une statue sera posée dessus (ne la dessine pas). Le rang du joueur est gravé à la feuille d'or sur la colonne.

Fichier : « v13-colonne.svg », viewBox="88 24 224 384". Centre de la colonne : x=200.
- Tailloir (dessus plat) de x=150 à 250, de y=226 à 238 : c'est là que la statue pose les pieds.
- Chapiteau ionique avec deux volutes en spirale bien dessinées, de x=150 à 250 et de y=238 à 251.
- Fût cannelé (7 cannelures), de x=170 à 230 à y=250, qui s'élargit un peu vers le bas et continue jusqu'en bas du viewBox (il est coupé par le bord de l'écran).
- Sur le fût, une zone de gravure : un cartouche en creux de y=262 à y=400, avec une couronne de laurier dorée (id="laurier", deux branches qui entourent le centre en (200,326), rayon 34). Laisse VIDE le centre de la couronne et le dessous (le code écrit « RANG », la lettre du rang et son titre).
- Un reflet de lumière vertical sur le fût (id="reflet", que j'anime).
Fichier séparé « v13-couronne-tete.svg », viewBox="-20 -14 40 28" : une petite couronne de laurier dorée à poser sur la tête de la statue, centrée en (0,0).
```

### V14 : la vitrine aux reliques

```text
V14 — Dessine les éléments d'une vitrine de musée en bois précieux et dorures, où sont exposés les exercices du joueur comme des reliques (une statuette sous cloche de verre par exercice).

Fichiers :
- « v14-fronton.svg », viewBox="0 0 400 60" : le haut du meuble (corniche moulurée en noyer foncé, petit fronton triangulaire doré au centre) avec une plaque dorée VIDE au centre (de x=120 à 280, de y=24 à 50, id="plaque") où le code écrit « Salle des reliques ».
- « v14-etagere.svg », viewBox="0 0 200 18" : une planche d'étagère en bois, avec un liseré doré sur le chant. Elle doit pouvoir se répéter en largeur sans couture visible.
- « v14-cloche.svg », viewBox="0 0 118 128" : une cloche de verre (globe arrondi en haut, petit bouton doré au sommet, base cerclée de laiton), TRANSPARENTE au centre (juste des reflets et des contours), pour qu'on voie la statuette dessous.
- « v14-socle.svg », viewBox="0 0 104 30" : un socle en marbre blanc veiné, avec une moulure.
- « v14-plaque.svg », viewBox="0 0 150 36" : une plaque de laiton gravée, VIDE au centre (le code écrit le nom de l'exercice).
- « v14-fond-meuble.svg », viewBox="0 0 400 600" : le fond intérieur du meuble (velours bordeaux sombre, ou bois avec veinage), éclairé par le haut.
```

---

## F. L'onglet Musculation

### V15 : la bibliothèque des séances (étagère et livres)

```text
V15 — Dessine une bibliothèque en bois chaleureux où chaque séance de sport est un livre relié, posé de face sur une étagère.

Fichiers :
- « v15-livre.svg », viewBox="0 0 140 210" : un livre relié vu de trois quarts (légère perspective), avec la couverture de face (de x=14 à 134, de y=4 à 204), le dos du livre visible à gauche, la tranche des pages à droite et un signet rouge qui dépasse en bas. Sur la couverture : deux bandes dorées (haut et bas), une zone de titre VIDE en haut (de y=14 à 60), un médaillon doré rond VIDE au centre (centre (74,112), rayon 40) où le code placera le mannequin, et une zone d'infos vide en bas. IMPORTANT : la couleur de la couverture doit être grise neutre, dans des formes avec class="teinte" (le code la recolore selon la séance), tandis que l'or, les ombres et les reflets restent dans d'autres formes.
- « v15-livre-vierge.svg », même viewBox : un livre crème, vierge, avec un grand « + » doux au centre (pour « Créer ma séance »).
- « v15-etagere.svg », viewBox="0 0 400 40" : une planche d'étagère en bois, répétable en largeur.
- « v15-cotes.svg », viewBox="0 0 40 600" : le montant latéral de la bibliothèque, avec des moulures.
- « v15-livre-ouvert.svg », viewBox="0 0 400 280" : un livre ouvert à plat, avec deux pages crème lignées et une reliure au centre, VIDE (le code met le contenu).
```

### V16 : les icônes de l'onglet Musculation

```text
V16 — Dessine les icônes illustrées des jauges de la semaine, en blanc et en couleur sur fond coloré.

Fichier « v16-icones-muscu.svg » avec des <symbol> :
- "haltere-semaine" : viewBox="0 0 40 20", un haltère horizontal. Les disques sont dans des formes class="disque" et la barre class="barre" (le code les allume quand la séance est faite).
- "flamme-serie" : viewBox="0 0 60 80", une flamme chaleureuse (jaune → orange → rose), en 2 couches id="f1" et "f2".
- "chrono" : viewBox="0 0 64 64", un chronomètre de sport stylé (sans aiguille, le code l'anime), avec un anneau id="anneau".
- 3 silhouettes décoratives qui flottent en fond d'écran, en une seule couleur : "deco-disque", "deco-haltere", "deco-kettlebell" (viewBox="0 0 40 40").
- "medaillon" : viewBox="0 0 80 80", un médaillon rond (cercle avec un cerclage doré) VIDE au centre, pour placer le mannequin.
```

---

## G. L'hydratation

### V17 : le fond « lagon sous-marin »

```text
V17 — Dessine le fond plein écran de la page Hydratation : on est SOUS L'EAU dans un lagon tropical lumineux.

Fichier : « v17-lagon.svg », viewBox="0 0 1000 1000" (il sera recadré pour remplir l'écran, en portrait comme en paysage : garde l'essentiel au centre).
Éléments : dégradé d'eau du turquoise clair en haut (près de la surface) au bleu profond en bas ; la surface vue d'en dessous avec ses reflets ondulés (id="reflets") ; des rayons de soleil obliques qui traversent l'eau (id="rayons", un tracé par rayon) ; un banc de petits poissons en silhouette au loin (id="banc") ; un fond de sable doré en bas (à partir de y≈850) ; des coraux colorés (roses, orange) ; des algues hautes et fines (un id par algue, de "algue-1" à "algue-6", pour qu'elles ondulent) ; quelques rochers et coquillages. Ne dessine pas les bulles (le code les fait monter). Ambiance lumineuse, magique et apaisante. Le haut doit rester assez dégagé, car le titre de la page s'écrit par-dessus en blanc.
```

### V18 : le fond « source en montagne »

```text
V18 — Dessine le second fond de la page Hydratation : une source d'eau claire en montagne.

Fichier : « v18-source.svg », viewBox="0 0 1000 1000" (recadré pour remplir l'écran).
Éléments : ciel bleu clair, soleil doux (id="soleil"), nuages (id="nuages") ; montagnes lointaines bleu-violet aux sommets enneigés, puis des montagnes plus proches ; une falaise avec une CASCADE au centre-droit (x 590 à 660, de y=420 à 770), la cascade dans son groupe (id="cascade", avec 4 filets d'eau séparés pour que je les anime) ; de la brume au pied de la cascade (id="brume") ; des sapins ; une prairie verte ; un bassin d'eau turquoise en bas (centre (560,860)) avec des pierres. Laisse le haut assez clair et calme, pour la lisibilité.
```

### V19 : la carafe, le verre à remplir et la goutte

```text
V19 — Dessine les récipients qui se remplissent d'eau sur la page Hydratation. Ne dessine PAS l'eau : fournis le contour (id="outline") et la forme intérieure fermée (id="inside"), comme indiqué dans les règles.

Fichiers :
- « v19-carafe.svg », viewBox="0 0 160 220" : une belle carafe en verre (col étroit en haut de x=60 à 100 et de y=8 à 48, corps arrondi et large jusqu'à x=18–142, fond plat à y=210). Ajoute des reflets sur le verre (id="reflets") et des graduations discrètes sur le côté droit, à 25 %, 50 % et 75 % de la hauteur du corps.
- « v19-verre.svg », viewBox="0 0 104 160" : un grand verre droit, légèrement évasé vers le haut, avec des graduations « 0,5 L », « 1 L », « 1,5 L » (exceptionnellement en <text>, petites, à droite).
- « v19-goutte.svg », viewBox="0 0 120 146" : une grosse goutte d'eau en verre, avec ses reflets.
```

### V20 : les icônes des boissons

```text
V20 — Dessine 5 icônes de boissons illustrées qui se remplissent quand on les touche. Pour chacune : le contour (id="outline"), l'intérieur fermé (id="inside") et les détails (bouchon, anse, vapeur…). Ne dessine pas le liquide.

Fichiers, viewBox="0 0 60 60" chacun :
- « v20-verre.svg » : un verre à eau simple (25 cl) ;
- « v20-grand-verre.svg » : un grand verre haut (40 cl) ;
- « v20-bouteille.svg » : une bouteille d'eau (50 cl) avec son bouchon ;
- « v20-gourde.svg » : une gourde de sport (1 L) avec bouchon et anneau de transport ;
- « v20-tasse.svg » : une tasse de thé fumante avec une anse, une étiquette de sachet et de la vapeur (id="vapeur").
Style : verre bleuté transparent, contours bleus #2a86f0, petits reflets.
```

---

## H. L'aquarium

Dessine tous les animaux **tournés vers la droite**, dans un style mignon et coloré. Le code les fait nager et retourne le dessin quand ils changent de sens.

### V21a : les poissons communs et peu communs

```text
V21a — Dessine des animaux d'aquarium pour un jeu de collection (style mignon, coloré, lisible même tout petit). Chacun est TOURNÉ VERS LA DROITE, dans son propre fichier, viewBox="0 0 100 60" (sauf mention contraire), avec un gros œil expressif. Pour l'animation, sépare : la queue (id="queue"), les nageoires (id="nageoires"), et pour les animaux à tentacules les tentacules (id="tentacules").

Communs :
- « v21-poisson-rouge.svg » : poisson rouge orange et doré, queue voilée.
- « v21-guppy.svg » : petit guppy bleu ciel, grande queue rose-violet tachetée.
- « v21-neon.svg » : néon tetra fin et allongé, bleu électrique avec une bande rouge.
- « v21-corydoras.svg » : petit poisson-chat de fond beige tacheté, avec des barbillons.
- « v21-crevette.svg » : crevette rose-orange, corps segmenté, longues antennes.
Peu communs :
- « v21-poisson-clown.svg » : orange avec 2 bandes blanches cernées de noir.
- « v21-poisson-ange.svg » : poisson-ange jaune à rayures noires, très haut, longues nageoires.
- « v21-chirurgien.svg » : chirurgien bleu roi, queue jaune.
- « v21-molly.svg » : molly noir élégant, nageoires dorées.
```

### V21b : les poissons rares, épiques et légendaires

```text
V21b — Suite de V21a, mêmes règles (tourné vers la droite, viewBox="0 0 100 60", groupes queue/nageoires/tentacules séparés). Plus l'animal est rare, plus il est spectaculaire (couleurs vives, reflets, petites lueurs).

Rares :
- « v21-discus.svg » : discus rond, rose et orange avec des rayures ondulées.
- « v21-hippocampe.svg » : hippocampe doré, queue enroulée (viewBox="0 0 100 80").
- « v21-papillon.svg » : poisson-papillon blanc et jaune avec une bande noire sur l'œil.
- « v21-globe.svg » : poisson-globe gonflé, jaune tacheté, avec des petites piques.
Épiques :
- « v21-poisson-lion.svg » : poisson-lion rayé rouge et blanc, avec de grandes nageoires en éventail.
- « v21-raie-manta.svg » : raie manta bleu nuit au ventre clair, grandes ailes (id="ailes").
- « v21-meduse.svg » : méduse lumineuse violette et rose, ombrelle translucide, longs filaments (viewBox="0 0 100 80", ombrelle id="ombrelle").
Légendaires :
- « v21-koi-doree.svg » : carpe koï dorée et rouge, longs barbillons, reflets d'or.
- « v21-arc-en-ciel.svg » : poisson aux écailles arc-en-ciel irisées, nageoires en voile.
```

### V21c : les animaux de série

```text
V21c — Suite de V21a, mêmes règles. Ces animaux se gagnent en buvant assez plusieurs jours d'affilée : ils sont plus grands et très majestueux.
- « v21-tortue.svg » : tortue de mer verte, carapace à écailles (nageoires avant id="nageoires").
- « v21-pieuvre.svg » : pieuvre orange-corail, 6 tentacules enroulés (viewBox="0 0 100 80").
- « v21-dauphin.svg » : dauphin gris-bleu souriant, ventre clair.
- « v21-requin-baleine.svg » : requin-baleine bleu-gris à pois blancs, énorme et doux.
- « v21-baleine-bleue.svg » : baleine bleue, sillons sous la gorge.
- « v21-kraken.svg » : kraken légendaire violet, yeux lumineux, tentacules spectaculaires (viewBox="0 0 100 80").
```

### V22 : le décor de l'aquarium et la bulle de pêche

```text
V22 — Dessine le décor de l'aquarium de l'appli et la bulle qui révèle le poisson pêché.

Fichiers :
- « v22-fond-aquarium.svg », viewBox="0 0 400 600" (recadré en plein écran) : l'eau d'un grand aquarium, du turquoise au bleu profond, avec des rayons de lumière (id="rayons").
- « v22-sol.svg », viewBox="0 0 400 70" (étiré en largeur, en bas de l'écran) : sable doré, galets, deux touffes de plantes aquatiques (id="plante-1", "plante-2"), un rocher, un coquillage rose, une petite amphore et un coffre au trésor entrouvert qui laisse échapper des bulles.
- « v22-bulle.svg », viewBox="0 0 200 200" : une grosse bulle irisée et transparente (reflets, irisations violettes et turquoise), VIDE au centre (un poisson apparaît dedans).
- « v22-eclat-bulle.svg », viewBox="0 0 200 200" : les gouttelettes et les éclats de la bulle qui éclate (un id par gouttelette).
```

---

## I. Les autres pages

### V23 : le sommeil (la frise de la nuit)

```text
V23 — Dessine les éléments de la frise du sommeil : un ciel qui va de 20 h à 13 h, avec un astre lune (heure du coucher) et un astre soleil (heure du lever) qu'on fait glisser au doigt.

Fichiers :
- « v23-ciel-nuit.svg », viewBox="0 0 1700 120" (étiré en largeur) : un ciel continu, de gauche à droite : crépuscule mauve-orangé (20 h), nuit bleu profond étoilée (minuit-4 h), aube rose-dorée (6-7 h), puis matinée bleu clair (9-13 h). Les étoiles sont dans un groupe à part (id="etoiles"), et il y a des nuages légers.
- « v23-lune.svg », viewBox="0 0 48 48" : un croissant de lune lumineux, mignon (petit visage endormi possible), avec un halo.
- « v23-soleil.svg », viewBox="0 0 48 48" : un soleil levant souriant, avec ses rayons (id="rayons").
- « v23-nuit-ok.svg », « v23-nuit-moyenne.svg », « v23-nuit-mauvaise.svg », viewBox="0 0 48 48" : 3 icônes pour la qualité de la nuit (étoiles brillantes / lune voilée / nuage de pluie).
```

### V24 : l'alimentation (4 jauges qui se remplissent)

```text
V24 — Dessine 4 icônes de jauges nutritionnelles qui se remplissent de couleur selon ce qu'on a mangé. Pour chacune : le contour (id="outline") et l'intérieur fermé (id="inside"). Ne dessine pas le remplissage.
Fichiers, viewBox="0 0 64 64" :
- « v24-flamme.svg » : une flamme (les calories) ;
- « v24-pilon.svg » : une cuisse de poulet (les protéines) ;
- « v24-bonbon.svg » : un bonbon emballé (les glucides) ;
- « v24-huile.svg » : une bouteille d'huile d'olive (les lipides).
Ajoute aussi « v24-assiette.svg » (viewBox="0 0 120 120") : une jolie assiette vue de dessus, avec couverts, pour illustrer les repas.
```

### V25 : l'argent (tirelire et pièces)

```text
V25 — Dessine les visuels de la page Argent.
- « v25-tirelire.svg », viewBox="0 0 120 100" : un cochon tirelire mignon vert menthe (#00b894), vu de profil, avec la fente sur le dos. Contour (id="outline") et intérieur fermé (id="inside") : le code le remplit de pièces selon le taux d'épargne. Les yeux et le sourire sont dans un groupe à part (id="visage").
- « v25-piece.svg », viewBox="0 0 24 24" : une pièce d'or brillante.
- « v25-billet.svg », viewBox="0 0 48 24" : un billet vert.
- « v25-coffre.svg », viewBox="0 0 64 64" : un petit coffre-fort (pour le capital).
```

### V26 : les objectifs (le parcours)

```text
V26 — Dessine le parcours d'un objectif : un chemin sinueux à travers un paysage, avec des repères, un marqueur qui avance et un drapeau d'arrivée.
- « v26-chemin.svg », viewBox="0 0 320 80" : un sentier qui serpente de gauche (départ) à droite (arrivée), sur de petites collines vertes. Le tracé du chemin est un <path id="trace"> séparé (le code y fait avancer le marqueur). Ajoute 3 petits repères (pierres ou fanions) le long du chemin.
- « v26-drapeau.svg », viewBox="0 0 32 40" : un drapeau d'arrivée à damier doré qui flotte (le tissu dans <g id="tissu">).
- « v26-marqueur.svg », viewBox="0 0 24 24" : un petit personnage ou un pion lumineux qui avance.
- « v26-trophee.svg », viewBox="0 0 64 64" : un trophée doré pour un objectif atteint.
```

### V27 : les projets (briques)

```text
V27 — Dessine les visuels de la page Projets : chaque tâche est une brique, et le projet se construit brique par brique.
- « v27-brique.svg », viewBox="0 0 40 20" : une brique de construction arrondie et brillante, en gris neutre dans des formes class="teinte" (le code la recolore). Ajoute « v27-brique-vide.svg » : la même brique en pointillés (tâche pas encore faite).
- « v27-chantier.svg », viewBox="0 0 160 120" : un petit chantier mignon (grue, échafaudage) pour illustrer un projet en cours.
- « v27-coche.svg », viewBox="0 0 24 24" : une coche ronde satisfaisante (le cercle id="cercle" et la coche id="coche" séparés, pour l'animation).
```

### V28 : Ma journée (carnet et éphéméride)

```text
V28 — Dessine les visuels de la page « Ma journée » (le journal intime).
- « v28-carnet.svg », viewBox="0 0 360 220" : un carnet ouvert, vu de dessus, avec des pages crème lignées, une spirale ou une reliure cousue, un marque-page en tissu et un crayon posé à côté. Les deux pages sont VIDES (le texte est écrit par le code).
- « v28-ephemeride.svg », viewBox="0 0 100 110" : un calendrier éphéméride à feuilles détachables, avec une feuille qui se soulève légèrement (id="feuille"). Le haut est rouge, la zone de la date est VIDE.
- « v28-humeur.svg », viewBox="0 0 48 48" : une petite plume ou un stylo plume élégant.
```

### V29 : l'icône de l'appli et les fonds d'écran

```text
V29 — Dessine l'identité visuelle de l'appli « Équilibre » : une appli de suivi du quotidien où chaque domaine a sa couleur (habitudes rose #ee7fac, eau bleu #257de0, sport orange #f47230, sommeil violet #6a4ce2, alimentation vert #008a17).
- « v29-icone.svg », viewBox="0 0 512 512" : l'icône de l'appli (fond sombre arrondi, rx=116). Concept : une fleur ou une roue de 5 pétales colorés, de longueurs différentes, autour d'un cœur blanc, qui évoque l'équilibre de la journée. Moderne, simple, lisible même en 48 px.
- « v29-fond-aurore.svg », « v29-fond-lagon.svg », « v29-fond-couchant.svg », « v29-fond-minuit.svg », viewBox="0 0 1000 1000" (recadrés en plein écran) : 4 fonds abstraits très doux pour toute l'appli, faits de grandes taches de couleur floues qui se mélangent (chaque tache dans son groupe, id="tache-1" à "tache-4", pour que je les fasse dériver). Aurore = violet, bleu, rose ; Lagon = turquoise et bleu ; Couchant = orange, corail, rose ; Minuit = bleu nuit avec des lueurs colorées. Ils doivent rester calmes et laisser le texte lisible par-dessus.
```

---

## Quand tu me renvoies les résultats

- Donne-moi le **numéro du prompt** et colle le code SVG (ou envoie les fichiers `.svg`).
- Tu peux me les renvoyer petit à petit, par exemple une partie à la fois.
- Si un dessin ne te plaît pas, demande d'abord à Gemini de le refaire (« plus coloré », « plus musclé », « plus simple »…) avant de me l'envoyer.
- Je vérifierai que chaque dessin respecte les dimensions. Je l'intégrerai, je rebrancherai les animations, puis je te montrerai le rendu dans l'appli avant de mettre en ligne.
