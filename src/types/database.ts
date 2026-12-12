export type Filiere = "E-commerce" | "IA";
export type FormatFormation = "Groupe" | "Individuel";
export type StatutCohorte = "Actif" | "Terminé" | "En pause";
export type StatutSeance = "Planifiée" | "Réalisée" | "Annulée";

export interface PieceJointe {
  id: string;
  name: string;
  url: string;
  path: string;
  type: string;
  size: number;
  uploaded_at: string;
}

export interface Cursus {
  id: string;
  filiere: Filiere;
  format: FormatFormation;
  duree_mois: number;
  titre: string;
  description: string | null;
  nombre_seances_total: number;
  created_at?: string;
}

export interface SyllabusItem {
  id: string;
  cursus_id: string;
  ordre_seance: number;
  titre_module: string;
  objectifs: string | null;
  duree_heures: number;
}

export interface Cohorte {
  id: string;
  cursus_id: string;
  nom: string;
  type: FormatFormation;
  date_debut: string; // YYYY-MM-DD
  jours_semaine: number[]; // 0=Dim .. 6=Sam
  heure_debut: string; // HH:mm ou HH:mm:ss
  statut: StatutCohorte;
  progression_pct: number;
  created_at?: string;
  cursus?: Cursus;
}

export interface Seance {
  id: string;
  cohorte_id: string;
  syllabus_id: string | null;
  ordre_seance: number;
  date_seance: string; // YYYY-MM-DD
  heure_debut: string;
  sujet_etudie: string;
  notes_formateur: string | null;
  statut: StatutSeance;
  pieces_jointes: PieceJointe[];
  realisee_at: string | null;
  created_at?: string;
  // Jointures optionnelles pour l'UI
  cohorte?: Cohorte;
  syllabus?: SyllabusItem | null;
}

export interface CreateCohorteInput {
  cursus_id: string;
  nom: string;
  type: FormatFormation;
  date_debut: string;
  jours_semaine: number[];
  heure_debut: string;
}
