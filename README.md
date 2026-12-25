# Boussole trading

Application web de trading crypto à court terme : des calls de 3 jours maximum avec entrée, TP, SL et taille, et le détail de chaque gain.

- **Sonar** : trois fois par jour (0 h, 8 h et 16 h UTC), compare les 50 cryptos les plus échangées et vend ou achète les plus nettes, cinq au maximum (72 h maximum, SL à 4 ATR, TP à 12 ATR).
- **Ressac** : vend une crypto qui s'est envolée d'un coup avec un volume énorme, puis rend plus de la moitié de sa hausse, seulement quand le bitcoin est en baisse (48 h maximum).
- **Piège** : achète une crypto agitée qui repasse au-dessus de son plus bas d'hier, quand le marché chute et que beaucoup de cryptos font pareil, sauf si le Sonar la voit baisser (24 h maximum).
- **Éclair** : achète les grosses chutes pendant une panique du marché (48 h maximum).

**Seulement les calls nets** : si aucune note ne dépasse le seuil, l'app ne donne aucun call, et certains jours n'en ont pas. Le 25 décembre 2026, une règle qui ajoutait des calls plus faibles pour en avoir trois par jour a été essayée puis retirée : presque le même gain dans le test 2026, mais 60 % de trades perdants en plus. Les deux calls sortis avec cette règle (MEME et INIT) restent dans l'historique, avec `q: 1`.

Dérive, l'ancienne quatrième stratégie, a été retirée le 25 décembre 2026 : elle ne rapportait presque rien.

La liste des cryptos suivies est recalculée chaque jour : les 50 plus échangées des 30 derniers jours (les 20 premières pour Piège, les 30 premières pour Éclair), parmi celles qui ont un contrat à terme sur Binance.

- `index.html` : toute l'application. Les prix viennent de l'API publique de Binance.
- `sw.js`, `manifest.webmanifest`, `icon-*.png` : installation sur téléphone et ouverture hors connexion.

Le portefeuille saisi reste dans le navigateur, rien n'est envoyé.

Les résultats affichés viennent d'un test sur les prix passés. Ils ne garantissent rien et ne sont pas un conseil en investissement.

## Ce qu'il faut retenir

Le 25 décembre 2026, sept contrôles menés par des IA séparées ont attaqué la stratégie, puis deux relectures. Aucun expert humain n'a vérifié. Elle gagne encore, mais bien moins que ce que l'app affichait la veille (+306 % en 2026, en Normal).

Gain médian sur un an, départs entre juillet 2021 et décembre 2026, frais de Kraken compris :

| | Prudent | Normal | Fort |
| --- | --- | --- | --- |
| Réglages choisis après coup, sans jamais dormir | +65 % | +165 % | +266 % |
| Réglages choisis à l'époque (« à l'aveugle »), sans jamais dormir | +15 % | +31 % | +49 % |
| **À l'aveugle, trois passages par jour** | **+9 %** | **+19 %** | **+28 %** |
| À l'aveugle, avec des erreurs courantes (hypothèse) | +4 % | +7 % | +11 % |
| À l'aveugle, trois passages par jour, avantage réduit de moitié | +4 % | +8 % | +12 % |
| Pire chute du test (réglages d'aujourd'hui, depuis juillet 2021) | −19 % | −35 % | −49 % |


Trois derniers mois du test (24 septembre au 23 décembre 2026) :

| | Prudent | Normal | Fort |
| --- | --- | --- | --- |
| Réglages choisis après coup, sans jamais dormir | +28 % | +64 % | +106 % |
| À l'aveugle, sans jamais dormir | +15 % | +31 % | +48 % |
| À l'aveugle, trois passages par jour | +9 % | +19 % | +28 % |

Ces trois mois sont exceptionnels : depuis 2021, près de neuf périodes de trois mois sur dix ont fait moins bien, et environ une sur huit a perdu.

- Un mois sur trois finit en perte. Avec trois passages par jour, environ un an sur quatorze aussi.
- « À l'aveugle » veut dire : réglages rechoisis tous les 6 mois avec les seules données connues à cette date. Les idées des quatre stratégies, elles, viennent d'aujourd'hui : même ce test reste flatteur.
- Les calls d'une même heure vont presque toujours dans le même sens : cinq calls valent un ou deux paris.
- Elle gagne surtout quand le marché est agité, et presque rien quand il est calme.
- Le compte peut rester presque deux ans sous son dernier sommet.
- « Trois passages » veut dire 8 h, 13 h et 19 h à Paris, avec un compte Kraken. Une heure plus tard à chaque fois, il reste +5 %, +11 % et +17 %. Sur OKX, le gain est divisé par deux.
- Avant impôt. Après 31,4 %, il reste environ +6 %, +13 % et +20 % par an.
- Un SL n'est pas garanti : il peut s'exécuter bien plus loin quand le prix saute.
- Les règles et les mises sont figées depuis le 25 décembre 2026. Le seul juge est maintenant `historique.json`, et il faut environ 3 000 calls, soit environ trois ans, pour en être sûr.

## Poche Extrême

Un deuxième compte, séparé du premier, avec des mises 8 fois plus grosses qu'en Normal et un levier ×2 au maximum (`CT.lv.x`). Il est fait pour une petite somme qu'on accepte de perdre en entier. Mêmes calls, même historique.

Test à l'aveugle, calls pris à l'heure (0, 8 et 16 h UTC), frais compris, avant impôt, départs entre juillet 2021 et décembre 2025 :

| Sur un an | Gain médian | Double à un moment | Perd la moitié à un moment |
| --- | --- | --- | --- |
| La stratégie marche comme dans le test | +71 % | 60 % | 5 % |
| Avantage réduit de moitié | −53 % | 6 % | 69 % |
| Aucun avantage | −86 % | 0 % | 97 % |

Compte médian parmi dix, ouvert le 1er janvier : +102 % en 2022, +53 % en 2023, +169 % en 2024, +57 % en 2025, +64 % en 2026 (au 23 décembre, après une chute de 54 %). Selon les horaires de passage testés, 2026 va de +31 % à +115 % : cet écart est surtout du hasard. La première version affichait +120 % par an, mesurés à des horaires qui tombaient bien. Avec les réglages d'aujourd'hui et sans jamais dormir, le test est tombé de 80 % en mai 2022.

## Mises

Part du capital perdue si un SL est touché (`alertes/ct.js`, objet `lv`) :

| | Prudent | Normal | Fort |
| --- | --- | --- | --- |
| Sonar, vente | 0,25 % | 0,5 % | 0,75 % |
| Sonar, achat, et avis sans call | 0,125 % | 0,25 % | 0,375 % |
| Ressac | 0,375 % | 0,75 % | 1,125 % |
| Piège | 0,75 % | 1,5 % | 2,25 % |
| Éclair | 0,5 % | 1 % | 1,5 % |
| Si tous les SL sautent ensemble | 7,5 % | 15 % | 22,5 % |
| Levier maximum | 1 | 2 | 3 |

Une position ne dépasse jamais 25, 50 ou 75 % du capital. Ce qui n'est pas prouvé seul (achats du Sonar, Ressac) reçoit une demi-mise. Avant le 25 décembre 2026, Éclair risquait 3 % par trade sans plafond : le même test perdait alors 62 % en deux jours en mai 2022.

## Le Sonar

`alertes/sonar.js` calcule 138 mesures par crypto (élan, volume, agitation, place dans ses extrêmes, lien au bitcoin, rang parmi les 50, état du marché). `alertes/arbres.json` contient huit modèles d'arbres de décision : quatre estiment le gain d'une vente, quatre celui d'un achat. La note est la différence des deux moyennes, en nombre de SL. Au-delà de 0,45 (en plus ou en moins), c'est un call.

- Modèles en service : appris sur les prix de 2019 au 20 décembre 2026.
- Test affiché dans l'app : modèles réentraînés tous les 6 mois, sur le passé seulement, avec 6 jours d'écart. Ils n'ont jamais vu la période où ils sont jugés.
- Résultat net moyen par trade dans ce test : 2021 (second semestre) +1,6 %, 2022 +1,0 %, 2023 +0,3 %, 2024 +1,4 %, 2025 +1,2 %, 2026 +1,1 %.
- Limites : le seuil, le TP, le SL, la durée et la mise ont été choisis en voyant toutes ces années. Avec des réglages choisis à l'époque, le gain moyen par trade tombe à +0,6 %. Sur treize semestres testés depuis juillet 2020, le Sonar en a perdu deux : début 2021 (−0,6 % par trade) et fin 2023 (−0,35 %). Le financement de décembre 2026 n'était pas encore publié, il est compté à zéro.
- Un modèle figé fin 2023 gagne encore sur chaque semestre, mais presque deux fois moins par trade en 2026 (+0,6 % contre +1,0 %) : il faut le réentraîner environ tous les 6 mois (voir `entrainement/LISEZMOI.md`).

## Alertes

Le robot `alertes/robot.js` vérifie le marché deux fois par heure et ouvre un ticket quand une des quatre règles donne un call. GitHub envoie alors un e-mail. Seuls les tickets ouverts par `github-actions` sont de vraies alertes.

## Avis permanent

Sans call, l'app donne quand même un avis long ou short sur les 50 cryptos : c'est la note du Sonar à cette heure, même quand elle est faible. Dans le test, depuis juillet 2021 et frais compris : avis net +0,8 % par trade, moyen +0,6 %, faible +0,1 %, c'est-à-dire rien. L'avis le plus net est noté toutes les 4 heures, à part dans l'historique (`A`).

## Historique réel

`historique.json` contient tous les calls depuis le 25 décembre 2026 à 3 h UTC, à la mise en ligne de ces règles : entrée, TP, SL, heure où ils ont été notés, prix et raison de fermeture. Le robot l'écrit et l'app le lit. Le 25 décembre, avant le premier call, les mises ont été réduites. Le même jour, après les deux premiers calls, l'app est passée aux calls nets seulement. Un call noté n'est plus modifié, sauf pour le fermer. L'historique précédent, ouvert trois heures plus tôt, ne contenait aucun call. Une heure manquée est rattrapée au passage suivant (9 jours au plus). L'historique des commits garde les dates. C'est un compte fictif, les prix sont ceux de Binance.

## Moteur

`alertes/ct.js` (Ressac, Piège, liste du jour et taille des positions), `alertes/ecl.js` (Éclair) et `alertes/sonar.js` contiennent les règles, `alertes/journal.js` tient l'historique. L'app et le test utilisent le même code.

## Crédits

Scène 3D : [three.js](https://threejs.org) (licence MIT, © three.js authors). Typographies : Gasoek One et Familjen Grotesk (licence SIL OFL 1.1).
