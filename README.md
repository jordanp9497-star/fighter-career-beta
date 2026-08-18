# Fighter Career

Une première page d'accueil pour un futur jeu de navigateur, créée avec React, Vite, TypeScript et CSS.

## Lancer le projet

1. Ouvrez un terminal dans le dossier du projet.
2. Installez les dépendances avec `npm install`.
3. Lancez le serveur de développement avec `npm run dev`.
4. Ouvrez dans votre navigateur l'adresse affichée dans le terminal, généralement `http://localhost:5173`.

Pour arrêter le serveur, retournez dans le terminal et appuyez sur `Ctrl + C`.

## Diagnostic du recrutement UTC

Pour afficher dans la console du navigateur la route étudiée, les statistiques et les éventuels cooldowns à chaque combat GFL :

```js
localStorage.setItem('fighter-career-debug-recruitment', '1')
```

Remplacez `1` par `0` pour désactiver ces logs.

## Diagnostic des ceintures

Pour journaliser dans la console la migration des ceintures et des règnes d’une ancienne sauvegarde :

```js
localStorage.setItem('fighter-career-debug-championships', '1')
```

Rechargez ensuite la carrière. Remplacez `1` par `0` pour désactiver ce diagnostic.
