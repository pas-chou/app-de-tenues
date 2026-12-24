# Mission

Construis cette nuit, sans moi, une app web complète et gratuite qui m'aide à m'habiller chaque matin. Je dors : personne ne répondra avant demain. Travaille en autonomie, étape par étape, jusqu'au bout.

L'app doit réussir trois choses :

1. **Me conseiller à partir du style que je veux ce jour-là**, avec mes vêtements à moi.
2. **Me montrer la tenue avec mes vraies photos**, détourées et posées les unes sur les autres, comme une tenue étalée à plat.
3. **Tenir compte de la vraie vie :** le linge sale, la météo et mes vêtements répartis entre deux maisons.

J'ai un iPhone et un PC, pas de Mac. Écris l'app et tes messages en français simple, sans jargon.

# Règles de la nuit

**Tu ne t'arrêtes pas pour me demander quelque chose.**
- Ne pose aucune question et n'attends aucun « ok ». Quand il y a un choix à faire, prends l'option la plus simple et la plus sûre, puis note-la dans `notes/DECISIONS.md` avec la raison en une phrase.
- Enchaîne les étapes dans l'ordre. Ne termine pas ton tour tant qu'il reste une étape que tu peux faire.
- Si un point bloque après 3 essais différents, écris-le dans `notes/BLOQUE.md` (ce que tu as essayé, l'erreur, ce qu'il faudrait), mets une solution de secours simple et passe à la suite.
- Si une action est refusée par les autorisations, ne la répète pas et ne la contourne pas. Trouve une autre façon permise, ou note-la pour demain.

**Rien de payant, rien à créer.**
- Aucun service payant, aucune API facturée, aucun essai gratuit, aucun compte, aucune clé. Aucun appel à une IA depuis l'app.
- Bibliothèques gratuites avec une licence qui permet cet usage. Note chaque bibliothèque et sa licence dans `notes/LICENCES.md`. Évite la licence AGPL.

**Rien de détruit, rien de privé.**
- Travaille seulement dans ce dépôt et sur ta branche. Ne supprime rien qui existait avant toi, ne réécris pas l'historique, ne fusionne pas toi-même.
- Le dépôt est public. N'y mets aucune photo de moi ou de mes vêtements, aucun nom, aucune ville, aucun planning réel. Pas de données personnelles dans les exemples ni dans les messages de commit.

**Tu peux être coupé à tout moment.**
- Juste après avoir lu ce message, enregistre-le en entier dans `notes/PROMPT.md`, crée un `CLAUDE.md` court avec ces règles, et un `notes/AVANCEMENT.md` avec la liste des étapes.
- À la fin de chaque étape, et au moins toutes les 45 minutes : tests, mise à jour de `notes/AVANCEMENT.md`, commit, puis push. Du travail non envoyé est du travail perdu.
- Si tu reprends après une coupure, lis d'abord `notes/AVANCEMENT.md` et l'historique git, puis continue à la première étape non finie. Ne recommence pas de zéro.
- Chaque étape doit laisser une app qui s'ouvre et qui marche, même si la suite n'est jamais faite.
- N'utilise pas de sous-agents en parallèle : ils consomment plus vite la limite de mon abonnement.

**Tu ne dis que ce que tu as vérifié.** « Terminé » veut dire : lancé, parcouru, regardé en capture d'écran. Sinon, écris « pas testé ».

# Choix techniques

- App web installable (PWA), en TypeScript strict avec Vite. Interface légère, avec peu de dépendances.
- **Aucun serveur.** Tout est enregistré dans le téléphone, avec IndexedDB : vêtements, photos, réglages, tenues portées. Demande au navigateur un stockage durable (`navigator.storage.persist()`).
- **Mise en ligne par GitHub Pages, dossier `/docs` de la branche principale.** Le site construit va donc dans `docs/`, et il est inclus dans les commits. Ajoute un fichier `docs/.nojekyll`. Tous les chemins sont relatifs, car l'adresse sera du type `https://nom.github.io/depot/`. N'utilise pas GitHub Actions pour la mise en ligne. Je l'activerai moi-même demain.
- Tout est servi par l'app elle-même : polices, modèle de détourage, scripts. La seule adresse extérieure autorisée est celle de la météo.
- Après la première ouverture, l'app marche sans réseau. Quand une nouvelle version existe, elle propose « Mettre à jour » sans perdre les données. Prévois des migrations de la base dès le début.
- Mets à jour les versions des bibliothèques d'après leur documentation, pas de mémoire.

# L'app en détail

## 1. Premier lancement

1. **Je choisis mes styles.** Huit grandes cartes illustrées, dessinées pour l'app en SVG : décontracté, streetwear, chic, minimaliste, preppy, vintage, sportif, tout sombre. J'en touche au moins un. L'app conseille d'en prendre 2 ou 3.
2. **Ce que je ne veux jamais porter :** couleurs et types de vêtements. Je peux passer.
3. **Mes deux maisons :** deux noms modifiables, « Maison 1 » et « Maison 2 » au départ, puis un calendrier de 14 jours à toucher, qui se répète. Je peux passer et choisir la maison chaque matin.
4. **Ma ville pour la météo.** Je peux passer.
5. **Mes premiers vêtements,** ou « Voir un exemple rempli » pour essayer sans rien enregistrer.

Moins de 2 minutes, retour possible, reprise au même endroit si je ferme. Tout se modifie ensuite dans les réglages.

## 2. Ajouter un vêtement

- Prendre une photo, en choisir une, ou en choisir plusieurs d'un coup.
- Gère les photos d'iPhone : orientation, grande taille, format HEIC si le navigateur sait l'ouvrir, sinon un message clair. Réduis à 1600 px maximum. Recréer l'image enlève aussi la position GPS.
- **Détourage dans le téléphone, gratuit.** Solution conseillée : `onnxruntime-web` avec le modèle U²-Net-p. Il est dans le paquet npm `@rmbg/model-u2netp`, fichier `u2netp.onnx`, 4,6 Mo. Le projet d'origine, U-2-Net, est sous licence Apache 2.0. Télécharge le paquet, copie le fichier dans l'app et n'exécute pas de script d'installation. Entrée 320 × 320, puis agrandis le masque, adoucis les bords et garde la plus grande forme. Fais le calcul dans un Web Worker pour ne pas figer l'écran.
- Secours si le modèle ne marche pas : enlever un fond uni à partir des bords de l'image.
- **Une gomme et un pinceau** au doigt pour corriger le détourage, avec annuler. C'est important, car le détourage se trompera parfois.
- Garde aussi la photo d'origine réduite, pour pouvoir refaire le détourage.
- L'app devine la couleur principale à partir des pixels du vêtement. Je touche ensuite le type. Le reste est facultatif : nom, motif, coupe (ample, normale, près du corps), chaleur, niveau d'habillé, maison. Deux gestes doivent suffire.
- Conseil affiché avant la première photo : vêtement à plat, bien étalé, manches écartées, fond uni d'une autre couleur, lumière du jour, toujours à la même distance.

## 3. L'aperçu : mes photos les unes sur les autres

C'est l'écran le plus important à soigner. Pas de 3D, pas de mannequin, pas d'image inventée.

- Une toile verticale au fond neutre. Les photos détourées sont placées comme une tenue à plat : chapeau en haut, haut, bas qui commence sous le haut, chaussures en bas, écharpe au cou.
- **Ordre des couches, du fond vers l'avant :** bas, haut, pull, veste ou manteau, écharpe, chapeau. Les chaussures sont en bas, sans être cachées.
- **Échelles cohérentes.** Comme les photos sont prises de plus ou moins loin, ne te fie pas à leur taille. Coupe chaque image au bord du vêtement, puis donne-lui une hauteur réelle selon son type. Valeurs de départ en cm : t-shirt et polo 70, chemise 76, sweat et pull 68, veste 72, manteau 105, pantalon et jean 102, short 48, jupe 60, robe 100, chaussures 28 de large, casquette 26 de large, bonnet 22 de large, écharpe 80. Un même vêtement garde toujours la même taille.
- La veste couvrirait tout le haut. Décale-la donc un peu sur le côté par défaut, pour qu'on voie ce qu'il y a dessous. Un bouton permet de la mettre bien par-dessus ou de la cacher.
- **Je peux ajuster chaque pièce au doigt :** glisser, pincer pour agrandir, tourner un peu, passer devant ou derrière. Des boutons plus et moins existent aussi, pour le PC et l'accessibilité. Le réglage de taille d'un vêtement est gardé pour toutes les tenues. Sa position est gardée pour cette tenue. Bouton « Remettre comme avant ».
- Ombre légère et réaliste sous chaque pièce, pour donner l'impression de vêtements posés.
- Un vêtement sans photo apparaît en dessin SVG de la bonne couleur, à la même échelle.
- Bouton pour enregistrer l'image de la tenue.

## 4. Le matin

Choisir ma tenue en moins de 30 secondes, d'une seule main.

1. **« Quel style aujourd'hui ? »** Mes styles favoris en grand, les autres en dessous.
2. Météo et maison du jour déjà remplies, modifiables d'un geste.
3. **Trois tenues vraiment différentes :** une sûre, une travaillée, une osée. Elles ne partagent jamais le même haut et le même bas à la fois. S'il n'y a pas assez de vêtements propres, l'app en montre moins et le dit.
4. Je touche une tenue, je vois l'aperçu en grand, je peux changer une seule pièce.
5. Une explication courte et utile, écrite à partir des règles : ce qui fait le style, pourquoi les couleurs vont ensemble, ce qui est moins dans le ton.
6. Si ma garde-robe ne permet pas le style demandé, l'app le dit : « il te manque surtout un pantalon et des chaussures habillées ».
7. **« Je mets ça »** enregistre la tenue et compte les utilisations. Toujours annulable.
8. Pouce haut ou bas sur une tenue. Les associations que j'aime remontent, les autres descendent. Une page montre ce que l'app a retenu, et je peux l'effacer.

## 5. Le moteur de style, uniquement des règles

- **Règles qui ne se discutent pas :** propre, dans la maison du jour, adapté à la météo, pas dans ma liste « jamais », tenue complète avec un haut et un bas (ou une robe) et des chaussures si j'en ai.
- **Une fiche par style, dans un seul fichier facile à modifier :** poids de chaque type de vêtement, couleurs aimées et évitées, motifs, coupe, niveau d'habillé, pièces clés, phrase de présentation.
- **Une note par tenue :** accord avec le style, harmonie des couleurs (neutres, ton sur ton, une couleur forte, deux couleurs proches ou opposées), contraste entre haut et bas, un seul motif fort, volumes équilibrés, chaleur adaptée, variété par rapport aux 10 derniers jours, pouces.
- Même garde-robe, même jour et même style donnent les mêmes propositions, sauf si je demande « Trois autres ».

## 6. Le linge sale

- Chaque vêtement compte ses utilisations et passe au sale tout seul. Départ : t-shirt, chemise, polo, maillot et robe après 1 fois ; jogging, short et jupe après 2 ; sweat et pantalon après 3 ; jean et pull après 4 ; écharpe après 5 ; veste, manteau, chaussures et chapeaux jamais. Modifiable pour chaque vêtement.
- Un geste pour mettre au sale ou au propre. « Machine faite » par maison. Tout est annulable.
- Alerte avant la panne : « plus que 2 hauts propres ici ».

## 7. Les deux maisons

- Un vêtement qui est dans l'autre maison n'est jamais proposé.
- Je peux changer de maison pour une seule journée sans casser le calendrier.
- Au changement de maison, l'app demande ce que j'ai emporté, avec la dernière tenue portée déjà cochée.
- La veille, elle dit ce qui manque là-bas et propose quoi mettre dans le sac.
- Textes neutres partout. Aucune raison n'est donnée ni demandée pour les deux maisons.

## 8. Météo

- Open-Meteo, gratuit et sans clé pour un usage non commercial, avec mention de la source. Utilise le ressenti du matin et de l'après-midi, la pluie et le vent.
- Sans réseau ou sans ville : je choisis froid, doux ou chaud, et pluie ou non. L'app ne doit jamais rester bloquée à cause de la météo.

## 9. Mes données

- Tout reste dans l'appareil. Dis-le clairement dans l'app : le téléphone et le PC ne sont pas synchronisés, et effacer l'app efface tout.
- **Un bouton « Sauvegarder »** crée un fichier unique avec toutes les données et les photos. **« Restaurer »** le relit, sur le téléphone ou le PC, après avoir montré ce qu'il contient. Teste l'aller-retour complet.
- Rappel discret une fois par mois si je n'ai pas fait de sauvegarde.

## 10. Le look

- Une app de mode soignée : mes photos sont les héros, l'interface s'efface. Une seule famille de police avec du caractère, une couleur d'accent, beaucoup d'air.
- Pas de dégradé violet, pas de cartes toutes identiques, pas d'emojis comme icônes, pas de slogans.
- iPhone d'abord : boutons de 44 px minimum, champs en 16 px pour éviter le zoom, encoche et barre du bas respectées, mode clair et sombre. Sur PC, l'écran large est vraiment utilisé.
- Chaque écran a un état vide, un chargement et une erreur utile. Animations courtes, coupées si le téléphone demande moins de mouvement.

# Les étapes

1. **Base :** projet, notes, stockage, navigation, premier lancement, vêtements sans photo, exemple rempli, premier site dans `docs/`.
2. **Moteur de style et écran du matin,** avec linge sale et deux maisons. Tests automatiques sur les règles, avec une garde-robe d'exemple de 40 vêtements et les 8 styles : jamais un vêtement sale, jamais de l'autre maison, tenues complètes, annulation exacte, calendrier juste au changement d'heure.
3. **Photos et détourage,** avec gomme et pinceau.
4. **Aperçu superposé** avec réglage au doigt.
5. **Météo, sauvegarde et restauration, installation et marche sans réseau.**
6. **Relecture exigeante :** ouvre chaque écran en taille iPhone (390 × 844) et PC (1440 × 900), en clair et en sombre. Regarde tes captures, liste les 15 choses les plus faibles, corrige-les. Relis ensuite les 24 tenues proposées pour l'exemple, 3 par style, et corrige les règles qui donnent de mauvaises tenues.
7. **S'il reste du temps :** 200 vêtements sans saccade, accessibilité, petits détails. N'invente pas de nouvelles grandes fonctions.

Pour les photos de test, fabrique toi-même des images de vêtements sur des fonds variés (uni, bois, drap froissé). Ne télécharge pas de photos protégées. Teste avec Playwright et un navigateur si c'est possible ici. Sinon, note-le.

# Le bilan de demain matin

Écris `notes/BILAN.md` et termine par le même texte dans la discussion, en moins de 25 lignes :

1. Ce qui marche et que tu as vérifié.
2. Ce qui n'est pas testé. Un vrai iPhone et de vraies photos de vêtements en font forcément partie.
3. Ce qui est bloqué ou faible, avec ton avis honnête.
4. Mes étapes pour l'ouvrir sur l'iPhone, une par ligne : fusionner la branche dans la branche principale, puis Settings > Pages > Deploy from a branch > branche principale > `/docs` > Save, attendre quelques minutes, ouvrir l'adresse dans Safari, puis Partager > Sur l'écran d'accueil. **Dis-moi d'ouvrir l'app depuis l'écran d'accueil avant d'ajouter mes vêtements,** car ses données sont séparées de celles de Safari.
5. Les 5 choses à essayer en premier.

Commence maintenant par l'étape 1.
