import type { Cohorte, Cursus, Seance, SyllabusItem } from "@/types/database";
import { calculateProgression, generateSeancesSchedule } from "./scheduler";

export const MOCK_CURSUS: Cursus[] = [
  {
    id: "cur-ecom-groupe",
    filiere: "E-commerce",
    format: "Groupe",
    duree_mois: 3,
    titre: "E-commerce Mastery — Cohorte Groupe (3 mois)",
    description:
      "Formation complète en groupe : branding, Shopify, acquisition Meta/TikTok Ads, CRO et logistique.",
    nombre_seances_total: 24,
  },
  {
    id: "cur-ecom-indiv",
    filiere: "E-commerce",
    format: "Individuel",
    duree_mois: 1,
    titre: "E-commerce Sprint — Coaching Individuel (1 mois)",
    description:
      "Accompagnement 1-to-1 intensif pour lancer et scaler sa boutique e-commerce en 4 semaines.",
    nombre_seances_total: 8,
  },
  {
    id: "cur-ia-groupe",
    filiere: "IA",
    format: "Groupe",
    duree_mois: 3,
    titre: "IA & Automatisation — Cohorte Groupe (3 mois)",
    description:
      "Parcours collectif : Prompt Engineering, agents IA, RAG, automatisation n8n/Make et déploiement produit.",
    nombre_seances_total: 24,
  },
  {
    id: "cur-ia-indiv",
    filiere: "IA",
    format: "Individuel",
    duree_mois: 1,
    titre: "IA Intensive — Coaching Individuel (1 mois)",
    description:
      "Mentorat personnalisé sur-mesure : cas d'usage métier, API LLM et workflows automatisés.",
    nombre_seances_total: 8,
  },
];

const ECOM_GROUPE_TITLES = [
  ["Fondamentaux du E-commerce & Modèles économiques", "Comprendre D2C, dropshipping, POD et marque propre."],
  ["Recherche de niche & Validation produit", "Analyser la demande, la concurrence et la marge nette."],
  ["Positionnement de marque & Storytelling", "Définir l'avatar client et l'identité visuelle."],
  ["Sourcing fournisseurs & Négociation", "Identifier des fournisseurs fiables et sécuriser les délais."],
  ["Architecture boutique Shopify — Partie 1", "Configuration domaine, catalogue et collections."],
  ["Architecture boutique Shopify — Partie 2", "Pages produits haute conversion et bundles."],
  ["Copywriting & Fiches produits persuasives", "Descriptions orientées bénéfices et preuves sociales."],
  ["Paiements, Fiscalité & Mentions légales", "Configurer Stripe/PayPal, TVA et conformité RGPD."],
  ["Création de visuels & UGC qui convertissent", "Scripts vidéo courts, hooks visuels et direction artistique."],
  ["Meta Ads : Structure de compte & Pixel", "Installer CAPI/Pixel et structurer campagnes CBO/ABO."],
  ["Meta Ads : Lancement & Analyse des métriques", "Lire CPM, CTR, CPC, ROAS et décider par la data."],
  ["Meta Ads : Scaling horizontal & vertical", "Dupliquer les créas gagnantes et maîtriser le budget."],
  ["TikTok Ads & Contenu organique viral", "Formats natifs TikTok, Spark Ads et tendances."],
  ["Google Ads Shopping & Search", "Flux Merchant Center et capture d'intention d'achat."],
  ["Email Marketing & Automatisations Klaviyo", "Séquences panier abandonné, bienvenue et post-achat."],
  ["CRO : Audit UX & Optimisation du tunnel", "Heatmaps, tests A/B et réduction de la friction checkout."],
  ["Logistique, 3PL & Gestion des retours", "Automatiser l'expédition et transformer les retours."],
  ["Service Client & Fidélisation (LTV)", "Scripts SAV, programmes de parrainage et abonnements."],
  ["Pilotage financier & Trésorerie E-commerce", "Compte de résultat mensuel, cashflow et rentabilité."],
  ["Influence Marketing & Partenariats créateurs", "Sourcing micro-influenceurs, briefs et suivi ROI."],
  ["Expansion internationale & Multi-devises", "Localisation, traductions et marchés européens."],
  ["Audit collectif des boutiques — Session 1", "Revue critique et plan d'action personnalisé."],
  ["Audit collectif des boutiques — Session 2", "Optimisation finale des campagnes avant lancement."],
  ["Demo Day & Feuille de route 90 jours", "Présentation des résultats et plan de croissance."],
];

const ECOM_INDIV_TITLES = [
  ["Audit initial, Niche & Offre irrésistible", "Valider le produit phare et le positionnement prix."],
  ["Setup Shopify express & Branding", "Mettre en ligne une boutique claire et rassurante."],
  ["Fiches produits, Offres & Checkout CRO", "Maximiser le panier moyen et le taux de conversion."],
  ["Production créative & Angles marketing", "Préparer 5 à 10 créas prêtes pour la diffusion."],
  ["Lancement Meta Ads / TikTok Ads", "Paramétrer le tracking et lancer les premiers tests."],
  ["Lecture des KPIs & Itérations créatives", "Couper les pertes et renforcer les angles rentables."],
  ["Emailing Klaviyo & Rétention client", "Activer les flux automatisés essentiels."],
  ["Plan de scaling & Bilan personnalisé", "Feuille de route autonome sur 3 mois."],
];

const IA_GROUPE_TITLES = [
  ["Panorama de l'IA Générative & Cas d'usage", "Comprendre LLM, multimodalité, coûts et limites."],
  ["Prompt Engineering avancé & Structuration", "Few-shot, Chain-of-Thought, sorties JSON fiables."],
  ["Écosystème des modèles (Gemini, GPT, Claude)", "Choisir le bon modèle selon latence, coût et qualité."],
  ["APIs LLM : Premiers appels en Python / TS", "Gérer clés API, streaming, retries et tokens."],
  ["Function Calling & Outils structurés", "Connecter un modèle à des APIs et bases de données."],
  ["Bases vectorielles & Embeddings", "Comprendre la recherche sémantique et le chunking."],
  ["Architecture RAG (Retrieval-Augmented Generation)", "Assistant connecté à des documents privés."],
  ["Évaluation & Fiabilité des systèmes RAG", "Mesurer la pertinence et limiter les hallucinations."],
  ["Automatisation No-Code / Low-Code avec n8n", "Workflows déclenchés par webhooks et emails."],
  ["Agents IA autonomes & Orchestration", "Boucles d'action, mémoire et validation humaine."],
  ["IA Multimodale : Vision, Audio & PDF", "Extraire des données structurées depuis factures et vidéos."],
  ["Génération d'images & Vidéo marketing", "Workflows créatifs automatisés et cohérence."],
  ["Fine-tuning vs Prompting vs RAG", "Critères techniques et économiques pour choisir."],
  ["Sécurité, Confidentialité & RGPD en IA", "Anonymisation, garde-fous et prompt injections."],
  ["UX des applications IA & Streaming UI", "Citations sources, latence perçue et feedback."],
  ["Déploiement Serverless (Next.js / Supabase)", "Mettre en production une app IA avec pgvector."],
  ["Monitoring, Observabilité & Coûts", "Suivre la consommation de tokens et la latence."],
  ["IA pour la Productivité & Équipes Ops", "Copilotes internes pour support, ventes et RH."],
  ["Monétisation & Offre de services IA", "Packager et pricer une prestation d'automatisation IA."],
  ["Projet fil rouge — Architecture & Cadrage", "Définir les specs de l'application IA du groupe."],
  ["Projet fil rouge — Développement & Intégration", "Implémentation des workflows et tests bout-en-bout."],
  ["Projet fil rouge — Debug & Optimisation", "Amélioration de la précision et cas limites."],
  ["Répétition générale & Pitch technique", "Préparer la démonstration live."],
  ["Demo Day & Certification IA", "Présentation devant jury et prochaines étapes."],
];

const IA_INDIV_TITLES = [
  ["Diagnostic métier & Sélection des cas d'usage IA", "Identifier les gains de temps à plus fort ROI."],
  ["Maîtrise du Prompting & Assistants personnalisés", "Créer des prompts réutilisables et structurés."],
  ["Connexion aux données (RAG & Base documentaire)", "Interroger PDF, Notion ou Drive sans hallucination."],
  ["Automatisation de workflows (n8n / Make / API)", "Automatiser prospection, support ou reporting."],
  ["Intégration API LLM dans un outil concret", "Construire un prototype fonctionnel adapté."],
  ["Fiabilisation, Sécurité & Gestion des erreurs", "Tester les cas limites et encadrer les sorties."],
  ["Déploiement & Prise en main utilisateur", "Mise en production et documentation claire."],
  ["Bilan, ROI mesuré & Roadmap d'évolution", "Plan d'autonomie et prochaines automatisations."],
];

function buildSyllabus(cursusId: string, rows: string[][]): SyllabusItem[] {
  return rows.map(([titre, obj], idx) => ({
    id: `syl-${cursusId}-${idx + 1}`,
    cursus_id: cursusId,
    ordre_seance: idx + 1,
    titre_module: titre,
    objectifs: obj,
    duree_heures: 2,
  }));
}

export const MOCK_SYLLABUS: SyllabusItem[] = [
  ...buildSyllabus("cur-ecom-groupe", ECOM_GROUPE_TITLES),
  ...buildSyllabus("cur-ecom-indiv", ECOM_INDIV_TITLES),
  ...buildSyllabus("cur-ia-groupe", IA_GROUPE_TITLES),
  ...buildSyllabus("cur-ia-indiv", IA_INDIV_TITLES),
];

export function buildInitialMockState(): {
  cursus: Cursus[];
  syllabus: SyllabusItem[];
  cohortes: Cohorte[];
  seances: Seance[];
} {
  const sampleCohortes: Omit<Cohorte, "progression_pct">[] = [
    {
      id: "coh-1",
      cursus_id: "cur-ia-groupe",
      nom: "Cohorte IA Alpha (Q4)",
      type: "Groupe",
      date_debut: "2026-12-01",
      jours_semaine: [2, 4], // Mar, Jeu
      heure_debut: "18:30",
      statut: "Actif",
    },
    {
      id: "coh-2",
      cursus_id: "cur-ecom-indiv",
      nom: "Sarah Benali",
      type: "Individuel",
      date_debut: "2026-12-02",
      jours_semaine: [3, 6], // Mer, Sam
      heure_debut: "10:00",
      statut: "Actif",
    },
    {
      id: "coh-3",
      cursus_id: "cur-ecom-groupe",
      nom: "Groupe E-com Horizon",
      type: "Groupe",
      date_debut: "2026-11-16",
      jours_semaine: [1, 3], // Lun, Mer
      heure_debut: "19:00",
      statut: "Actif",
    },
  ];

  const allSeances: Seance[] = [];
  const cohortes: Cohorte[] = [];

  for (const coh of sampleCohortes) {
    const cursus = MOCK_CURSUS.find((c) => c.id === coh.cursus_id)!;
    const syl = MOCK_SYLLABUS.filter((s) => s.cursus_id === coh.cursus_id);
    const drafts = generateSeancesSchedule({
      cohorteId: coh.id,
      dateDebut: coh.date_debut,
      joursSemaine: coh.jours_semaine,
      heureDebut: coh.heure_debut,
      syllabusItems: syl,
      nombreSeancesTotal: cursus.nombre_seances_total,
    });

    // Marquer quelques séances passées comme réalisées pour illustrer la progression
    const doneLimit = coh.id === "coh-1" ? 4 : coh.id === "coh-2" ? 3 : 7;
    const seances: Seance[] = drafts.map((d, idx) => {
      const isDone = idx < doneLimit;
      return {
        ...d,
        id: `sea-${coh.id}-${d.ordre_seance}`,
        statut: isDone ? "Réalisée" : "Planifiée",
        realisee_at: isDone ? new Date().toISOString() : null,
        notes_formateur: isDone
          ? "Séance validée avec exercices pratiques et Q&A."
          : null,
        pieces_jointes:
          idx === 0
            ? [
                {
                  id: `pj-${coh.id}-1`,
                  name: "Support_Module_1.pdf",
                  url: "#demo-pdf",
                  path: "demo/Support_Module_1.pdf",
                  type: "application/pdf",
                  size: 1420000,
                  uploaded_at: new Date().toISOString(),
                },
              ]
            : [],
      };
    });

    allSeances.push(...seances);
    cohortes.push({
      ...coh,
      progression_pct: calculateProgression(seances),
    });
  }

  return {
    cursus: MOCK_CURSUS,
    syllabus: MOCK_SYLLABUS,
    cohortes,
    seances: allSeances,
  };
}
