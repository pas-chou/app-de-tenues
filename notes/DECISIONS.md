# Décisions prises seul

- **Dépôt local, sans envoi sur GitHub.** Aucun dépôt n'existait pour cette app, et créer un dépôt public demande ton accord.
- **Auteur des commits neutre** (« App de tenues »), car le dépôt sera public.
- **Preact et idb seulement**, plus onnxruntime-web pour le détourage : l'app reste légère.
- **TypeScript 6 au lieu de 7** : la version 7 plante sur ce PC quand le chemin du dossier est très long.
- **Types ajoutés : blazer, bottines, sandales.** Le style chic et la météo en ont besoin.
- **Un sweat ou un pull compte comme un haut**, avec ou sans t-shirt dessous.
- **Une seule tenue par jour.** « Je mets ça » une deuxième fois remplace la première et rend ses utilisations.
- **Annuler plus tard ne resalit pas** un vêtement lavé entre-temps.
- **Détourage : on garde aussi une forme qui fait au moins le quart de la plus grande.** Sinon, une paire de chaussures perdrait une chaussure.
- **Fond très uni : le bord calculé sur la photo remplace celui du modèle** s'ils sont presque identiques, car il est plus net.
- **Recherche de ville par Open-Meteo aussi** (`geocoding-api.open-meteo.com`), avec une position arrondie à environ 1 km.
- **Sans ville ni réseau, le temps est choisi d'après la saison** et se corrige d'un geste.
- **La sauvegarde est un fichier ZIP** : il s'ouvre partout, et les photos restent récupérables même sans l'app.
- **Restaurer remplace tout.** Mélanger deux garde-robes créerait des doublons.
- **Tenues au doigt : toucher d'abord la pièce, puis la glisser.** Sinon, la page ne pourrait plus défiler.
- **Une tenue portée remplace l'écran du choix** pour la journée, avec « Changer de tenue ».
- **« Remettre comme avant » remet aussi les tailles de départ** des pièces de cette tenue. C'est annulable.
