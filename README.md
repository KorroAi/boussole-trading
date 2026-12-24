# Boussole trading

Application web qui dit chaque jour quoi acheter ou vendre, en crypto et en or, selon six stratégies au choix.

- `index.html` : toute l'application, dont l'onglet Éclair (achats de panique avec TP et SL). Les prix viennent de l'API publique de Binance.
- `sw.js`, `manifest.webmanifest`, `icon-*.png` : installation sur téléphone et ouverture hors connexion.

Le portefeuille saisi reste dans le navigateur, rien n'est envoyé.

Les résultats affichés viennent d'un test sur les prix passés. Ils ne garantissent rien et ne sont pas un conseil en investissement.

## Alertes

Le robot `alertes/robot.js` vérifie le marché environ trois fois par heure et ouvre un ticket quand Éclair donne un achat. GitHub envoie alors un e-mail. Seuls les tickets ouverts par `github-actions` sont de vraies alertes.

## Crédits

Scène 3D : [three.js](https://threejs.org) (licence MIT, © three.js authors). Typographies : Gasoek One et Familjen Grotesk (licence SIL OFL 1.1).
