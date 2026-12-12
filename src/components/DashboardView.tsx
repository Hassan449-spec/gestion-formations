"use client";

import React from "react";
import {
  Calendar,
  CheckCircle2,
  GraduationCap,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingUp,
  User,
  Users,
  ArrowRight,
} from "lucide-react";
import type { Cohorte, Cursus, Seance } from "@/types/database";
import { JOURS_SEMAINE_LABELS, formatDateFr } from "@/lib/scheduler";

interface DashboardViewProps {
  cohortes: Cohorte[];
  cursusList: Cursus[];
  seances: Seance[];
  onOpenCohortCalendar: (cohorteId: string) => void;
  onSelectSeance: (seance: Seance) => void;
  onDeleteCohorte: (cohorteId: string) => void;
}

export function DashboardView({
  cohortes,
  cursusList,
  seances,
  onOpenCohortCalendar,
  onSelectSeance,
  onDeleteCohorte,
}: DashboardViewProps) {
  const cursusMap = new Map(cursusList.map((c) => [c.id, c]));

  const totalGroupes = cohortes.filter((c) => c.type === "Groupe").length;
  const totalIndividuels = cohortes.filter((c) => c.type === "Individuel").length;
  const activeSeances = seances.filter((s) => s.statut !== "Annulée");
  const doneSeances = seances.filter((s) => s.statut === "Réalisée");

  const avgProgression =
    cohortes.length > 0
      ? Math.round(
          cohortes.reduce((acc, c) => acc + Number(c.progression_pct || 0), 0) /
            cohortes.length
        )
      : 0;

  const dayLabelMap = new Map(
    JOURS_SEMAINE_LABELS.map((j) => [j.value, j.short])
  );

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Groupes actifs (3 mois)
            </span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {totalGroupes}
          </div>
          <p className="mt-1 text-xs text-slate-500">Cohortes E-commerce & IA</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Élèves individuels (1 mois)
            </span>
            <User className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {totalIndividuels}
          </div>
          <p className="mt-1 text-xs text-slate-500">Coaching 1-to-1 intensif</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Séances réalisées
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {doneSeances.length}{" "}
            <span className="text-sm font-normal text-slate-400">
              / {activeSeances.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Sur l&apos;ensemble de l&apos;agenda</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Progression moyenne
            </span>
            <TrendingUp className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {avgProgression}%
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{ width: `${avgProgression}%` }}
            />
          </div>
        </div>
      </div>

      {/* Liste des cohortes & barres de progression */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Suivi & progression des groupes et élèves
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {cohortes.length} formation{cohortes.length > 1 ? "s" : ""} suivie
            {cohortes.length > 1 ? "s" : ""}
          </span>
        </div>

        {cohortes.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Aucune cohorte ou élève actif. Cliquez sur &quot;Nouvelle cohorte&quot; pour démarrer.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {cohortes.map((coh) => {
              const cur = cursusMap.get(coh.cursus_id);
              const isIA = cur?.filiere === "IA";
              const cohSeances = seances
                .filter((s) => s.cohorte_id === coh.id)
                .sort((a, b) => a.ordre_seance - b.ordre_seance);
              const doneCount = cohSeances.filter(
                (s) => s.statut === "Réalisée"
              ).length;
              const totalCount = cohSeances.filter(
                (s) => s.statut !== "Annulée"
              ).length;
              const nextSeance = cohSeances.find((s) => s.statut === "Planifiée");
              const pct = Math.min(100, Math.max(0, Number(coh.progression_pct || 0)));

              const joursStr = coh.jours_semaine
                .map((d) => dayLabelMap.get(d) ?? "")
                .filter(Boolean)
                .join(", ");

              return (
                <div
                  key={coh.id}
                  className="p-5 sm:px-6 hover:bg-slate-50/60 transition flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  {/* Infos cohorte */}
                  <div className="space-y-1.5 min-w-0 lg:w-[34%]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isIA
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {isIA ? (
                          <Sparkles className="h-3 w-3" />
                        ) : (
                          <ShoppingBag className="h-3 w-3" />
                        )}
                        {cur?.filiere ?? "Formation"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {coh.type === "Groupe" ? (
                          <Users className="h-3 w-3" />
                        ) : (
                          <User className="h-3 w-3" />
                        )}
                        {coh.type} ({cur?.duree_mois ?? (coh.type === "Groupe" ? 3 : 1)} mois)
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 truncate">
                      {coh.nom}
                    </h3>

                    <p className="text-xs text-slate-500">
                      Début : {formatDateFr(coh.date_debut)} · {joursStr} à{" "}
                      {coh.heure_debut.slice(0, 5)}
                    </p>
                  </div>

                  {/* Barre de progression */}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">
                        {doneCount} / {totalCount} séances réalisées
                      </span>
                      <span className="font-bold text-slate-900">
                        {pct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          pct >= 100
                            ? "bg-emerald-500"
                            : isIA
                            ? "bg-indigo-600"
                            : "bg-amber-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {nextSeance ? (
                      <button
                        type="button"
                        onClick={() => onSelectSeance(nextSeance)}
                        className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-medium transition"
                      >
                        <span>
                          Prochaine : #{nextSeance.ordre_seance} ({formatDateFr(nextSeance.date_seance)}) —{" "}
                          {nextSeance.sujet_etudie}
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0" />
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Parcours terminé !
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenCohortCalendar(coh.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      Voir agenda
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCohorte(coh.id)}
                      className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                      title="Supprimer cette cohorte"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
