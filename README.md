# FormaManager — Gestion de Formations (Next.js + Tailwind + Supabase)

Application de gestion de formations pour les filières **E-commerce** et **IA**, sous deux formats :
- **Groupes (3 mois)** — 24 séances
- **Individuels (1 mois)** — 8 séances

## Base de données Supabase (4 tables)
Le script SQL complet se trouve dans `supabase/schema.sql` :
1. `cursus` : filières (`E-commerce`, `IA`) et formats (`Groupe`, `Individuel`).
2. `syllabus` : modules prévus par séance (`ordre_seance`, `titre_module`, `objectifs`).
3. `cohortes` : groupes ou élèves actifs avec `date_debut`, `jours_semaine` et `progression_pct` (recalculé automatiquement par un trigger PostgreSQL).
4. `seances` : séances liées à l'agenda (`date_seance`, `sujet_etudie`, `statut`, `pieces_jointes`).
5. **Storage** : bucket `seances-files` pour les pièces jointes (PDF, slides).

## Installation & Connexion Supabase
1. Créez un projet sur [Supabase](https://supabase.com) et exécutez `supabase/schema.sql` dans **SQL Editor**.
2. Copiez `.env.local.example` vers `.env.local` et renseignez vos clés :
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://votre-projet.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=votre-cle-anon-publique
   ```
   *(Sans `.env.local`, l'application fonctionne automatiquement en **Mode Démo** avec sauvegarde `localStorage`.)*
3. Lancez le serveur de développement :
   ```bash
   npm run dev
   ```
