# Audit des attributs et badges — Fighter Career

Date de l’audit : 18 août 2026  
Périmètre principal : carrière MMA (`MmaCareerGame.tsx`)  
Périmètre secondaire : moteur de carrière multisport (`CareerGame.tsx`), car il définit un autre système de badges encore présent dans le projet.

## Résumé exécutif

- Le modèle commun contient **11 attributs persistés**. La carrière MMA en dérive **5 domaines de combat non persistés**.
- Les attributs sportifs influencent réellement les rounds, mais avec des poids très différents. `Grappling` représente à la fois la lutte et le sol ; il n’existe ni attribut de lutte autonome ni attribut de puissance KO MMA.
- `Confiance` influence directement chaque round mais n’entre pas dans l’overall. `Popularité` est presque entièrement cosmétique dans la carrière MMA. `Notoriété` est centrale pour l’économie et les opportunités, mais pas pour le résultat sportif.
- La progression MMA applique le potentiel et la vitesse de développement à seulement 6 attributs (`Technique`, `Athlétisme`, `Fight IQ`, `Grappling`, `Défense`, `Résilience`). `Discipline`, `Sang-froid` et `Confiance` progressent surtout par événements et contournent ce pipeline.
- Trois familles de badges coexistent : badges de personnalité MMA, badges de carrière MMA et badges narratifs du moteur multisport. Plusieurs libellés affichés ne correspondent pas exactement aux multiplicateurs réels.
- Les 8 badges de personnalité MMA ont un effet réel. Parmi les badges de carrière MMA, les 3 badges de style et `Pépite prometteuse` ont un effet mécanique direct ; les badges d’accomplissement sont principalement honorifiques et leur mécanique repose sur un état parallèle.
- Dans le moteur multisport, seuls 3 des 8 badges narratifs ouvrent réellement une opportunité. Les 5 autres sont actuellement des récompenses d’affichage.

## 1. Stockage et architecture

Les attributs sont définis par `TraitKey` et stockés dans `TraitScores` dans `src/gameData.ts`. La base est 50 pour tous les attributs, sauf `Notoriété` à 5. La création additionne les effets du pays, du style, de l’origine, de l’adolescence, de l’entourage, du club et de l’éventuel trait rare, puis borne les valeurs entre 25 et 85 (`Notoriété` peut descendre à 0).

Dans la carrière MMA, la copie vivante est `CareerProgress.traits`. Elle est sauvegardée dans `localStorage` sous `fighter-career-progress-v2`. Il n’existe pas encore de séparation entre :

- valeur de base ;
- progression acquise ;
- bonus du pays ;
- bonus du coach ;
- bonus des badges ;
- valeur effective.

Les bonus sont actuellement appliqués directement à la valeur persistée ou comme multiplicateurs temporaires dans une formule.

## 2. Domaines MMA dérivés

| Domaine | Formule actuelle | Stocké ? |
|---|---|---|
| Striking | `(Technique × 2 + Athlétisme + Défense) / 4` | Non |
| Lutte | `(Grappling × 2 + Athlétisme + Discipline) / 4` | Non |
| Sol | `(Grappling × 2 + Fight IQ + Technique) / 4` | Non |
| Défense MMA | `(Défense × 2 + Sang-froid + Fight IQ) / 4` | Non |
| Cardio | `(Athlétisme + Résilience + Discipline) / 3` | Non |
| Overall | Moyenne des cinq domaines | Non |

Conséquence importante : `Technique`, `Grappling`, `Athlétisme` et `Défense` ont chacun plusieurs chemins vers l’overall. `Confiance`, `Popularité` et `Notoriété` n’entrent pas dans l’overall.

## 3. Audit attribut par attribut

| Attribut | Progression actuelle | Influence sur les combats MMA | Événements et carrière | État constaté |
|---|---|---|---|---|
| Technique | Création, choix d’entraînement, expérience de combat, équipe striking, événements | Poids double dans Striking ; contribue au Sol ; définit la qualité des plans striking et certaines finitions | Overall, plafonds sportifs, accès aux ligues et titres via l’overall ; conversion en puissance/technique pour le gala de boxe | Central et fonctionnel |
| Athlétisme | Création, entraînement, expérience, événements ; baisse après 38 ans | Striking, Lutte et Cardio ; énergie ; puissance du crossover boxe et adaptation au changement de poids | Overall, accès sportif, récupération indirecte | Très central, probablement surpondéré |
| Fight IQ | Création, entraînement, expérience, plan sol/contre, bonus de coach ; augmente parfois après 38 ans | Sol et Défense ; plans tactiques ; préparation anti-lutte ; ring IQ du gala de boxe | Overall, certains événements, progression et traits narratifs | Central et fonctionnel |
| Grappling / Combat au sol | Création, entraînement, expérience, équipe lutte/sol, événements | Poids double dans **Lutte** et dans **Sol** ; projections et soumissions | Overall, accès sportif | Central mais surchargé : lutte et JJB ne peuvent pas diverger |
| Défense | Création, entraînement, expérience, plans contre ; baisse après 38 ans | Striking et poids double dans Défense MMA ; anti-lutte ; défense boxe | Overall, accès sportif, événements | Central et fonctionnel |
| Discipline | Création et événements ; pas de gain systématique par expérience ; hors liste des six attributs d’entraînement MMA | Lutte et Cardio | Overall, décisions de camp, personnalité initiale, prérequis de badges dans l’ancien moteur | Utile mais progression incohérente avec les attributs centraux |
| Sang-froid | Création, événements, cohérence des réactions ; augmente parfois après 38 ans | Défense MMA ; ring IQ boxe | Overall, réactions narratives, gestion de carrière | Utile mais sans progression sportive systématique |
| Résilience | Création, entraînement, expérience et événements ; baisse après 38 ans | Cardio ; défense/cardio du gala de boxe | Overall, blessures et arcs narratifs indirects | Utile, mais ne modifie pas directement les dégâts encaissés dans le moteur MMA |
| Confiance | Création, résultats, événements, badge Pépite | Modificateur direct de round : `(Confiance − 50) × 0,04` ; puissance boxe | Réactions, conséquences des séries de défaites | Réellement utile, mais absent de l’overall et du plafond d’entraînement principal |
| Popularité | Création et très nombreux choix médias/lifestyle ; bonus BMF | Aucun effet direct ; absente des domaines et de l’overall | Presque aucune lecture mécanique de sa valeur dans `MmaCareerGame` ; la célébrité, les sponsors et les abonnés lisent surtout la Notoriété | **Quasi cosmétique en MMA** |
| Notoriété | Création, combats, finitions, médias, lifestyle, titres | Aucun effet sportif direct | Bourses, sponsors, abonnés, star tier, offres GFL/UTC, événements, BMF, legacy | Centrale pour la carrière, clairement distincte de la performance |

## 4. Progression actuelle

### En carrière MMA

- Les choix appliquent directement leurs effets aux attributs.
- Les gains positifs de seulement six attributs sportifs sont multipliés par la vitesse de développement, les blessures et l’identité de carrière.
- Le plafond dépend du stage (68 à 95), du potentiel individuel et de `Pépite prometteuse`.
- L’expérience d’un combat fait progresser légèrement Technique, Grappling, Défense, Athlétisme, Résilience et Fight IQ. Le plan dominant ajoute un focus cohérent.
- Une faiblesse travaillée avec succès pendant un round peut gagner +1 dans la discipline liée.
- Après 38 ans, Athlétisme, Résilience et Défense déclinent ; Fight IQ et Sang-froid peuvent continuer à progresser.

### Incohérences à traiter lors de la refonte

1. Discipline, Sang-froid et Confiance sont sportivement utiles mais n’utilisent pas le même pipeline de progression que les six attributs centraux.
2. Popularité accumule de nombreux gains et pertes sans conséquence proportionnée.
3. La valeur `Grappling` empêche de construire un lutteur faible en JJB ou un spécialiste JJB faible en lutte.
4. Aucun attribut MMA dédié ne représente la puissance de frappe ou le KO power.
5. Les bonus de coach sont intégrés comme gains ponctuels et non comme bonus effectifs visibles.
6. Les spécialisations géographiques de la roadmap ne sont pas encore représentables proprement avec la structure actuelle.

## 5. Badges de personnalité MMA

Deux badges de personnalité au maximum sont actifs simultanément. Ils sont stockés dans `CareerProgress.personalityBadges` et modifient réellement les multiplicateurs de sport, médias, partenaires, fatigue, controverse, préparation et confiance du staff.

| Badge | Obtention | Effet réel | Verdict |
|---|---|---|---|
| Bad Boy | Racines de rue + Provocation 68 et 1 trash-talk, ou Provocation 62 et 2 trash-talks ; également forcé par le KO en soirée | Médias ×1,16 ; partenaires ×0,96 ; fatigue ×1,03 ; controverse ×1,12 ; préparation ×0,96 ; staff pénalisé ; ouvre la BMF après échec au titre ou comme champion UTC | Très actif |
| Professionnel modèle | Professionnalisme ≥67, Maîtrise de soi ≥60, au moins 2 réactions professionnelles | Sport ×1,04 ; partenaires ×1,05 ; médias ×0,94 ; fatigue ×0,94 ; controverse ×0,88 ; préparation ×1,05 ; staff fortement favorisé | Très actif |
| Showman | Spectacle ≥66 et au moins 2 réactions showmanship ; peut être forcé par un événement | Sport ×0,97 ; médias ×1,15 ; partenaires ×1,10 ; fatigue ×1,06 ; préparation ×0,97 ; staff légèrement pénalisé | Très actif |
| Fidèle aux siens | Loyauté ≥67 et au moins 2 réactions loyales | Partenaires ×1,08 ; fatigue ×0,97 ; controverse ×0,90 ; préparation ×1,02 ; staff fortement favorisé | Très actif |
| Conquérant | Ambition ≥67 et 2 réactions ambitieuses ou 3 prises de risque | Sport ×1,04 ; médias ×1,03 ; partenaires ×1,02 ; fatigue ×1,08 ; controverse ×1,04 ; préparation ×1,05 | Très actif |
| Glace dans les veines | Maîtrise de soi ≥67 et au moins 3 réactions professionnelles/loyales | Sport ×1,02 ; médias ×0,90 ; partenaires ×0,96 ; fatigue ×0,92 ; controverse ×0,82 ; préparation ×1,04 ; staff favorisé | Très actif |
| Caméléon | Écart maximal entre scores ≤11 et au moins 4 types de réactions utilisés | Petits bonus sur sport, médias, partenaires, préparation et staff ; fatigue et controverse réduites | Actif, volontairement modéré |
| Descente aux enfers | Forcé par le choix de consommation lors de l’événement du yacht | Sport ×0,82 ; médias ×0,78 ; partenaires ×0,42 ; fatigue ×1,28 ; controverse ×1,60 ; préparation ×0,72 ; staff très fortement pénalisé ; peut raccourcir la carrière | Très actif |

### Écart interface / code

Les textes de `badgeImpacts` sont approximatifs et parfois faux : par exemple Bad Boy annonce « exposition +10 % / sponsors −8 % », alors que les multiplicateurs bruts sont actuellement +16 % et −4 %. Showman annonce +10 % / +6 %, contre +15 % / +10 % dans le code. L’interface devra afficher les valeurs réellement calculées ou utiliser une source unique.

## 6. Badges de carrière MMA

Ils sont stockés dans `CareerProgress.badges`.

| Badge | Obtention | Effet réel | Verdict |
|---|---|---|---|
| Sniper imprévisible | Style striking ; atteindre 3 points en choisissant l’improvisation/chaos | Rend l’option chaos moins risquée et lui donne un meilleur modificateur | Actif |
| Chasseur de chaos | Style sol ; même progression | Même effet mécanique que le badge striking | Actif mais non différencié |
| Architecte de cage | Style MMA polyvalent ; même progression | Même effet mécanique que les deux autres | Actif mais non différencié |
| Pépite prometteuse | 8-0 amateur et au moins 4 finitions avant la sortie du circuit amateur | Potentiel 98, développement 1,35, plafonds supérieurs, bonus immédiats, entrée/classement accélérés, seuils UTC réduits, title shot possible après 2 victoires, bonus legacy | Badge le plus structurant |
| Baddest Motherfucker | Victoire au combat BMF | Le badge texte n’est pas lu ; la ceinture et `bmfArc.status` portent les effets de legacy et de palmarès | Honorifique redondant |
| KO de la soirée | Victoire dans l’altercation jouable en soirée | Aucun test ultérieur sur ce badge | Cosmétique |
| Légende vivante | Victoire au gala mondial de boxe | Le statut du crossover, et non le badge, ouvre la suite et le legacy | Honorifique redondant |
| Double champion UTC | Victoire pour la seconde ceinture | Le statut `weightClassChallenge`, et non le badge, définit l’accomplissement | Honorifique redondant |

Le champ `forceCareerBadge` existe dans les choix narratifs mais aucune attribution supplémentaire n’est actuellement déclarée par ce mécanisme.

## 7. Badges narratifs du moteur multisport

Ce système distinct est calculé à la volée par `deriveNarrativeBadges` et affiché dans `CareerGame.tsx`.

| Badge | Condition résumée | Utilisation réelle | Verdict |
|---|---|---|---|
| Bad Boy | Infamie, Notoriété, victoires et choix provocateur | Ouvre la ceinture spéciale Apex Baddest sur la route MMA élite | Actif |
| Icône exemplaire | Professionnalisme, Discipline, Notoriété, 8 victoires et choix exemplaires | Aucun branchement mécanique trouvé | Cosmétique malgré le texte d’unlock |
| Golden Child | Origine prodige + parent exigeant + Discipline + résultats | Ouvre la sélection internationale jeunes au niveau national | Actif |
| Champion du peuple | Racines populaires + action caritative + résultats | Ouvre un main event communautaire | Actif |
| Caméléon technique | Deux sports secondaires + Fight IQ + Technique + polyvalence | Aucun branchement mécanique trouvé | Cosmétique |
| Héritier | Enfant de pro + Notoriété + résultats | Aucun branchement mécanique trouvé | Cosmétique |
| Menace silencieuse | Profil observateur/famille discrète + Sang-froid + Défense | Aucun branchement mécanique trouvé | Cosmétique |
| Espoir national | Style olympique + structure nationale + Discipline + Technique | Aucun branchement mécanique trouvé | Cosmétique |

## 8. Systèmes voisins à ne pas confondre avec les badges

- Les **traits rares innés** de `gameData.ts` ajoutent directement des attributs lors de la création.
- Les **traits de carrière gagnés** de `CareerGame.tsx` (Bosseur acharné, Élève du combat, Tête brûlée, Prédateur au sol, etc.) sont recalculés depuis les statistiques et tendances. Ils sont actuellement surtout descriptifs.
- Les **personality scores** (Provocation, Professionnalisme, Loyauté, Ambition, Maîtrise de soi, Sens du spectacle) sont six statistiques séparées des onze attributs sportifs.
- Readiness, fatigue, confiance du staff, controverse, blessures, potentiel et vitesse de développement sont des états de gameplay importants mais ne sont pas des attributs `TraitScores`.

## 9. Priorités recommandées pour les étapes suivantes

1. Définir un modèle unique `stat de base + acquis + bonus = stat effective` avant d’ajouter coachs et pays.
2. Décider si Lutte et Sol deviennent deux attributs distincts ; c’est nécessaire pour respecter les spécialisations Russie/Brésil sans ambiguïté.
3. Donner une fonction claire à Popularité ou la fusionner explicitement avec une autre métrique.
4. Faire passer Discipline, Sang-froid et Confiance par le même pipeline de progression contrôlée.
5. Centraliser les définitions de badges (condition, description, effets chiffrés, statut cosmétique) dans un registre unique.
6. Différencier les trois badges de style au lieu de leur appliquer exactement le même bonus chaos.
7. Conserver les badges d’accomplissement honorifiques, mais les déclarer comme tels dans l’interface au lieu de suggérer un bonus caché.
