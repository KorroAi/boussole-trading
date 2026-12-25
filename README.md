# Boussole trading

Application web de trading crypto à court terme : des calls de 48 heures maximum avec entrée, TP, SL et taille, et le détail de chaque gain.

- **Ressac** : vend une crypto qui s'est envolée d'un coup avec un volume énorme, puis rend plus de la moitié de sa hausse, seulement quand le bitcoin est en baisse (48 h maximum).
- **Dérive** : vend à découvert une crypto calme qui recommence à baisser, quand au moins trois indices tombent en même temps (48 h maximum).
- **Piège** : achète une crypto agitée qui repasse au-dessus de son plus bas d'hier, quand le marché chute et que beaucoup de cryptos font pareil (24 h maximum).
- **Éclair** : achète les grosses chutes pendant une panique du marché (48 h maximum).

La liste des cryptos suivies est recalculée chaque jour : les 50 plus échangées des 30 derniers jours (les 20 premières pour Dérive et Piège, les 30 premières pour Éclair), parmi celles qui ont un contrat à terme sur Binance.

- `index.html` : toute l'application. Les prix viennent de l'API publique de Binance.
- `sw.js`, `manifest.webmanifest`, `icon-*.png` : installation sur téléphone et ouverture hors connexion.

Le portefeuille saisi reste dans le navigateur, rien n'est envoyé.

Les résultats affichés viennent d'un test sur les prix passés. Ils ne garantissent rien et ne sont pas un conseil en investissement.

## Alertes

Le robot `alertes/robot.js` vérifie le marché deux fois par heure et ouvre un ticket quand une des quatre règles donne un call. GitHub envoie alors un e-mail. Seuls les tickets ouverts par `github-actions` sont de vraies alertes.

## Avis permanent

Sans call, l'app donne quand même un avis long ou short sur les 20 plus grandes cryptos, avec TP (6 ATR), SL (3 ATR), durée (48 h) et raisons (`alertes/avis.js`). C'est un modèle linéaire réglé sur 2024-2025. Jugé sur 2026, frais compris : +0,15 % par trade pour l'avis le plus net toutes les 6 heures, −0,15 % en moyenne sur les 20 cryptos. Réglé sur 2024 seul, il perd en 2025 (−0,40 %). Ce n'est donc pas un avantage prouvé. Les avis sont notés à part dans l'historique (`A`).

## Historique réel

`historique.json` contient tous les calls depuis le 25 décembre 2026 : entrée, TP, SL, heure où ils ont été notés, prix et raison de fermeture. Le robot l'écrit et l'app le lit. Un call noté n'est plus modifié, sauf pour le fermer. Les règles d'Éclair ont changé le 25 décembre 2026 (30 cryptos, TP à 5 ATR, 48 h, mise plus petite), avant le premier call noté. Une heure manquée est rattrapée au passage suivant (9 jours au plus). L'historique des commits garde les dates. C'est un compte fictif, les prix sont ceux de Binance.

## Moteur

`alertes/ct.js` (Ressac, Dérive, Piège, liste du jour et taille des positions) et `alertes/ecl.js` (Éclair) contiennent les règles, `alertes/journal.js` tient l'historique. L'app et le test utilisent le même code.

## Crédits

Scène 3D : [three.js](https://threejs.org) (licence MIT, © three.js authors). Typographies : Gasoek One et Familjen Grotesk (licence SIL OFL 1.1).
