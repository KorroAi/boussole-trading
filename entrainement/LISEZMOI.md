# Réentraîner le Sonar

À refaire environ tous les 6 mois. Dans le test, un Sonar figé fin 2023 gagne encore sur chaque semestre jusqu'en décembre 2026, mais moins en 2026 que le même réentraîné tous les 6 mois : +0,6 % contre +1,0 % par trade, soit +34 % contre +104 % sur l'année (Sonar seul, mise de 0,5 %).

À savoir : jusqu'au 25 décembre 2026, une erreur de nom de fichier faisait ignorer le financement d'avant 2024. Les modèles en service ont été appris ainsi. Réappris avec le financement complet, ils donnent le même résultat (0,18 fois la mise par trade, dans les deux cas). Les étapes 1 et 3 sont corrigées, et l'étape 3 s'arrête maintenant s'il manque des fichiers.

Il faut Python (numpy, pandas, requests, lightgbm 4.7), Node 22 et environ 2 Go de disque. `DONNEES` est le dossier de travail.

| Étape | Script | Ce qu'il fait |
| --- | --- | --- |
| 1 | `1_listes.py` | listes du jour de 2018 à 2023, à partir des bougies journalières |
| 2 | `2_telecharge.py partie total` | bougies d'une heure au comptant, archive publique de Binance |
| 3 | `3_prepare.py` | réunit tout dans `b/<crypto>.bin` et `b/<crypto>.fund`, `listes.json`, `btcj.json` |
| 4 | `4_tableau.js début fin d/<nom>` | une ligne par crypto toutes les 4 h : 138 mesures (`alertes/sonar.js`) et le vrai résultat des trades |
| 5 | `5_test_glissant.py` | test honnête : réapprend tous les 6 mois sur le passé seulement, puis prévoit la suite |
| 6 | `6_apprend.py` | les huit modèles en service |
| 7 | `7_compacte.py` | écrit `alertes/arbres.json` |

Les étapes 1 à 3 partent de fichiers préparés avant elles. Pour les refaire de zéro :

- `all/<PAIRE>.csv` : bougies journalières au comptant (date, ouverture, haut, bas, clôture, volume en $) ;
- `x10/f1h0/<PAIRE>.npy` : bougies des contrats, pour savoir quand chacun a existé ;
- `fund0/<PAIRE>.npy` et `viv/<crypto>.fund` : financement réel ;
- `viv/<crypto>.bin` : bougies d'une heure à partir de 2024 (six nombres de 64 bits par ligne : heure en ms, ouverture, haut, bas, clôture, volume en $) ;
- `vivant.json` : listes du jour à partir de 2024 (`{date: [50 cryptos]}`).

Pour une mise à jour, il suffit de prolonger `b/`, `listes.json` et `btcj.json`, puis de reprendre à l'étape 4.

Les huit modèles (`FIN` est le premier jour non utilisé) :

```sh
export DONNEES=/chemin/des/donnees FIN=2026-12-21
for s in "as1 s" "al1 l"; do python 6_apprend.py $s 1 2019-01-01 tout 1; done
for s in "as21 s" "al21 l"; do python 6_apprend.py $s 1 2020-10-01 tout 1; done
for s in "pe1 s" "alpe l"; do NL=6 MD=5000 NR=300 python 6_apprend.py $s 1 2019-01-01 tout 1; done
for s in "s21 s" "als2 l"; do python 6_apprend.py $s 1 2019-01-01 sans200 1; done
python 7_compacte.py
```

Avant de remplacer les modèles en service, relancer le test glissant et vérifier que le dernier semestre, jamais vu, reste gagnant.
