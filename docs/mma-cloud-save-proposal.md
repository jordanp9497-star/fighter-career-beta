# Sauvegarde cloud et deux slots — architecture implémentée

## Statut au 18 août 2026

Le client, l’authentification par lien magique, les deux slots locaux, la migration de l’ancienne sauvegarde, la synchronisation avec détection de conflit et le schéma RLS sont implémentés. Il reste à exécuter la migration `supabase/migrations/202608180001_create_career_saves.sql` dans le projet Supabase avant le test multi-appareils réel.

## État actuel

- Application React/Vite sans serveur applicatif.
- Une sauvegarde MMA JSON versionnée dans `localStorage` (`fighter-career-progress-v2`).
- Le contenu nécessaire au cloud est déjà regroupé dans `CareerProgress` : progression, attributs, badges, historique, palmarès et décisions.

## Solution légère recommandée

Supabase convient au projet actuel : client JavaScript directement dans Vite, authentification et base Postgres dans un même service, sans serveur Node séparé à maintenir.

Authentification initiale recommandée : lien magique par e-mail. Les fournisseurs sociaux pourront être ajoutés ensuite sans changer le modèle de sauvegarde.

## Modèle de données minimal

Table `career_saves` :

- `id uuid primary key`
- `user_id uuid not null references auth.users(id) on delete cascade`
- `slot smallint not null check (slot between 1 and 2)`
- `save_version integer not null`
- `career_id text not null`
- `fighter_name text not null`
- `summary jsonb not null`
- `payload jsonb not null`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`
- `unique (user_id, slot)`

Le couple `user_id + slot` impose deux emplacements fixes sans risque d’écraser une autre carrière. Une création utilise uniquement un slot libre ; la suppression reste une action explicite.

## Sécurité

Activer Row Level Security sur `career_saves`. Les politiques `select`, `insert`, `update` et `delete` doivent toutes vérifier que l’utilisateur est authentifié et que `auth.uid() = user_id`.

La clé publique/publishable peut être utilisée dans Vite. Une clé `service_role` ne doit jamais être placée dans le navigateur.

## Synchronisation

1. Continuer à sauvegarder localement immédiatement pour une expérience hors ligne.
2. Après chaque mutation stabilisée, envoyer la sauvegarde au slot cloud avec un debounce.
3. Au démarrage, comparer `updated_at` local et cloud.
4. En cas de divergence réelle, afficher les deux dates et demander laquelle conserver.
5. À la première connexion, proposer d’importer la carrière locale dans un slot libre ; ne jamais l’écraser automatiquement.
6. Conserver `save_version` et exécuter les migrations existantes après téléchargement du JSON.

## Ordre d’implémentation

1. Créer le projet Supabase et fournir `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`.
2. Ajouter le client et l’écran d’authentification.
3. Créer la table, ses contraintes et les politiques RLS.
4. Extraire l’accès `localStorage` derrière un service de sauvegarde local/cloud.
5. Ajouter le sélecteur de deux slots au menu.
6. Tester import local, reconnexion, conflit, suppression et isolation entre deux comptes.

Références officielles :

- https://supabase.com/docs/guides/auth/quickstarts/react
- https://supabase.com/docs/guides/database/postgres/row-level-security
