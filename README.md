# Boussole trading

Application web de trading crypto à court terme : des calls de 48 heures maximum avec entrée, TP, SL et taille, et le détail de chaque gain.

- **Ressac** : vend une crypto qui s'est envolée d'un coup avec un volume énorme, puis rend plus de la moitié de sa hausse, seulement quand le bitcoin est en baisse (48 h maximum).
- **Dérive** : vend à découvert une crypto calme qui recommence à baisser, quand au moins trois indices tombent en même temps (48 h maximum).
- **Piège** : achète une crypto agitée qui repasse au-dessus de son plus bas d'hier, quand le marché chute et que beaucoup de cryptos font pareil (24 h maximum).
- **Éclair** : achète les grosses chutes pendant une panique du marché (24 h maximum).

La liste des cryptos suivies est recalculée chaque jour : les 50 plus échangées des 30 derniers jours (les 20 premières pour Dérive, Piège et Éclair), parmi celles qui ont un contrat à terme sur Binance.

- `index.html` : toute l'application. Les prix viennent de l'API publique de Binance.
- `sw.js`, `manifest.webmanifest`, `icon-*.png` : installation sur téléphone et ouverture hors connexion.

Le portefeuille saisi reste dans le navigateur, rien n'est envoyé.

Les résultats affichés viennent d'un test sur les prix passés. Ils ne garantissent rien et ne sont pas un conseil en investissement.

## Alertes

Le robot `alertes/robot.js` vérifie le marché environ trois fois par heure et ouvre un ticket quand une des quatre règles donne un call. GitHub envoie alors un e-mail. Seuls les tickets ouverts par `github-actions` sont de vraies alertes.

## Moteur

`alertes/ct.js` (Ressac, Dérive, Piège, liste du jour et taille des positions) et `alertes/ecl.js` (Éclair) contiennent les règles. L'app et le test utilisent le même code.

## Crédits

Scène 3D : [three.js](https://threejs.org) (licence MIT, © three.js authors). Typographies : Gasoek One et Familjen Grotesk (licence SIL OFL 1.1).
