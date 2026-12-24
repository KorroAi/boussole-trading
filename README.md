# Boussole trading

Application web de trading crypto à court terme : des calls de 48 heures maximum avec entrée, TP, SL et taille, et le détail de chaque gain.

- **Dérive** : vend à découvert une crypto calme qui recommence à baisser (48 h maximum).
- **Éclair** : achète les grosses chutes pendant une panique du marché (24 h maximum).


- `index.html` : toute l'application. Les prix viennent de l'API publique de Binance.
- `sw.js`, `manifest.webmanifest`, `icon-*.png` : installation sur téléphone et ouverture hors connexion.

Le portefeuille saisi reste dans le navigateur, rien n'est envoyé.

Les résultats affichés viennent d'un test sur les prix passés. Ils ne garantissent rien et ne sont pas un conseil en investissement.

## Alertes

Le robot `alertes/robot.js` vérifie le marché environ trois fois par heure et ouvre un ticket quand une des deux règles donne un call. GitHub envoie alors un e-mail. Seuls les tickets ouverts par `github-actions` sont de vraies alertes.

## Moteur

`alertes/ct.js` (Dérive et taille des positions) et `alertes/ecl.js` (Éclair) contiennent les règles. L'app et le test utilisent le même code.

## Crédits

Scène 3D : [three.js](https://threejs.org) (licence MIT, © three.js authors). Typographies : Gasoek One et Familjen Grotesk (licence SIL OFL 1.1).
