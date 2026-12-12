"use client";

import React, { useState } from "react";
import { BookOpen, Clock, ShoppingBag, Sparkles } from "lucide-react";
import type { Cursus, SyllabusItem } from "@/types/database";

interface SyllabusViewProps {
  cursusList: Cursus[];
  syllabusList: SyllabusItem[];
}

export function SyllabusView({ cursusList, syllabusList }: SyllabusViewProps) {
  const [selectedCursusId, setSelectedCursusId] = useState<string>(
    cursusList[0]?.id ?? ""
  );

  const activeCursus =
    cursusList.find((c) => c.id === selectedCursusId) ?? cursusList[0];

  const modules = syllabusList
    .filter((s) => s.cursus_id === activeCursus?.id)
    .sort((a, b) => a.ordre_seance - b.ordre_seance);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {cursusList.map((c) => {
          const isSelected = c.id === activeCursus?.id;
          const isIA = c.filiere === "IA";
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCursusId(c.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                isSelected
                  ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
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
                  {c.filiere}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {c.duree_mois} mois
                </span>
              </div>
              <div className="font-bold text-sm text-slate-900">
                {c.format} · {c.nombre_seances_total} séances
              </div>
            </button>
          );
        })}
      </div>

      {activeCursus && (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">
                {activeCursus.titre}
              </h2>
            </div>
            {activeCursus.description && (
              <p className="mt-1 text-xs text-slate-600">
                {activeCursus.description}
              </p>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {modules.map((m) => (
              <div
                key={m.id}
                className="flex items-start justify-between gap-4 px-6 py-3.5 hover:bg-slate-50/60 transition"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700">
                    {m.ordre_seance}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {m.titre_module}
                    </div>
                    {m.objectifs && (
                      <div className="text-xs text-slate-500 mt-0.5">
                        {m.objectifs}
                      </div>
                    )}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 shrink-0">
                  <Clock className="h-3.5 w-3.5" />
                  {m.duree_heures}h
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
