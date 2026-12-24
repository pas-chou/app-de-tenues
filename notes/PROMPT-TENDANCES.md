# Mission

Améliore l'app de tenues qui existe déjà dans ce dépôt : ses conseils doivent s'inspirer de ce qui se porte et se partage vraiment sur TikTok, Instagram et Pinterest.

La recherche est déjà faite. Elle est plus bas, avec les sources et les dates. Ton travail est de la transformer en règles que l'app sait appliquer **à mes vêtements à moi**.

Le résultat attendu, en trois points :

1. **Des astuces de style qui durent,** devenues virales parce qu'elles marchent, utilisées dans les tenues proposées.
2. **Des tendances du moment,** légères, datées, qui s'effacent toutes seules quand elles vieillissent.
3. **« Refaire un look » :** je vois une tenue sur un réseau, et l'app me montre la version la plus proche avec mes propres vêtements.

Ce message complète le premier prompt du projet, il ne le remplace pas. Écris l'app et tes messages en français simple, sans jargon.

# Avant de coder

1. Lis `CLAUDE.md`, `notes/PROMPT.md`, `notes/AVANCEMENT.md`, `notes/DECISIONS.md`, `notes/BLOQUE.md` et l'historique git. Regarde aussi les branches : le travail le plus récent n'est peut-être pas encore fusionné. Pars de la version la plus avancée.
2. Lance l'app et les tests **avant** de changer quoi que ce soit. Note l'état de départ.
3. Selon ce que tu trouves :
   - **L'app est finie :** fais les étapes ci-dessous.
   - **L'app est en cours :** termine d'abord ce qui manque au moteur de style, à l'écran du matin et à l'ajout de vêtements. Fais ensuite les étapes ci-dessous, puis reprends le reste du premier prompt.
   - **Il n'y a pas d'app :** ne construis rien. Dis-moi seulement de lancer d'abord le premier prompt.
4. Enregistre ce message dans `notes/PROMPT-TENDANCES.md` et ajoute ses étapes à `notes/AVANCEMENT.md`.

Les noms de fichiers et de champs cités ici peuvent être différents dans le code. Adapte-toi à ce qui existe et ne crée pas un deuxième moteur à côté du premier.

# Règles

- **Travaille sans me poser de question.** Prends l'option la plus simple et la plus sûre, et note-la dans `notes/DECISIONS.md`. Après 3 essais ratés sur un point, écris-le dans `notes/BLOQUE.md` et continue.
- **Rien de payant.** Aucun service facturé, aucun essai, aucun compte, aucune clé, aucun appel à une IA depuis l'app.
- **L'app ne se connecte à aucun réseau social.** Pas de lecture automatique, pas de contournement, pas de vidéo intégrée. L'accès automatique aux données de Meta demande son autorisation, et l'app n'a pas de serveur.
- **Rien de copié.** Aucune photo, vidéo, légende, logo ou nom de créateur dans l'app. Les idées sont réécrites avec tes mots. Les illustrations sont dessinées en SVG pour l'app.
- **Le dépôt est public.** Aucune photo de moi ou de mes vêtements, aucun nom, aucune ville, aucune capture d'écran de réseau social.
- **Mes données ne bougent pas.** Mes vêtements, photos, réglages et tenues portées restent intacts après la mise à jour. Toute nouvelle information sur un vêtement est facultative. Prévois une migration et teste-la avec une sauvegarde de l'ancienne version.
- Travaille sur une branche, sans fusionner toi-même et sans supprimer de fonction existante. Tests, commit et push à la fin de chaque étape. Pas de sous-agents en parallèle.
- Ne dis « terminé » que pour ce que tu as lancé et regardé. Sinon, écris « pas testé ».

# Ce qui passe avant quoi

Dans cet ordre, sans exception :

1. Les règles fixes : propre, dans la bonne maison, adapté à la météo, pas dans ma liste « jamais ».
2. Le style que j'ai choisi ce matin.
3. Mes goûts : pouces, associations aimées ou refusées.
4. Les astuces qui durent.
5. Les tendances du moment.

En pratique :

- Les astuces peuvent changer la note d'une tenue de **15 % au maximum**, les tendances de **8 % au maximum**. Une tenue ne cumule pas plus de deux astuces et une tendance.
- Une tendance ne fait jamais entrer une pièce qui ne va pas avec le style du jour.
- **La tenue sûre** ignore les tendances. **La travaillée** peut utiliser une ou deux astuces. **L'osée** peut utiliser une astuce et une tendance.
- Un pouce bas sur une tenue qui utilise une astuce ou une tendance baisse un peu son poids pour moi. Après trois pouces bas, l'app arrête de l'utiliser et le dit dans les réglages.
- S'il manque une information sur un vêtement, la règle ne s'applique pas. L'app ne devine pas.

# Partie A : les astuces qui durent

Mets-les dans un seul fichier, facile à relire. Chaque astuce a un identifiant, un nom français, une condition, un bonus, les styles concernés, une phrase d'explication, une source et une date.

| Astuce | Ce que l'app vérifie | Où elle s'applique |
|---|---|---|
| **La troisième pièce** | En plus du haut et du bas, une pièce qui finit la tenue : veste, surchemise, pull par-dessus, écharpe, ceinture. Les chaussures ne comptent pas. | Tous les styles, s'il ne fait pas trop chaud |
| **Le sandwich** | La couleur des chaussures reprend celle du haut ou de la veste, avec un bas d'une couleur différente au milieu. | Tous, surtout minimaliste et décontracté |
| **La chaussure à contre-emploi** | Les chaussures ont un autre niveau d'habillé que le reste, d'un ou deux crans : baskets simples avec un pantalon habillé, mocassins avec un jean ample. Jamais de sandales sous la pluie, jamais de grand écart. | Travaillée et osée. Pas pour « tout chic » strict |
| **La touche de rouge** | Une seule petite pièce rouge vif dans une tenue neutre ou bleu marine : bonnet, casquette, écharpe, chaussures. Deux pièces rouges annulent le bonus. | Tous, sauf « tout sombre » |
| **Large avec près du corps** | Un volume ample et un volume plus ajusté. Deux pièces amples restent possibles en streetwear, sans bonus. | Tous |
| **Pas trop de choses** | Compte 1 point par pièce simple et 2 par pièce forte (motif, couleur vive, matière qui brille). Autour de 7, c'est bien. Au-dessus de 8, la tenue perd des points. En dessous, aucune pénalité : une tenue simple peut être très bien. | Tous |
| **Ton sur ton, matières différentes** | Une même famille de couleur, avec au moins deux matières connues. Exemple : noir en coton, laine et cuir. | Minimaliste, chic, tout sombre |

Sources de ces astuces :

- Troisième pièce : Bustle, 4 décembre 2025, https://www.bustle.com/life/three-piece-layer-rule-ralph-lauren-wardrobe-hack-tiktok
- Sandwich : Marie Claire UK, 10 août 2023, https://marieclaire.co.uk/fashion/shopping/outfit-sandwiching-styling-hack
- Chaussure à contre-emploi : idée d'Allison Bornstein, TikTok, 2023, https://www.whowhatwear.com/wrong-shoe-theory
- Touche de rouge : idée de Taylor Migliazzo Simon, TikTok, 2024. Who What Wear, 30 août 2024, https://www.whowhatwear.com/fashion/trends/unexpected-red-theory-fashion
- Large avec près du corps : version simplifiée du principe d'Amy Smilovic, https://www.aol.com/big-slim-skin-principle-key-143639924.html
- Pas trop de choses : Blavity, 2 juin 2025, https://blavity.com/women/7-point-outfit-rule
- Ton sur ton : Lejma, 7 octobre 2026, https://www.lejma.fr/2026/10/07/automne-hiver-2026-2027-les-tendances-mode-a-suivre-entre-grand-retour-du-cuir-couleurs-franches/

Les seuils et les bonus sont mes réglages de départ, pas des chiffres venus des sources. Corrige-les si les tenues obtenues sont mauvaises, et note pourquoi.

# Partie B : les tendances du moment

Un deuxième fichier, séparé des astuces, avec une fiche par tendance : identifiant, nom français, pièces, couleurs, motifs ou matières, styles concernés, sources, date des sources, date de fin.

**Vieillissement automatique :** plein effet jusqu'à la date de fin, moitié pendant les 3 mois suivants, puis plus rien. L'app garde la fiche mais n'en parle plus. Une tendance de l'été ne compte pas en hiver, et l'inverse.

| Tendance | Ce que l'app cherche | Styles | Fin | Sources |
|---|---|---|---|---|
| **Preppy de randonnée** | Polo de rugby ou haut à rayures larges, gilet ou pull jacquard, chaussures de marche, veste technique | Preppy, vintage, décontracté | 31/12/2027 | 1 |
| **Carreaux et tartan** | Une seule pièce à carreaux : chemise, écharpe, veste ou pantalon | Preppy, vintage, chic, streetwear | 31/12/2027 | 2, 3 |
| **Rouge et violet ensemble** | Une pièce rouge et une violette, le reste neutre | Streetwear, vintage. Tenue osée seulement | 31/12/2027 | 4 |
| **Couleurs franches** | Deux couleurs vives, le reste neutre : turquoise, rouge tomate, violet, bleu électrique | Streetwear, sportif. Tenue osée seulement | 30/06/2027 | 5 |
| **Pull à col zippé** | Pull à demi-zip de couleur neutre, sur un t-shirt, avec jean droit ou pantalon | Minimaliste, preppy, chic, décontracté | 30/06/2027 | 5, 6 |
| **Baskets en toile** | Baskets simples en toile avec une tenue sans effort | Décontracté, streetwear, vintage | 30/09/2027 | 5, 7 |
| **Marron, crème et gris** | Marron chocolat, camel, crème, taupe ou gris anthracite, ensemble ou avec du bleu marine | Minimaliste, chic, vintage, preppy | 31/03/2027 | 8, 9 |
| **Bordeaux en couches** | Une ou deux pièces bordeaux sous un manteau gris, marine ou camel | Chic, preppy | 31/03/2027 | 8 |
| **Noir de la tête aux pieds** | Noir partout, avec au moins deux matières connues | Tout sombre, minimaliste, chic | 31/03/2027 | 3 |
| **Tailleur souple** | Veste non rigide et pantalon large, avec un haut près du corps et des mocassins ou des baskets en cuir | Chic, minimaliste | 30/06/2027 | 9 |
| **Sport rétro** | Veste de survêtement à col montant ou coupe-vent, jogging droit | Sportif, streetwear, vintage | 30/06/2027 | 3, 9 |
| **Cuir vieilli et jean ample** | Veste en cuir ou similicuir, noire ou marron, sur un sweat à capuche, avec un jean ample | Streetwear, vintage, tout sombre | 31/03/2027 | 3, 9 |
| **Motifs mélangés** | Deux motifs qui partagent une couleur, un grand et un petit. C'est la seule exception à la règle « un seul motif fort » | Vintage, streetwear. Tenue osée seulement | 31/12/2027 | 2 |

Sources :

1. Pinterest Predicts 2027, https://business.pinterest.com/pinterest-predicts/2027/preppy-trekker/ : recherches de tenues avec polo de rugby rayé en hausse de 185 %, tenues alpines de 115 % (septembre 2025 à août 2026, par rapport à l'année d'avant).
2. FashionUnited sur Pinterest Predicts 2027, 8 décembre 2026, https://fashionunited.com/news/fashion/pinterest-predicts-2027-from-extradressed-to-plaidstruck-what-fashion-retailers-should-plan-for/2026120876192
3. Lejma, 7 octobre 2026, lien plus haut.
4. Pinterest Predicts 2027, https://business.pinterest.com/pinterest-predicts/2027/royalberry/ : tenues violet royal en hausse de 245 %, tenues violet et rouge de 50 %.
5. Who What Wear, tendances de la génération Z, 18 septembre 2026, https://www.whowhatwear.com/fashion/trends/gen-z-fall-2026-trends
6. Mouvement du « quarter-zip », TikTok et Instagram, novembre 2025, https://en.wikipedia.org/wiki/Quarter-zip_movement
7. Index Lyst du 3e trimestre 2026, 28 octobre 2026 : une basket en toile parmi les produits les plus demandés, https://fashionunited.com/news/fashion/prada-is-back-on-top-dethroning-chanel-in-lysts-q3-2026-index/2026102875415
8. Essembl, mise à jour du 19 décembre 2026, https://essembl.com/guides/mens-winter-fashion-trends
9. H&M, tendances 2026, page sans date précise, https://www2.hm.com/en_us/editorial/inspiration/men-autumn-trends.html

Les dates de fin sont une estimation, pas une donnée des sources.

**Un désaccord à respecter :** certaines sources annoncent le retour du jean serré, d'autres le disent démodé et défendent le jean large. L'app ne donne donc aucun bonus de tendance à une largeur de jean. C'est mon style et mes goûts qui décident.

**N'utilise pas une hausse de recherches comme une preuve que quelque chose va bien à quelqu'un.** Elle montre de la curiosité, rien de plus.

# Partie C : mieux connaître mes vêtements

Ces règles ont besoin de quelques informations de plus. Ajoute-les sans alourdir l'ajout d'un vêtement, qui doit toujours se faire en deux gestes.

- **Motif :** uni, rayures fines, rayures larges, carreaux, jacquard, imprimé.
- **Matière :** coton, jean, maille, laine, cuir ou similicuir, velours, technique, autre.
- **Détail :** des choix qui dépendent du type. Par exemple demi-zip ou capuche pour un haut, toile, cuir, sport, mocassin, botte ou marche pour des chaussures.

Tout est facultatif. Un écran **« Mieux connaître mes vêtements »** me montre mes pièces une par une, avec de gros boutons et « Je ne sais pas ». Il commence par celles qui débloqueraient le plus d'astuces. Il me prend moins de 5 secondes par vêtement et je peux l'arrêter quand je veux.

# Partie D : refaire un look

C'est ce qui rend l'app vraiment liée aux réseaux, sans se connecter à eux.

1. J'ouvre **« Refaire un look »** et j'ajoute une capture d'écran depuis mes photos. Je peux aussi m'en passer et décrire le look à la main.
2. J'indique les pièces que je vois : type, puis couleur. Je peux toucher la capture pour prélever la couleur à cet endroit. L'app ne prétend pas reconnaître les vêtements toute seule.
3. L'app cherche dans mes vêtements **la version la plus proche** : type d'abord, puis couleur, coupe, motif et matière. Elle montre le résultat avec mes vraies photos superposées, comme les autres tenues.
4. Elle dit franchement ce que ça vaut : « très proche », « même idée » ou « il te manque l'essentiel ». Elle nomme les remplacements : « Ton sweat gris remplace le pull crème ».
5. Si la bonne pièce est sale ou dans l'autre maison, elle le dit et propose la meilleure version possible aujourd'hui.
6. Je peux garder le look dans **« Mes inspirations »**. L'app peut le reproposer un matin où il est faisable, si le style correspond.
7. Quand j'ai gardé au moins 5 looks, l'app résume ce qui revient : couleurs, pièces, coupes. Je peux accepter ou refuser que cela compte dans mes goûts.

La capture reste dans le téléphone. Elle est réduite, incluse dans ma sauvegarde et supprimable d'un geste. Elle n'est jamais envoyée ni ajoutée au dépôt.

# Partie E : ce que je vois

- **Une seule phrase par tenue** nomme l'astuce ou la tendance utilisée et explique ce qu'elle apporte. Exemple : « Tes baskets reprennent le noir de ta veste : la tenue se tient. » Pas de jargon anglais, pas de « tendance TikTok » mis partout, pas de note chiffrée.
- Un lien « Pourquoi ? » ouvre l'explication, la source et la date.
- **Dans les réglages :** un réglage tendances à trois positions, « Aucune », « Un peu » (au départ) et « Plus ». « Plus » monte le maximum à 15 %. La liste des astuces et des tendances permet de couper chacune.
- **Une page « En ce moment »,** discrète, montre les tendances encore valables que je peux déjà porter avec mes vêtements. Elle ne me pousse jamais à acheter.
- Quand toutes les tendances sont passées, l'app l'indique une fois dans les réglages. Elle continue de marcher normalement.

# Les étapes

1. **État de départ.** Lance l'app et les tests. Avec la garde-robe d'exemple de 40 vêtements, enregistre les 3 tenues proposées pour chacun des 8 styles, donc 24 tenues. Complète l'exemple avec quelques motifs et matières si nécessaire.
2. **Nouvelles informations sur les vêtements** et migration.
3. **Astuces et tendances** dans le moteur, avec leurs réglages.
4. **Explications, page « En ce moment »** et écran « Mieux connaître mes vêtements ».
5. **Refaire un look.**
6. **Comparaison honnête.** Refais les 24 tenues et mets l'avant et l'après côte à côte dans `notes/COMPARAISON.md`. Pour chaque tenue changée, écris si c'est mieux, pareil ou moins bien, et pourquoi. Corrige les règles qui abîment des tenues. Si une astuce n'améliore rien, retire-la et dis-le.
7. **Guide de mise à jour.** Écris `notes/TENDANCES.md` : comment ajouter, modifier ou retirer une tendance, avec un exemple.

# Les tests obligatoires

- Avec les tendances sur « Aucune » et les astuces coupées, les 24 tenues sont **exactement** celles du départ.
- Jamais un vêtement sale, dans l'autre maison ou dans ma liste « jamais », même s'il est très tendance.
- La tenue sûre n'utilise aucune tendance. Les maximums sont respectés.
- Une tendance dépassée perd la moitié de son effet, puis tout. Teste avec de fausses dates.
- Deux pièces rouges n'ont pas le bonus « touche de rouge ».
- Un vêtement sans motif ni matière ne provoque ni erreur ni phrase fausse.
- Chaque phrase affichée est vraie pour la tenue montrée.
- « Refaire un look » donne un bon résultat sur 6 looks fabriqués : 2 faisables, 2 approchants, 2 impossibles.
- Une sauvegarde de l'ancienne version se restaure sans perte. L'app marche toujours sans réseau.
- Les nouveaux écrans sont regardés en captures à la taille iPhone (390 × 844) et PC (1440 × 900), en clair et en sombre.

# Le bilan

Mets à jour le site construit dans `docs/`, écris `notes/BILAN-TENDANCES.md`, puis termine par le même texte ici, en moins de 20 lignes :

1. Ce qui est ajouté et vérifié.
2. Combien de tenues sur 24 sont meilleures, pareilles ou moins bonnes, avec trois exemples.
3. Ce qui n'est pas testé. Un vrai iPhone et mes vrais vêtements en font partie.
4. Ton avis franc : quelles règles sont utiles et lesquelles sont surtout décoratives.
5. Ce que je dois faire pour avoir la nouvelle version : faire une sauvegarde dans l'app, fusionner la branche, attendre quelques minutes, rouvrir l'app et toucher « Mettre à jour ».

Commence maintenant.
