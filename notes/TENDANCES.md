# Mettre à jour les tendances

Tout est dans un seul fichier : `src/data/tendances.ts`. Une tendance = une fiche. Rien d'autre à toucher dans l'app.

## Quand le faire

Deux fois par an suffit, vers mars et septembre. Si tu ne fais rien, ce n'est pas grave : après sa date de fin, une tendance perd la moitié de son effet pendant 3 mois, puis plus rien. L'app continue avec les astuces.

## Ajouter une tendance

1. Trouve une source datée (magazine, Pinterest Predicts). Écris l'idée avec tes mots : pas de photo, pas de légende, pas de nom de créateur.
2. Ajoute la source dans la liste `S`, en haut du fichier.
3. Ajoute la fiche dans `TENDANCES`.
4. Ajoute une tenue qui la respecte dans `LOOKS` (`tests/unit/style-outils.ts`). Le test vérifie que la fiche la reconnaît.
5. Lance `npm run check`, `npm test`, puis `npm run build`.

### Exemple (inventé, à ne pas garder)

La source :

```ts
exemple: { nom: 'Magazine Exemple', date: '1 septembre 2027', url: 'https://example.com/velours' },
```

La fiche :

```ts
{
  id: 'velours', nom: 'Pantalon en velours', styles: ['vintage', 'preppy'], saison: 'froid', fin: '2028-03-31', sources: [S.exemple], force: 0.5,
  explication: 'Un pantalon en velours, avec un pull.',
  phrase: '{0} en velours et {1} : une tenue douce et chaude.',
  pieces: [{ types: ['pantalon'], matieres: ['velours'] }, { types: ['pull'] }],
},
```

La tenue de test :

```ts
velours: { style: 'vintage', list: [g('pantalon', C.marron, { material: 'velours' }), g('pull', C.ecru), g('bottines', C.marron)] },
```

## Les champs

| Champ | Sens |
|---|---|
| `id` | Nom court, unique, qui ne change jamais (tes pouces et tes réglages y sont attachés) |
| `nom`, `explication`, `phrase` | Textes de l'app. `{0}`, `{1}` deviennent « ton pull écru », dans l'ordre de `pieces` |
| `styles` | Où elle peut servir |
| `pieces` | Une ligne par vêtement : `types`, `familles` ou `couleurs`, `motifs`, `matieres`, `details`, `coupes` |
| `minimum` | Combien de lignes suffisent (sinon toutes) |
| `reste` | `'neutre'` ou `'uni'` : ce que doit être le reste de la tenue |
| `saison` | `'froid'` (octobre à mars) ou `'chaud'` (avril à septembre) |
| `force` | De 0 à 1. Mets 0.5 pour une tendance sage |
| `sec` | `true` : jamais sous la pluie |
| `fin` | Dernier jour de plein effet. C'est ton estimation |

Les valeurs possibles sont dans `src/types.ts`. Une information inconnue sur un vêtement ne compte jamais comme vraie. Exception : un vêtement sans motif renseigné est « uni » par défaut, donc ne demande pas `motifs: ['uni']`. Et si une pièce va mal avec le style, aucune règle ne s'applique à la tenue. N'utilise pas la largeur du jean : les sources ne sont pas d'accord.

## Modifier ou retirer

- **Prolonger :** change `fin`, et ajoute la nouvelle source.
- **Couper pour toi seulement :** dans l'app, Réglages, « Astuces et tendances ».
- **Retirer pour de bon :** efface la fiche et sa ligne dans `LOOKS`. Tes anciens pouces restent sans effet. Le plus simple est quand même de la laisser vieillir.

Les astuces qui durent sont à part, dans `src/data/astuces.ts`.
