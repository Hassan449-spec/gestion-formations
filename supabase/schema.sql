-- ============================================================================
-- Schéma Supabase pour l'application de Gestion de Formations
-- Tables : cursus, syllabus, cohortes, seances + Trigger de progression + Storage
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Table CURSUS (Filières : E-commerce / IA, Formats : Groupe 3 mois / Individuel 1 mois)
create table if not exists public.cursus (
  id uuid primary key default gen_random_uuid(),
  filiere text not null check (filiere in ('E-commerce', 'IA')),
  format text not null check (format in ('Groupe', 'Individuel')),
  duree_mois integer not null check (duree_mois in (1, 3)),
  titre text not null,
  description text,
  nombre_seances_total integer not null default 8,
  created_at timestamptz not null default now(),
  unique (filiere, format)
);

-- 2. Table SYLLABUS (Modules prévus par séance pour chaque cursus)
create table if not exists public.syllabus (
  id uuid primary key default gen_random_uuid(),
  cursus_id uuid not null references public.cursus(id) on delete cascade,
  ordre_seance integer not null check (ordre_seance > 0),
  titre_module text not null,
  objectifs text,
  duree_heures numeric(4,1) not null default 2.0,
  unique (cursus_id, ordre_seance)
);

-- 3. Table COHORTES (Groupes ou élèves actifs avec date de début et progression %)
create table if not exists public.cohortes (
  id uuid primary key default gen_random_uuid(),
  cursus_id uuid not null references public.cursus(id) on delete restrict,
  nom text not null,
  type text not null check (type in ('Groupe', 'Individuel')),
  date_debut date not null,
  jours_semaine integer[] not null default '{1,3}', -- 0=Dim, 1=Lun, 2=Mar, 3=Mer, 4=Jeu, 5=Ven, 6=Sam
  heure_debut time not null default '18:00',
  statut text not null default 'Actif' check (statut in ('Actif', 'Terminé', 'En pause')),
  progression_pct numeric(5,2) not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Table SEANCES (Liées à l'agenda)
create table if not exists public.seances (
  id uuid primary key default gen_random_uuid(),
  cohorte_id uuid not null references public.cohortes(id) on delete cascade,
  syllabus_id uuid references public.syllabus(id) on delete set null,
  ordre_seance integer not null check (ordre_seance > 0),
  date_seance date not null,
  heure_debut time not null default '18:00',
  sujet_etudie text not null,
  notes_formateur text,
  statut text not null default 'Planifiée' check (statut in ('Planifiée', 'Réalisée', 'Annulée')),
  pieces_jointes jsonb not null default '[]'::jsonb,
  realisee_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_seances_cohorte_id on public.seances(cohorte_id);
create index if not exists idx_seances_date_seance on public.seances(date_seance);
create index if not exists idx_syllabus_cursus_id on public.syllabus(cursus_id);

-- ============================================================================
-- Trigger : Calcul automatique de progression_pct sur cohortes
-- ============================================================================
create or replace function public.recalculate_cohorte_progression()
returns trigger
language plpgsql
as $$
declare
  target_cohorte_id uuid;
  total_count integer;
  done_count integer;
  new_pct numeric(5,2);
begin
  target_cohorte_id := coalesce(new.cohorte_id, old.cohorte_id);

  select
    count(*) filter (where statut <> 'Annulée'),
    count(*) filter (where statut = 'Réalisée')
  into total_count, done_count
  from public.seances
  where cohorte_id = target_cohorte_id;

  if total_count > 0 then
    new_pct := round((done_count::numeric / total_count::numeric) * 100, 2);
  else
    new_pct := 0;
  end if;

  update public.cohortes
  set
    progression_pct = new_pct,
    statut = case when new_pct >= 100 then 'Terminé' else statut end
  where id = target_cohorte_id;

  return null;
end;
$$;

drop trigger if exists trg_recalculate_cohorte_progression on public.seances;
create trigger trg_recalculate_cohorte_progression
after insert or update or delete on public.seances
for each row execute function public.recalculate_cohorte_progression();

-- ============================================================================
-- Storage Bucket pour les pièces jointes (PDF, slides)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('seances-files', 'seances-files', true)
on conflict (id) do nothing;

-- Politiques RLS permissives pour démarrage rapide (à restreindre avec Auth en prod)
alter table public.cursus enable row level security;
alter table public.syllabus enable row level security;
alter table public.cohortes enable row level security;
alter table public.seances enable row level security;

create policy "Allow all on cursus" on public.cursus for all using (true) with check (true);
create policy "Allow all on syllabus" on public.syllabus for all using (true) with check (true);
create policy "Allow all on cohortes" on public.cohortes for all using (true) with check (true);
create policy "Allow all on seances" on public.seances for all using (true) with check (true);

create policy "Public read seances-files" on storage.objects
  for select using (bucket_id = 'seances-files');
create policy "Public upload seances-files" on storage.objects
  for insert with check (bucket_id = 'seances-files');
create policy "Public delete seances-files" on storage.objects
  for delete using (bucket_id = 'seances-files');

-- ============================================================================
-- Données initiales : 4 Cursus + Syllabus complets
-- ============================================================================
insert into public.cursus (filiere, format, duree_mois, titre, description, nombre_seances_total)
values
  ('E-commerce', 'Groupe', 3, 'E-commerce Mastery — Cohorte Groupe (3 mois)', 'Formation complète en groupe : branding, Shopify, acquisition Meta/TikTok Ads, CRO et logistique.', 24),
  ('E-commerce', 'Individuel', 1, 'E-commerce Sprint — Coaching Individuel (1 mois)', 'Accompagnement 1-to-1 intensif pour lancer et scaler sa boutique e-commerce en 4 semaines.', 8),
  ('IA', 'Groupe', 3, 'IA & Automatisation — Cohorte Groupe (3 mois)', 'Parcours collectif : Prompt Engineering, agents IA, RAG, automatisation n8n/Make et déploiement produit.', 24),
  ('IA', 'Individuel', 1, 'IA Intensive — Coaching Individuel (1 mois)', 'Mentorat personnalisé sur-mesure : cas d''usage métier, API LLM et workflows automatisés.', 8)
on conflict (filiere, format) do nothing;

-- Syllabus E-commerce Groupe (24 séances)
insert into public.syllabus (cursus_id, ordre_seance, titre_module, objectifs, duree_heures)
select c.id, s.ordre, s.titre, s.obj, 2.0
from public.cursus c
cross join (values
  (1, 'Fondamentaux du E-commerce & Modèles économiques', 'Comprendre les modèles D2C, dropshipping, POD et marque propre.'),
  (2, 'Recherche de niche & Validation produit', 'Analyser la demande, la concurrence et la marge nette.'),
  (3, 'Positionnement de marque & Storytelling', 'Définir l''avatar client, la proposition de valeur et l''identité visuelle.'),
  (4, 'Sourcing fournisseurs & Négociation', 'Identifier des fournisseurs fiables et sécuriser les délais.'),
  (5, 'Architecture boutique Shopify — Partie 1', 'Configuration domaine, catalogue, collections et navigation.'),
  (6, 'Architecture boutique Shopify — Partie 2', 'Pages produits haute conversion, bundles et applications clés.'),
  (7, 'Copywriting & Fiches produits persuasives', 'Rédiger des descriptions orientées bénéfices et preuves sociales.'),
  (8, 'Paiements, Fiscalité & Mentions légales', 'Configurer Stripe/PayPal, TVA et conformité RGPD.'),
  (9, 'Création de visuels & UGC qui convertissent', 'Scripts vidéo courts, hooks visuels et direction artistique.'),
  (10, 'Meta Ads : Structure de compte & Pixel', 'Installer CAPI/Pixel et structurer campagnes CBO/ABO.'),
  (11, 'Meta Ads : Lancement & Analyse des métriques', 'Lire CPM, CTR, CPC, ROAS et prendre des décisions data.'),
  (12, 'Meta Ads : Scaling horizontal & vertical', 'Dupliquer les créas gagnantes et maîtriser le budget.'),
  (13, 'TikTok Ads & Contenu organique viral', 'Formats natifs TikTok, Spark Ads et tendances.'),
  (14, 'Google Ads Shopping & Search', 'Flux Merchant Center et capture d''intention d''achat.'),
  (15, 'Email Marketing & Automatisations Klaviyo', 'Séquences panier abandonné, bienvenue et post-achat.'),
  (16, 'CRO : Audit UX & Optimisation du tunnel', 'Heatmaps, tests A/B et réduction de la friction checkout.'),
  (17, 'Logistique, 3PL & Gestion des retours', 'Automatiser l''expédition et transformer les retours en rétention.'),
  (18, 'Service Client & Fidélisation (LTV)', 'Scripts SAV, programmes de parrainage et abonnements.'),
  (19, 'Pilotage financier & Trésorerie E-commerce', 'Compte de résultat mensuel, cashflow et seuil de rentabilité.'),
  (20, 'Influence Marketing & Partenariats créateurs', 'Sourcing micro-influenceurs, briefs et suivi ROI.'),
  (21, 'Expansion internationale & Multi-devises', 'Localisation, traductions et marchés européens.'),
  (22, 'Audit collectif des boutiques — Session 1', 'Revue critique et plan d''action personnalisé.'),
  (23, 'Audit collectif des boutiques — Session 2', 'Optimisation finale des campagnes avant lancement.'),
  (24, 'Demo Day & Feuille de route 90 jours', 'Présentation des résultats et plan de croissance.')
) as s(ordre, titre, obj)
where c.filiere = 'E-commerce' and c.format = 'Groupe'
on conflict (cursus_id, ordre_seance) do nothing;

-- Syllabus E-commerce Individuel (8 séances)
insert into public.syllabus (cursus_id, ordre_seance, titre_module, objectifs, duree_heures)
select c.id, s.ordre, s.titre, s.obj, 2.0
from public.cursus c
cross join (values
  (1, 'Audit initial, Niche & Offre irrésistible', 'Valider le produit phare et le positionnement prix.'),
  (2, 'Setup Shopify express & Branding', 'Mettre en ligne une boutique claire et rassurante.'),
  (3, 'Fiches produits, Offres & Checkout CRO', 'Maximiser le panier moyen et le taux de conversion.'),
  (4, 'Production créative & Angles marketing', 'Préparer 5 à 10 créas prêtes pour la diffusion.'),
  (5, 'Lancement Meta Ads / TikTok Ads', 'Paramétrer le tracking et lancer les premiers tests.'),
  (6, 'Lecture des KPIs & Itérations créatives', 'Couper les pertes et renforcer les angles rentables.'),
  (7, 'Emailing Klaviyo & Rétention client', 'Activer les flux automatisés essentiels.'),
  (8, 'Plan de scaling & Bilan personnalisé', 'Feuille de route autonome sur 3 mois.')
) as s(ordre, titre, obj)
where c.filiere = 'E-commerce' and c.format = 'Individuel'
on conflict (cursus_id, ordre_seance) do nothing;

-- Syllabus IA Groupe (24 séances)
insert into public.syllabus (cursus_id, ordre_seance, titre_module, objectifs, duree_heures)
select c.id, s.ordre, s.titre, s.obj, 2.0
from public.cursus c
cross join (values
  (1, 'Panorama de l''IA Générative & Cas d''usage', 'Comprendre LLM, multimodalité, coûts et limites.'),
  (2, 'Prompt Engineering avancé & Structuration', 'Few-shot, Chain-of-Thought, sorties JSON fiables.'),
  (3, 'Écosystème des modèles (Gemini, GPT, Claude, Open-Source)', 'Choisir le bon modèle selon latence, coût et qualité.'),
  (4, 'APIs LLM : Premiers appels en Python / TypeScript', 'Gérer clés API, streaming, retries et tokens.'),
  (5, 'Function Calling & Outils structurés', 'Connecter un modèle à des APIs et bases de données.'),
  (6, 'Bases vectorielles & Embeddings', 'Comprendre la recherche sémantique et le chunking.'),
  (7, 'Architecture RAG (Retrieval-Augmented Generation)', 'Construire un assistant connecté à des documents privés.'),
  (8, 'Évaluation & Fiabilité des systèmes RAG', 'Mesurer la pertinence et limiter les hallucinations.'),
  (9, 'Automatisation No-Code / Low-Code avec n8n', 'Créer des workflows déclenchés par webhooks et emails.'),
  (10, 'Agents IA autonomes & Orchestration multi-étapes', 'Boucles d''action, mémoire et validation humaine.'),
  (11, 'IA Multimodale : Vision, Audio & Documents PDF', 'Extraire des données structurées depuis factures et vidéos.'),
  (12, 'Génération d''images & Vidéo pour le marketing', 'Workflows créatifs automatisés et cohérence de marque.'),
  (13, 'Fine-tuning vs Prompting vs RAG', 'Critères techniques et économiques pour choisir.'),
  (14, 'Sécurité, Confidentialité & RGPD en IA', 'Anonymisation, garde-fous et prévention des prompt injections.'),
  (15, 'UX des applications IA & Interfaces conversationnelles', 'Streaming UI, citations sources et feedback utilisateur.'),
  (16, 'Déploiement Backend & Serverless (Next.js / Supabase)', 'Mettre en production une app IA avec pgvector.'),
  (17, 'Monitoring, Observabilité & Maîtrise des coûts', 'Suivre la consommation de tokens et la latence.'),
  (18, 'IA pour la Productivité & les Équipes Ops', 'Copilotes internes pour support, ventes et RH.'),
  (19, 'Monétisation & Offre de services IA', 'Packager et pricer une prestation d''automatisation IA.'),
  (20, 'Projet fil rouge — Architecture & Cadrage', 'Définir les specs de l''application IA de chaque groupe.'),
  (21, 'Projet fil rouge — Développement & Intégration', 'Implémentation des workflows et tests bout-en-bout.'),
  (22, 'Projet fil rouge — Debug & Optimisation', 'Amélioration de la précision et gestion des cas limites.'),
  (23, 'Répétition générale & Pitch technique', 'Préparer la démonstration live.'),
  (24, 'Demo Day & Certification IA', 'Présentation devant jury et prochaines étapes.')
) as s(ordre, titre, obj)
where c.filiere = 'IA' and c.format = 'Groupe'
on conflict (cursus_id, ordre_seance) do nothing;

-- Syllabus IA Individuel (8 séances)
insert into public.syllabus (cursus_id, ordre_seance, titre_module, objectifs, duree_heures)
select c.id, s.ordre, s.titre, s.obj, 2.0
from public.cursus c
cross join (values
  (1, 'Diagnostic métier & Sélection des cas d''usage IA', 'Identifier les gains de temps à plus fort ROI.'),
  (2, 'Maîtrise du Prompting & Assistants personnalisés', 'Créer des prompts réutilisables et structurés.'),
  (3, 'Connexion aux données (RAG & Base documentaire)', 'Interroger PDF, Notion ou Drive sans hallucination.'),
  (4, 'Automatisation de workflows (n8n / Make / API)', 'Automatiser la prospection, le support ou le reporting.'),
  (5, 'Intégration API LLM dans un outil concret', 'Construire un prototype fonctionnel adapté au besoin.'),
  (6, 'Fiabilisation, Sécurité & Gestion des erreurs', 'Tester les cas limites et encadrer les sorties.'),
  (7, 'Déploiement & Prise en main par l''utilisateur', 'Mise en production et documentation claire.'),
  (8, 'Bilan, ROI mesuré & Roadmap d''évolution', 'Plan d''autonomie et prochaines automatisations.')
) as s(ordre, titre, obj)
where c.filiere = 'IA' and c.format = 'Individuel'
on conflict (cursus_id, ordre_seance) do nothing;
