# Prompts Gemini : le mannequin (version libre, en images)

On teste d'abord le mannequin. Cette fois, Gemini a le champ libre : je ne lui impose ni formes ni dimensions, je lui demande de vraies **illustrations** (des images), pas un assemblage de formes géométriques.

## Comment s'en servir

1. Ouvre **une seule conversation** Gemini pour tout le mannequin, pour qu'il garde le même personnage d'une image à l'autre. Utilise le mode qui crée des images.
2. Commence par **M1 (la fiche du personnage)**. Refais-la jusqu'à ce que le personnage te plaise vraiment : c'est la base de tout le reste.
3. Ensuite, toujours dans la même conversation, envoie **M2, M3…** : ce sont les planches d'animation. Gemini reprend le personnage de M1.
4. Envoie-moi les images avec leur numéro (M1, M2…). Je détoure le fond, je découpe les poses et je fais un **test animé dans l'appli** pour comparer avec le mannequin actuel.

Astuce : si une planche n'est pas cohérente (personnage différent, taille qui change), réponds à Gemini « Garde exactement le même personnage que la fiche, même taille, même cadrage » et redemande.

---

## M1 : la fiche du personnage

```text
Crée le personnage principal d'une application mobile de sport et de bien-être : un athlète-mannequin sympathique qui montre les exercices de musculation et qui vit dans l'appli (il fait les mouvements, boit à sa gourde, fête les victoires).

Tu as carte blanche sur le style : je veux une illustration de grande qualité, vivante, colorée et pleine de personnalité, pas un assemblage de formes géométriques simples. Par exemple un rendu 3D doux et brillant comme un film d'animation, ou une illustration peinte riche en lumière et en volumes. Propose ce qui rend le mieux.

Le personnage :
- un mannequin d'entraînement stylisé, sans visage trop réaliste, mais expressif et attachant (yeux, petit sourire) ;
- une peau lisse gris-lavande très clair, presque porcelaine ;
- athlétique et bien musclé, avec des muscles bien dessinés et lisibles (pectoraux, épaules, bras, abdos, cuisses, mollets), car l'appli met en valeur les muscles qui travaillent ;
- un short de sport bleu nuit, des baskets blanches et un bandeau orange vif sur le front ;
- une allure dynamique et positive.

Fais une fiche personnage (character sheet) : le personnage en pied vu de FACE, de PROFIL (tourné vers la droite) et de DOS, côte à côte, à la même taille, plus un gros plan sur le visage avec 3 expressions (concentré, fier, épuisé mais content). Fond uni blanc, pas de texte, haute résolution.
```

## M1 bis : retouche de la fiche choisie (pour coller à l'appli)

Joins l'image retenue (la n° 4) au message, puis envoie :

```text
Reprends EXACTEMENT ce personnage et ce style (l'image jointe sert de référence), avec ces corrections pour qu'il colle à mon application :
1. Enlève tous les textes et légendes.
2. Contour : un trait bleu nuit très foncé (#23243f), net et régulier, un peu plus épais qu'actuellement, identique sur toutes les vues. Le personnage doit rester lisible en tout petit (70 pixels de haut) et sur des fonds très sombres.
3. Proportions de mascotte : la tête et les mains environ 10 % plus grandes, et des yeux un peu plus grands et expressifs. Garde un corps athlétique et musclé, mais pas un bodybuilder.
4. Peau gris-lavande (#e6e2f0), ombres lavande (#b9b0d2), et une légère lumière de contour bleutée en haut à gauche. Pas de reflets blanc pur.
5. Muscles bien séparés et lisibles : pectoraux, épaules, biceps, triceps, avant-bras, abdos, obliques, dos, fessiers, cuisses, mollets.
6. Bras légèrement écartés du corps (ils ne touchent pas le torse) et jambes légèrement écartées.
7. Le même bandeau orange (#f47230) partout, avec un petit nœud et deux rubans qui flottent derrière la tête (bien visibles de profil).
8. Les mêmes baskets blanches à bande orange sur les deux pieds, dans toutes les vues. De profil, le pied du fond est simplement un peu plus sombre.
9. Fond blanc pur et uni, sans ombre au sol. Les 3 vues ont exactement la même hauteur, les pieds sur la même ligne, et aucune ne touche les bords.
Garde les 3 visages (concentré, fier, épuisé mais content), sans texte.
```

Pour toutes les planches suivantes (M2 à M8), **joins à chaque fois la fiche corrigée**, et commence le message par : « Utilise l'image jointe comme référence exacte du personnage. »

## M2 : au repos (respiration)

```text
Garde EXACTEMENT le même personnage que sur la fiche (même style, mêmes couleurs, mêmes proportions).
Crée une planche d'animation de 4 images côte à côte, de taille égale, régulièrement espacées : le personnage debout, de PROFIL tourné vers la droite, qui respire calmement au repos (la poitrine se soulève légèrement, les épaules montent un peu, puis redescendent).
Même échelle et mêmes pieds sur la même ligne de sol dans les 4 images. Corps entier visible. Fond uni blanc pur, sans ombre au sol. Pas de texte.
```

## M3 : pompes

```text
Même personnage, même style. Planche d'animation de 4 images côte à côte, de taille égale : le personnage fait des POMPES, vu de PROFIL (tête vers la droite).
Image 1 : bras tendus, corps gainé bien droit. Image 2 : à mi-descente. Image 3 : poitrine près du sol, coudes fléchis à environ 45° du corps. Image 4 : remontée à mi-chemin.
Les muscles qui travaillent (pectoraux, triceps, épaules) peuvent briller légèrement en orange. Tapis de sport violet au sol. Mains et pieds aux mêmes endroits dans les 4 images, même échelle. Fond uni blanc pur, pas de texte.
```

## M4 : squat avec haltère

```text
Même personnage, même style. Planche d'animation de 4 images côte à côte : un SQUAT GOBELET (il tient un haltère contre la poitrine), vu de PROFIL tourné vers la droite.
Image 1 : debout. Image 2 : à mi-descente. Image 3 : en bas, cuisses parallèles au sol, dos droit, talons au sol. Image 4 : remontée.
Les quadriceps et les fessiers peuvent briller légèrement en orange. Pieds immobiles et à la même place dans les 4 images, même échelle. Fond uni blanc pur, pas de texte.
```

## M5 : traction à la barre

```text
Même personnage, même style. Planche d'animation de 4 images côte à côte : une TRACTION à la barre fixe, vue de PROFIL tournée vers la droite.
Image 1 : suspendu bras tendus. Image 2 : à mi-hauteur. Image 3 : menton au-dessus de la barre, coudes vers le bas. Image 4 : redescente.
Le dos et les biceps peuvent briller légèrement en orange. La barre fixe (métal brillant, deux montants) reste exactement à la même place dans les 4 images, même échelle. Fond uni blanc pur, pas de texte.
```

## M6 : curl haltère

```text
Même personnage, même style. Planche d'animation de 4 images côte à côte : un CURL BICEPS avec haltères, debout, vu de PROFIL tourné vers la droite.
Image 1 : bras tendus le long du corps. Image 2 : avant-bras à l'horizontale. Image 3 : haltère près de l'épaule, biceps bien contracté. Image 4 : redescente.
Le biceps peut briller légèrement en orange. Le corps reste immobile : seul l'avant-bras bouge. Même échelle. Fond uni blanc pur, pas de texte.
```

## M7 : il boit à sa gourde et il marche

```text
Même personnage, même style. Deux planches :
1) 4 images côte à côte : de PROFIL tourné vers la droite, il boit à une gourde turquoise (il la porte à la bouche, boit tête en arrière, puis la redescend), l'air satisfait.
2) 6 images côte à côte : un cycle de MARCHE détendue de profil, vers la droite (contact, passage, contact de l'autre jambe…), bras qui se balancent, pour une animation en boucle.
Même échelle, pieds sur la même ligne de sol. Fond uni blanc pur, pas de texte.
```

## M8 (bonus) : la victoire

```text
Même personnage, même style. 4 images côte à côte : il fête une victoire (saut de joie bras levés, puis pose « muscles » de face, poings serrés, grand sourire), avec quelques confettis colorés. Même échelle. Fond uni blanc pur, pas de texte.
```

---

## Quand tu me les renvoies

- Envoie les images directement dans la conversation, avec leur numéro (M1, M2…).
- Je détoure le fond blanc, je découpe chaque pose et je les enchaîne au rythme des répétitions, puis je te montre le test animé à côté du mannequin actuel.
- Si le résultat est bon, on fera ensuite le reste des exercices et des visuels de la même façon.

---

## P1 et P2 : le mannequin en pièces détachées (pantin articulé)

Les planches d'images (M2 à M8) ne sont pas fluides : on les remplace par un **pantin découpé**. Gemini dessine le personnage en pièces séparées, et l'appli les fait bouger avec son squelette. C'est fluide, au rythme des répétitions, et un seul jeu de pièces sert pour tous les exercices.

Joins la fiche du personnage à chaque prompt.

### P1 : les pièces détachées

```text
Utilise l'image jointe comme référence exacte du personnage (même style, mêmes couleurs, même trait, même bandeau à rubans).

Dessine ce personnage en PIÈCES DÉTACHÉES, comme un pantin articulé pour un jeu vidéo 2D (« cut-out animation »). Vue de PROFIL, tournée vers la droite. Les pièces sont posées séparément sur un fond blanc pur, bien espacées, sans jamais se toucher ni se chevaucher, toutes à la même échelle que le personnage de la fiche.

Les pièces :
1. la tête de profil avec le bandeau orange (sans les rubans) ;
2. les deux rubans du bandeau, ensemble, à part ;
3. le torse avec le cou, du cou jusqu'aux hanches, avec la ceinture et le haut du short ;
4. le bras (de l'épaule au coude) avec l'épaule ;
5. l'avant-bras (du coude au poignet), sans la main ;
6. une main ouverte à plat, paume vers le sol (comme posée au sol pour une pompe) ;
7. un poing fermé (comme pour tenir une barre) ;
8. la cuisse (de la hanche au genou) avec la jambe du short ;
9. la jambe (du genou à la cheville) avec le mollet ;
10. le pied avec la basket, de profil.

Règles très importantes :
- chaque membre est dessiné TOUT DROIT et VERTICAL, l'articulation du haut en haut ;
- les deux bouts de chaque membre sont ARRONDIS en demi-cercle à l'endroit des articulations (épaule, coude, poignet, hanche, genou, cheville), pour que les pièces puissent tourner en se chevauchant sans laisser de trou ;
- la lumière vient du même côté sur toutes les pièces (en haut à gauche), avec des ombres douces ;
- aucune ombre au sol, aucun texte, aucun numéro, aucune flèche.

En bas de l'image, à droite, ajoute le personnage complet assemblé avec ces mêmes pièces, debout de profil, bras le long du corps, pour montrer comment elles s'emboîtent.
```

### P2 : les mêmes pièces, muscles allumés

```text
Reprends EXACTEMENT la même image de pièces détachées (mêmes pièces, même disposition, même échelle, même cadrage), mais cette fois avec les muscles qui brillent en orange vif (#f47230), comme quand ils travaillent : épaules, biceps et triceps sur le bras ; muscles de l'avant-bras ; pectoraux, abdos, obliques et dos sur le torse ; quadriceps et ischios sur la cuisse ; mollet sur la jambe.
La tête, les rubans, les mains et le pied ne changent pas. Fond blanc pur, sans texte. Pas besoin du personnage assemblé.
```

Si les pièces se touchent ou sont trop petites, demande-les en deux images : « d'abord les pièces 1 à 5, puis les pièces 6 à 10, à la même échelle ».
