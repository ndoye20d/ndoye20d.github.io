# Observatoire de la migration irrégulière au départ du Sénégal – base de données

Éditeur : Impact ON · Site : https://ndoye20d.github.io/observatoire-migration/ (onglet « Données »)
Contact : ndoye20d@gmail.com

## Contenu
- `observatoire_migration_base.xlsx` : toutes les tables, le dictionnaire et le journal des versions dans un classeur.
- `base_complete.json` : métadonnées, dictionnaire et tables dans un seul fichier.
- `csv/*.csv` : une table par fichier (séparateur `;`, UTF-8).
- `*.json` : une table par fichier.
- `dictionnaire.json`, `metadonnees.json`, `journal.json`, `lieux_reference.json` (référentiel des lieux et de leurs alias).

## Licence
Creative Commons Attribution 4.0 International (CC BY 4.0) – https://creativecommons.org/licenses/by/4.0/deed.fr
Réutilisation libre, y compris commerciale, à condition de citer la source.

## Citation recommandée
Voir `metadonnees.json` (champ `citation`), par exemple :
Impact ON (2026). Observatoire de la migration irrégulière au départ du Sénégal – base de données, version AAAA-MM-JJ. https://ndoye20d.github.io/observatoire-migration/

## Précautions
Les bilans humains sont provisoires et peuvent diverger selon les sources (voir `statut_validation`).
Les témoignages sont anonymisés : aucun nom de personne n'est publié.

## Mise à jour
Les fichiers sont régénérés par `scripts/build_base.py` à chaque mise à jour des données.
