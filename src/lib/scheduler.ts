import type { Seance, SyllabusItem } from "@/types/database";

export const JOURS_SEMAINE_LABELS: { value: number; short: string; label: string }[] = [
  { value: 1, short: "Lun", label: "Lundi" },
  { value: 2, short: "Mar", label: "Mardi" },
  { value: 3, short: "Mer", label: "Mercredi" },
  { value: 4, short: "Jeu", label: "Jeudi" },
  { value: 5, short: "Ven", label: "Vendredi" },
  { value: 6, short: "Sam", label: "Samedi" },
  { value: 0, short: "Dim", label: "Dimanche" },
];

export function parseISODateUTC(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatISODateUTC(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateFr(dateStr: string, options?: Intl.DateTimeFormatOptions): string {
  const date = parseISODateUTC(dateStr);
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(date);
}

export interface GeneratedSeanceDraft {
  cohorte_id: string;
  syllabus_id: string | null;
  ordre_seance: number;
  date_seance: string;
  heure_debut: string;
  sujet_etudie: string;
  notes_formateur: string | null;
  statut: "Planifiée";
  pieces_jointes: [];
  realisee_at: null;
}

/**
 * Génère automatiquement toutes les séances futures d'une cohorte
 * à partir de la date de début, des jours de la semaine choisis,
 * et pré-remplit les sujets depuis le syllabus du cursus.
 */
export function generateSeancesSchedule(params: {
  cohorteId: string;
  dateDebut: string;
  joursSemaine: number[];
  heureDebut: string;
  syllabusItems: SyllabusItem[];
  nombreSeancesTotal: number;
}): GeneratedSeanceDraft[] {
  const { cohorteId, dateDebut, joursSemaine, heureDebut, syllabusItems, nombreSeancesTotal } =
    params;

  if (!dateDebut || joursSemaine.length === 0 || nombreSeancesTotal <= 0) {
    return [];
  }

  const allowedDays = new Set(joursSemaine);
  const sortedSyllabus = [...syllabusItems].sort((a, b) => a.ordre_seance - b.ordre_seance);
  const syllabusByOrder = new Map(sortedSyllabus.map((item) => [item.ordre_seance, item]));

  const totalSeances = Math.max(nombreSeancesTotal, sortedSyllabus.length);
  const result: GeneratedSeanceDraft[] = [];

  const cursor = parseISODateUTC(dateDebut);
  let safetyCounter = 0;

  while (result.length < totalSeances && safetyCounter < 730) {
    const dayOfWeek = cursor.getUTCDay();
    if (allowedDays.has(dayOfWeek)) {
      const ordre = result.length + 1;
      const moduleItem = syllabusByOrder.get(ordre) ?? null;

      result.push({
        cohorte_id: cohorteId,
        syllabus_id: moduleItem?.id ?? null,
        ordre_seance: ordre,
        date_seance: formatISODateUTC(cursor),
        heure_debut: heureDebut,
        sujet_etudie: moduleItem?.titre_module ?? `Séance ${ordre}`,
        notes_formateur: null,
        statut: "Planifiée",
        pieces_jointes: [],
        realisee_at: null,
      });
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    safetyCounter++;
  }

  return result;
}

export function calculateProgression(seances: Pick<Seance, "statut">[]): number {
  const active = seances.filter((s) => s.statut !== "Annulée");
  if (active.length === 0) return 0;
  const done = active.filter((s) => s.statut === "Réalisée").length;
  return Math.round((done / active.length) * 10000) / 100;
}
