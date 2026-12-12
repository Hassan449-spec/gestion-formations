"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Paperclip,
  Calendar as CalendarIcon,
  Filter,
} from "lucide-react";
import type {
  Cohorte,
  Cursus,
  Filiere,
  FormatFormation,
  Seance,
} from "@/types/database";
import { formatDateFr } from "@/lib/scheduler";

interface CalendarViewProps {
  seances: Seance[];
  cohortes: Cohorte[];
  cursusList: Cursus[];
  initialCohorteFilter?: string;
  onSelectSeance: (seance: Seance) => void;
}

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

function toISODate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(
    2,
    "0"
  )}`;
}

export function CalendarView({
  seances,
  cohortes,
  cursusList,
  initialCohorteFilter = "all",
  onSelectSeance,
}: CalendarViewProps) {
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(11); // 0..11
  const [todayISO, setTodayISO] = useState("");
  const [filiereFilter, setFiliereFilter] = useState<"all" | Filiere>("all");
  const [formatFilter, setFormatFilter] = useState<"all" | FormatFormation>("all");
  const [cohorteFilter, setCohorteFilter] = useState<string>(initialCohorteFilter);

  useEffect(() => {
    const d = new Date();
    setCurrentYear(d.getFullYear());
    setCurrentMonth(d.getMonth());
    setTodayISO(d.toISOString().slice(0, 10));
  }, []);

  const cohorteMap = useMemo(
    () => new Map(cohortes.map((c) => [c.id, c])),
    [cohortes]
  );
  const cursusMap = useMemo(
    () => new Map(cursusList.map((c) => [c.id, c])),
    [cursusList]
  );

  const filteredSeances = useMemo(() => {
    return seances.filter((s) => {
      const coh = cohorteMap.get(s.cohorte_id);
      const cur = coh ? cursusMap.get(coh.cursus_id) : undefined;
      if (filiereFilter !== "all" && cur?.filiere !== filiereFilter) return false;
      if (formatFilter !== "all" && coh?.type !== formatFilter) return false;
      if (cohorteFilter !== "all" && s.cohorte_id !== cohorteFilter) return false;
      return true;
    });
  }, [seances, cohorteMap, cursusMap, filiereFilter, formatFilter, cohorteFilter]);

  const seancesByDate = useMemo(() => {
    const map = new Map<string, Seance[]>();
    for (const s of filteredSeances) {
      const list = map.get(s.date_seance) ?? [];
      list.push(s);
      map.set(s.date_seance, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.heure_debut.localeCompare(b.heure_debut));
    }
    return map;
  }, [filteredSeances]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(Date.UTC(currentYear, currentMonth, 1));
    const daysInMonth = new Date(Date.UTC(currentYear, currentMonth + 1, 0)).getUTCDate();
    // Convertir getUTCDay() (0=Dim..6=Sam) vers index Lundi=0..Dimanche=6
    const startOffset = (firstDayOfMonth.getUTCDay() + 6) % 7;

    const cells: { iso: string | null; day: number | null }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ iso: null, day: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        iso: toISODate(currentYear, currentMonth, day),
        day,
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ iso: null, day: null });
    }
    return cells;
  }, [currentYear, currentMonth]);

  const monthSeances = useMemo(() => {
    const prefix = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-`;
    return filteredSeances
      .filter((s) => s.date_seance.startsWith(prefix))
      .sort((a, b) =>
        `${a.date_seance} ${a.heure_debut}`.localeCompare(
          `${b.date_seance} ${b.heure_debut}`
        )
      );
  }, [filteredSeances, currentYear, currentMonth]);

  const monthTitle = new Intl.DateTimeFormat("fr-FR", {
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(currentYear, currentMonth, 1)));

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const d = new Date();
    setCurrentYear(d.getFullYear());
    setCurrentMonth(d.getMonth());
  };

  return (
    <div className="space-y-5">
      {/* Barre de navigation & filtres */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 rounded-2xl bg-white p-4 border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={prevMonth}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:shadow-xs transition"
              title="Mois précédent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="px-3 py-1 text-xs font-semibold text-slate-700 hover:text-indigo-600 transition"
            >
              Aujourd&apos;hui
            </button>
            <button
              type="button"
              onClick={nextMonth}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:shadow-xs transition"
              title="Mois suivant"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <h2 className="text-lg font-bold capitalize text-slate-900">
            {monthTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
            <Filter className="h-3.5 w-3.5" />
            Filtres :
          </span>
          <select
            value={filiereFilter}
            onChange={(e) => setFiliereFilter(e.target.value as "all" | Filiere)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">Toutes filières</option>
            <option value="IA">IA</option>
            <option value="E-commerce">E-commerce</option>
          </select>

          <select
            value={formatFilter}
            onChange={(e) =>
              setFormatFilter(e.target.value as "all" | FormatFormation)
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">Tous formats</option>
            <option value="Groupe">Groupes (3 mois)</option>
            <option value="Individuel">Individuels (1 mois)</option>
          </select>

          <select
            value={cohorteFilter}
            onChange={(e) => setCohorteFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none max-w-[200px]"
          >
            <option value="all">Tous groupes / élèves</option>
            {cohortes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nom}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grille Calendrier */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-2.5 text-center text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
          {calendarCells.map((cell, idx) => {
            if (!cell.iso || !cell.day) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[112px] bg-slate-50/40 p-2"
                />
              );
            }

            const daySeances = seancesByDate.get(cell.iso) ?? [];
            const isToday = cell.iso === todayISO;

            return (
              <div
                key={cell.iso}
                className={`min-h-[118px] p-2 transition ${
                  isToday ? "bg-indigo-50/30" : "bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday
                        ? "bg-indigo-600 text-white"
                        : "text-slate-700"
                    }`}
                  >
                    {cell.day}
                  </span>
                  {daySeances.length > 0 && (
                    <span className="text-[10px] font-medium text-slate-400">
                      {daySeances.length} séance{daySeances.length > 1 ? "s" : ""}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  {daySeances.map((s) => {
                    const coh = cohorteMap.get(s.cohorte_id);
                    const cur = coh ? cursusMap.get(coh.cursus_id) : undefined;
                    const isIA = cur?.filiere === "IA";
                    const isDone = s.statut === "Réalisée";
                    const isCancelled = s.statut === "Annulée";

                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onSelectSeance(s)}
                        className={`w-full text-left rounded-lg px-2 py-1.5 text-[11px] border transition hover:shadow-xs ${
                          isCancelled
                            ? "bg-slate-100 border-slate-200 text-slate-400 line-through"
                            : isDone
                            ? "bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100/80"
                            : isIA
                            ? "bg-indigo-50/80 border-indigo-200 text-indigo-950 hover:bg-indigo-100/80"
                            : "bg-amber-50/80 border-amber-200 text-amber-950 hover:bg-amber-100/80"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 font-semibold">
                          <span className="truncate">
                            {s.heure_debut.slice(0, 5)} · {coh?.nom ?? "Séance"}
                          </span>
                          <span className="flex items-center gap-0.5 shrink-0">
                            {s.pieces_jointes.length > 0 && (
                              <Paperclip className="h-2.5 w-2.5 opacity-70" />
                            )}
                            {isDone && (
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            )}
                          </span>
                        </div>
                        <div className="truncate text-[10px] opacity-80">
                          #{s.ordre_seance} {s.sujet_etudie}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Liste des séances du mois (pratique sur mobile & aperçu rapide) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Agenda détaillé du mois ({monthSeances.length} séance
              {monthSeances.length > 1 ? "s" : ""})
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Cliquez sur une séance pour la modifier ou ajouter des supports
          </span>
        </div>

        {monthSeances.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Aucune séance planifiée ce mois-ci avec les filtres actuels.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {monthSeances.map((s) => {
              const coh = cohorteMap.get(s.cohorte_id);
              const cur = coh ? cursusMap.get(coh.cursus_id) : undefined;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSeance(s)}
                  className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 px-2 rounded-xl hover:bg-slate-50 text-left transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                        s.statut === "Réalisée"
                          ? "bg-emerald-500"
                          : s.statut === "Annulée"
                          ? "bg-slate-400"
                          : cur?.filiere === "IA"
                          ? "bg-indigo-500"
                          : "bg-amber-500"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {coh?.nom} · Séance #{s.ordre_seance} — {s.sujet_etudie}
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatDateFr(s.date_seance)} à {s.heure_debut.slice(0, 5)} ·{" "}
                        {cur?.filiere} ({coh?.type})
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {s.pieces_jointes.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                        <Paperclip className="h-3 w-3" />
                        {s.pieces_jointes.length}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        s.statut === "Réalisée"
                          ? "bg-emerald-100 text-emerald-700"
                          : s.statut === "Annulée"
                          ? "bg-slate-200 text-slate-600"
                          : "bg-sky-100 text-sky-700"
                      }`}
                    >
                      {s.statut}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
