# Boussole trading

Application web de trading crypto à court terme : des calls de 3 jours maximum avec entrée, TP, SL et taille, et le détail de chaque gain.

- **Sonar** : trois fois par jour (0 h, 8 h et 16 h UTC), compare les 50 cryptos les plus échangées et vend ou achète les plus nettes, cinq au maximum (72 h maximum, SL à 4 ATR, TP à 12 ATR).
- **Ressac** : vend une crypto qui s'est envolée d'un coup avec un volume énorme, puis rend plus de la moitié de sa hausse, seulement quand le bitcoin est en baisse (48 h maximum).
- **Piège** : achète une crypto agitée qui repasse au-dessus de son plus bas d'hier, quand le marché chute et que beaucoup de cryptos font pareil, sauf si le Sonar la voit baisser (24 h maximum).
- **Éclair** : achète les grosses chutes pendant une panique du marché (48 h maximum).

Dérive, l'ancienne quatrième stratégie, a été retirée le 25 décembre 2026 : elle ne rapportait presque rien.

La liste des cryptos suivies est recalculée chaque jour : les 50 plus échangées des 30 derniers jours (les 20 premières pour Piège, les 30 premières pour Éclair), parmi celles qui ont un contrat à terme sur Binance.

- `index.html` : toute l'application. Les prix viennent de l'API publique de Binance.
- `sw.js`, `manifest.webmanifest`, `icon-*.png` : installation sur téléphone et ouverture hors connexion.

Le portefeuille saisi reste dans le navigateur, rien n'est envoyé.

Les résultats affichés viennent d'un test sur les prix passés. Ils ne garantissent rien et ne sont pas un conseil en investissement.

## Le Sonar

`alertes/sonar.js` calcule 138 mesures par crypto (élan, volume, agitation, place dans ses extrêmes, lien au bitcoin, rang parmi les 50, état du marché). `alertes/arbres.json` contient huit modèles d'arbres de décision : quatre estiment le gain d'une vente, quatre celui d'un achat. La note est la différence des deux moyennes, en nombre de SL. Au-delà de 0,45 (en plus ou en moins), c'est un call.

- Modèles en service : appris sur les prix de 2019 au 20 décembre 2026.
- Test affiché dans l'app : modèles réentraînés tous les 6 mois, sur le passé seulement, avec 6 jours d'écart. Ils n'ont jamais vu la période où ils sont jugés.
- Résultat net moyen par trade dans ce test : 2021 (second semestre) +1,6 %, 2022 +1,0 %, 2023 +0,3 %, 2024 +1,4 %, 2025 +1,2 %, 2026 +1,1 %.
- Limites : le seuil, le TP, le SL, la durée et la mise ont été choisis en voyant toutes ces années. Le financement de décembre 2026 n'était pas encore publié, il est compté à zéro. Un modèle figé fin 2023 gagne encore sur chaque semestre, mais trois fois moins en 2026 : il faut le réentraîner environ tous les 6 mois (voir `entrainement/LISEZMOI.md`).

## Alertes

Le robot `alertes/robot.js` vérifie le marché deux fois par heure et ouvre un ticket quand une des quatre règles donne un call. GitHub envoie alors un e-mail. Seuls les tickets ouverts par `github-actions` sont de vraies alertes.

## Avis permanent

Sans call, l'app donne quand même un avis long ou short sur les 50 cryptos : c'est la note du Sonar à cette heure, même quand elle est faible. Dans le test 2026, frais compris : avis net +1,73 % par trade, moyen +0,67 %, faible −0,16 %. L'avis le plus net est noté toutes les 4 heures, à part dans l'historique (`A`).

## Historique réel

`historique.json` contient tous les calls depuis le 25 décembre 2026 à 3 h UTC, à la mise en ligne de ces règles : entrée, TP, SL, heure où ils ont été notés, prix et raison de fermeture. Le robot l'écrit et l'app le lit. Un call noté n'est plus modifié, sauf pour le fermer. L'historique précédent, ouvert trois heures plus tôt, ne contenait aucun call. Une heure manquée est rattrapée au passage suivant (9 jours au plus). L'historique des commits garde les dates. C'est un compte fictif, les prix sont ceux de Binance.

## Moteur

`alertes/ct.js` (Ressac, Piège, liste du jour et taille des positions), `alertes/ecl.js` (Éclair) et `alertes/sonar.js` contiennent les règles, `alertes/journal.js` tient l'historique. L'app et le test utilisent le même code.

## Crédits

Scène 3D : [three.js](https://threejs.org) (licence MIT, © three.js authors). Typographies : Gasoek One et Familjen Grotesk (licence SIL OFL 1.1).
