"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Database,
  LayoutDashboard,
  Plus,
  RotateCcw,
  GraduationCap,
} from "lucide-react";
import type {
  Cohorte,
  CreateCohorteInput,
  Cursus,
  PieceJointe,
  Seance,
  StatutSeance,
  SyllabusItem,
} from "@/types/database";
import {
  createCohorteWithSeances,
  deleteCohorte,
  deleteSeanceAttachmentFromStorage,
  fetchAllData,
  resetDemoStore,
  updateSeanceDetails,
  uploadSeanceAttachment,
} from "@/lib/repository";
import { DashboardView } from "@/components/DashboardView";
import { CalendarView } from "@/components/CalendarView";
import { SyllabusView } from "@/components/SyllabusView";
import { CohortModal } from "@/components/CohortModal";
import { SessionModal } from "@/components/SessionModal";

type ActiveTab = "dashboard" | "calendar" | "syllabus";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [mode, setMode] = useState<"supabase" | "demo">("demo");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cursusList, setCursusList] = useState<Cursus[]>([]);
  const [syllabusList, setSyllabusList] = useState<SyllabusItem[]>([]);
  const [cohortes, setCohortes] = useState<Cohorte[]>([]);
  const [seances, setSeances] = useState<Seance[]>([]);

  const [isCohortModalOpen, setIsCohortModalOpen] = useState(false);
  const [selectedSeance, setSelectedSeance] = useState<Seance | null>(null);
  const [calendarCohorteFilter, setCalendarCohorteFilter] = useState<string>("all");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchAllData();
      setCursusList(data.cursus);
      setSyllabusList(data.syllabus);
      setCohortes(data.cohortes);
      setSeances(data.seances);
      setMode(data.mode);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de charger les données."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateCohorte = async (
    input: CreateCohorteInput,
    cursus: Cursus,
    syllabusItems: SyllabusItem[]
  ) => {
    const { cohorte, seances: newSeances } = await createCohorteWithSeances(
      input,
      cursus,
      syllabusItems
    );
    setCohortes((prev) => [cohorte, ...prev]);
    setSeances((prev) => [...prev, ...newSeances]);
  };

  const handleSaveSeance = async (
    seanceId: string,
    updates: {
      sujet_etudie: string;
      notes_formateur: string | null;
      statut: StatutSeance;
      date_seance: string;
      heure_debut: string;
      pieces_jointes: PieceJointe[];
    }
  ) => {
    const { seance: updated, updatedProgressionPct } =
      await updateSeanceDetails(seanceId, updates);

    setSeances((prev) =>
      prev.map((s) => (s.id === seanceId ? updated : s))
    );

    if (updatedProgressionPct !== undefined) {
      setCohortes((prev) =>
        prev.map((c) =>
          c.id === updated.cohorte_id
            ? {
                ...c,
                progression_pct: updatedProgressionPct,
                statut: updatedProgressionPct >= 100 ? "Terminé" : c.statut,
              }
            : c
        )
      );
    }
  };

  const handleDeleteCohorte = async (cohorteId: string) => {
    if (
      !window.confirm(
        "Supprimer cette cohorte et toutes ses séances associées ?"
      )
    ) {
      return;
    }
    await deleteCohorte(cohorteId);
    setCohortes((prev) => prev.filter((c) => c.id !== cohorteId));
    setSeances((prev) => prev.filter((s) => s.cohorte_id !== cohorteId));
  };

  const handleResetDemo = () => {
    const fresh = resetDemoStore();
    setCursusList(fresh.cursus);
    setSyllabusList(fresh.syllabus);
    setCohortes(fresh.cohortes);
    setSeances(fresh.seances);
  };

  const selectedCohorte = useMemo(
    () => cohortes.find((c) => c.id === selectedSeance?.cohorte_id),
    [cohortes, selectedSeance]
  );
  const selectedCursus = useMemo(
    () => cursusList.find((c) => c.id === selectedCohorte?.cursus_id),
    [cursusList, selectedCohorte]
  );
  const selectedSyllabusItem = useMemo(
    () =>
      syllabusList.find((s) => s.id === selectedSeance?.syllabus_id) ??
      syllabusList.find(
        (s) =>
          s.cursus_id === selectedCursus?.id &&
          s.ordre_seance === selectedSeance?.ordre_seance
      ) ??
      null,
    [syllabusList, selectedSeance, selectedCursus]
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                  FormaManager
                </h1>
                <p className="text-[11px] text-slate-500 hidden sm:block">
                  E-commerce & IA · Groupes (3 mois) & Individuels (1 mois)
                </p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="hidden md:flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setActiveTab("dashboard")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  activeTab === "dashboard"
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                Tableau de bord
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalendarCohorteFilter("all");
                  setActiveTab("calendar");
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  activeTab === "calendar"
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <CalendarDays className="h-4 w-4" />
                Calendrier
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("syllabus")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  activeTab === "syllabus"
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <BookOpen className="h-4 w-4" />
                Syllabus
              </button>
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-2.5">
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  mode === "supabase"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}
                title={
                  mode === "supabase"
                    ? "Connecté à Supabase"
                    : "Mode démo local (configurez .env.local pour Supabase)"
                }
              >
                <Database className="h-3.5 w-3.5" />
                {mode === "supabase" ? "Supabase" : "Mode Démo"}
              </span>

              {mode === "demo" && (
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
                  title="Réinitialiser les données de démo"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsCohortModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Nouvelle cohorte</span>
                <span className="sm:hidden">Créer</span>
              </button>
            </div>
          </div>

          {/* Mobile Tabs */}
          <div className="flex md:hidden items-center gap-2 pb-3 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "dashboard"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Tableau de bord
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("calendar")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "calendar"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Calendrier
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("syllabus")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "syllabus"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Syllabus
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        {error && (
          <div className="mb-6 rounded-2xl bg-rose-50 border border-rose-200 px-5 py-4 text-sm text-rose-800">
            <strong>Erreur :</strong> {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          </div>
        ) : (
          <>
            {activeTab === "dashboard" && (
              <DashboardView
                cohortes={cohortes}
                cursusList={cursusList}
                seances={seances}
                onOpenCohortCalendar={(cohId) => {
                  setCalendarCohorteFilter(cohId);
                  setActiveTab("calendar");
                }}
                onSelectSeance={(s) => setSelectedSeance(s)}
                onDeleteCohorte={handleDeleteCohorte}
              />
            )}

            {activeTab === "calendar" && (
              <CalendarView
                key={calendarCohorteFilter}
                seances={seances}
                cohortes={cohortes}
                cursusList={cursusList}
                initialCohorteFilter={calendarCohorteFilter}
                onSelectSeance={(s) => setSelectedSeance(s)}
              />
            )}

            {activeTab === "syllabus" && (
              <SyllabusView
                cursusList={cursusList}
                syllabusList={syllabusList}
              />
            )}
          </>
        )}
      </main>

      {/* Modals */}
      <CohortModal
        isOpen={isCohortModalOpen}
        onClose={() => setIsCohortModalOpen(false)}
        cursusList={cursusList}
        syllabusList={syllabusList}
        onCreate={handleCreateCohorte}
      />

      <SessionModal
        seance={selectedSeance}
        cohorte={selectedCohorte}
        cursus={selectedCursus}
        syllabusItem={selectedSyllabusItem}
        onClose={() => setSelectedSeance(null)}
        onSave={handleSaveSeance}
        onUploadFile={uploadSeanceAttachment}
        onDeleteFile={deleteSeanceAttachmentFromStorage}
      />
    </div>
  );
}
