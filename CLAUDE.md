# App de tenues : règles de travail

La mission complète est dans `notes/PROMPT.md`. Après une coupure : lire `notes/AVANCEMENT.md` et `git log`, puis reprendre à la première étape non finie.

- Ne pas poser de question. Choix simple et sûr, noté dans `notes/DECISIONS.md`. Blocage après 3 essais : `notes/BLOQUE.md` et solution de secours.
- Rien de payant, aucun compte, aucune clé, aucun appel à une IA. Licences dans `notes/LICENCES.md`, jamais d'AGPL.
- Dépôt public : aucune photo réelle, aucun nom, aucune ville, aucun planning, aucune donnée personnelle, même dans les commits.
- Travailler sur la branche `construction-app`. Ne pas fusionner, ne pas réécrire l'historique, ne rien supprimer d'antérieur.
- Pas de sous-agents en parallèle.
- « Terminé » = lancé, parcouru, regardé en capture. Sinon « pas testé ».
- App et messages en français simple. Seule adresse extérieure : Open-Meteo.

Commandes : `npm run dev`, `npm test`, `npm run check` (types), `npm run build` (écrit `docs/`), `npm run e2e`.
