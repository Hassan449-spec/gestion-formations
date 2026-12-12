import { supabase, isSupabaseConfigured } from "./supabase";
import { buildInitialMockState } from "./mock-data";
import { calculateProgression, generateSeancesSchedule } from "./scheduler";
import type {
  Cohorte,
  CreateCohorteInput,
  Cursus,
  PieceJointe,
  Seance,
  StatutSeance,
  SyllabusItem,
} from "@/types/database";

const STORAGE_KEY = "gestion_formations_demo_v1";

interface DemoStore {
  cursus: Cursus[];
  syllabus: SyllabusItem[];
  cohortes: Cohorte[];
  seances: Seance[];
}

function getDemoStore(): DemoStore {
  if (typeof window === "undefined") {
    return buildInitialMockState();
  }
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const initial = buildInitialMockState();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw) as DemoStore;
  } catch {
    const initial = buildInitialMockState();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
}

function saveDemoStore(store: DemoStore): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }
}

export function resetDemoStore(): DemoStore {
  const initial = buildInitialMockState();
  saveDemoStore(initial);
  return initial;
}

export async function fetchAllData(): Promise<{
  cursus: Cursus[];
  syllabus: SyllabusItem[];
  cohortes: Cohorte[];
  seances: Seance[];
  mode: "supabase" | "demo";
}> {
  if (!isSupabaseConfigured || !supabase) {
    const store = getDemoStore();
    return { ...store, mode: "demo" };
  }

  const [cursusRes, syllabusRes, cohortesRes, seancesRes] = await Promise.all([
    supabase.from("cursus").select("*").order("filiere").order("format"),
    supabase.from("syllabus").select("*").order("ordre_seance"),
    supabase.from("cohortes").select("*").order("created_at", { ascending: false }),
    supabase.from("seances").select("*").order("date_seance").order("heure_debut"),
  ]);

  if (cursusRes.error) throw cursusRes.error;
  if (syllabusRes.error) throw syllabusRes.error;
  if (cohortesRes.error) throw cohortesRes.error;
  if (seancesRes.error) throw seancesRes.error;

  return {
    cursus: (cursusRes.data ?? []) as Cursus[],
    syllabus: (syllabusRes.data ?? []) as SyllabusItem[],
    cohortes: (cohortesRes.data ?? []) as Cohorte[],
    seances: ((seancesRes.data ?? []) as Seance[]).map((s) => ({
      ...s,
      pieces_jointes: Array.isArray(s.pieces_jointes) ? s.pieces_jointes : [],
    })),
    mode: "supabase",
  };
}

export async function createCohorteWithSeances(
  input: CreateCohorteInput,
  cursus: Cursus,
  syllabusItems: SyllabusItem[]
): Promise<{ cohorte: Cohorte; seances: Seance[] }> {
  if (!isSupabaseConfigured || !supabase) {
    const store = getDemoStore();
    const cohorteId = `coh-${Date.now()}`;
    const newCohorte: Cohorte = {
      id: cohorteId,
      cursus_id: input.cursus_id,
      nom: input.nom.trim(),
      type: input.type,
      date_debut: input.date_debut,
      jours_semaine: input.jours_semaine,
      heure_debut: input.heure_debut,
      statut: "Actif",
      progression_pct: 0,
      created_at: new Date().toISOString(),
    };

    const drafts = generateSeancesSchedule({
      cohorteId,
      dateDebut: input.date_debut,
      joursSemaine: input.jours_semaine,
      heureDebut: input.heure_debut,
      syllabusItems,
      nombreSeancesTotal: cursus.nombre_seances_total,
    });

    const newSeances: Seance[] = drafts.map((d) => ({
      ...d,
      id: `sea-${cohorteId}-${d.ordre_seance}`,
      created_at: new Date().toISOString(),
    }));

    store.cohortes = [newCohorte, ...store.cohortes];
    store.seances = [...store.seances, ...newSeances];
    saveDemoStore(store);

    return { cohorte: newCohorte, seances: newSeances };
  }

  // 1. Créer la cohorte dans Supabase
  const { data: cohorteData, error: cohorteErr } = await supabase
    .from("cohortes")
    .insert({
      cursus_id: input.cursus_id,
      nom: input.nom.trim(),
      type: input.type,
      date_debut: input.date_debut,
      jours_semaine: input.jours_semaine,
      heure_debut: input.heure_debut,
      statut: "Actif",
    })
    .select()
    .single();

  if (cohorteErr) throw cohorteErr;
  const createdCohorte = cohorteData as Cohorte;

  // 2. Générer toutes les séances futures et les insérer en lot
  const drafts = generateSeancesSchedule({
    cohorteId: createdCohorte.id,
    dateDebut: input.date_debut,
    joursSemaine: input.jours_semaine,
    heureDebut: input.heure_debut,
    syllabusItems,
    nombreSeancesTotal: cursus.nombre_seances_total,
  });

  if (drafts.length === 0) {
    return { cohorte: createdCohorte, seances: [] };
  }

  const { data: seancesData, error: seancesErr } = await supabase
    .from("seances")
    .insert(drafts)
    .select();

  if (seancesErr) throw seancesErr;

  return {
    cohorte: createdCohorte,
    seances: ((seancesData ?? []) as Seance[]).map((s) => ({
      ...s,
      pieces_jointes: Array.isArray(s.pieces_jointes) ? s.pieces_jointes : [],
    })),
  };
}

export async function updateSeanceDetails(
  seanceId: string,
  updates: {
    sujet_etudie?: string;
    notes_formateur?: string | null;
    statut?: StatutSeance;
    date_seance?: string;
    heure_debut?: string;
    pieces_jointes?: PieceJointe[];
  }
): Promise<{ seance: Seance; updatedProgressionPct?: number }> {
  const realisee_at =
    updates.statut === "Réalisée"
      ? new Date().toISOString()
      : updates.statut === "Planifiée"
      ? null
      : undefined;

  if (!isSupabaseConfigured || !supabase) {
    const store = getDemoStore();
    let updatedSeance: Seance | null = null;
    let targetCohorteId = "";

    store.seances = store.seances.map((s) => {
      if (s.id !== seanceId) return s;
      targetCohorteId = s.cohorte_id;
      updatedSeance = {
        ...s,
        ...updates,
        ...(realisee_at !== undefined ? { realisee_at } : {}),
      };
      return updatedSeance;
    });

    if (!updatedSeance) throw new Error("Séance introuvable");

    const cohorteSeances = store.seances.filter((s) => s.cohorte_id === targetCohorteId);
    const newPct = calculateProgression(cohorteSeances);

    store.cohortes = store.cohortes.map((c) =>
      c.id === targetCohorteId
        ? {
            ...c,
            progression_pct: newPct,
            statut: newPct >= 100 ? "Terminé" : c.statut === "Terminé" ? "Actif" : c.statut,
          }
        : c
    );

    saveDemoStore(store);
    return { seance: updatedSeance, updatedProgressionPct: newPct };
  }

  const payload: Record<string, unknown> = { ...updates };
  if (realisee_at !== undefined) {
    payload.realisee_at = realisee_at;
  }

  const { data, error } = await supabase
    .from("seances")
    .update(payload)
    .eq("id", seanceId)
    .select()
    .single();

  if (error) throw error;

  const updated = {
    ...(data as Seance),
    pieces_jointes: Array.isArray(data.pieces_jointes) ? data.pieces_jointes : [],
  };

  // Récupérer la progression recalculée par le trigger SQL
  const { data: cohorteData } = await supabase
    .from("cohortes")
    .select("progression_pct")
    .eq("id", updated.cohorte_id)
    .single();

  return {
    seance: updated,
    updatedProgressionPct: cohorteData?.progression_pct,
  };
}

export async function uploadSeanceAttachment(
  seance: Seance,
  file: File
): Promise<PieceJointe> {
  if (!isSupabaseConfigured || !supabase) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Erreur de lecture du fichier"));
      reader.readAsDataURL(file);
    });

    return {
      id: `pj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      url: dataUrl,
      path: `demo/${seance.id}/${file.name}`,
      type: file.type || "application/octet-stream",
      size: file.size,
      uploaded_at: new Date().toISOString(),
    };
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${seance.cohorte_id}/${seance.id}/${Date.now()}_${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from("seances-files")
    .upload(filePath, file, { upsert: false });

  if (uploadError) throw uploadError;

  const { data: publicUrlData } = supabase.storage
    .from("seances-files")
    .getPublicUrl(filePath);

  return {
    id: `pj-${Date.now()}`,
    name: file.name,
    url: publicUrlData.publicUrl,
    path: filePath,
    type: file.type || "application/octet-stream",
    size: file.size,
    uploaded_at: new Date().toISOString(),
  };
}

export async function deleteSeanceAttachmentFromStorage(path: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || path.startsWith("demo/")) {
    return;
  }
  await supabase.storage.from("seances-files").remove([path]);
}

export async function deleteCohorte(cohorteId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const store = getDemoStore();
    store.cohortes = store.cohortes.filter((c) => c.id !== cohorteId);
    store.seances = store.seances.filter((s) => s.cohorte_id !== cohorteId);
    saveDemoStore(store);
    return;
  }

  const { error } = await supabase.from("cohortes").delete().eq("id", cohorteId);
  if (error) throw error;
}
