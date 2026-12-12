"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CalendarPlus, Sparkles, ShoppingBag, Users, User, X, Clock } from "lucide-react";
import type {
  CreateCohorteInput,
  Cursus,
  Filiere,
  FormatFormation,
  SyllabusItem,
} from "@/types/database";
import {
  JOURS_SEMAINE_LABELS,
  formatDateFr,
  generateSeancesSchedule,
} from "@/lib/scheduler";

interface CohortModalProps {
  isOpen: boolean;
  onClose: () => void;
  cursusList: Cursus[];
  syllabusList: SyllabusItem[];
  onCreate: (
    input: CreateCohorteInput,
    cursus: Cursus,
    syllabusItems: SyllabusItem[]
  ) => Promise<void>;
}

export function CohortModal({
  isOpen,
  onClose,
  cursusList,
  syllabusList,
  onCreate,
}: CohortModalProps) {
  const [filiere, setFiliere] = useState<Filiere>("IA");
  const [format, setFormat] = useState<FormatFormation>("Groupe");
  const [nom, setNom] = useState("");
  const [dateDebut, setDateDebut] = useState("");
  const [heureDebut, setHeureDebut] = useState("18:30");
  const [joursSemaine, setJoursSemaine] = useState<number[]>([2, 4]); // Mar, Jeu
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && !dateDebut) {
      setDateDebut(new Date().toISOString().slice(0, 10));
    }
  }, [isOpen, dateDebut]);

  const selectedCursus = useMemo(() => {
    return (
      cursusList.find((c) => c.filiere === filiere && c.format === format) ??
      cursusList[0]
    );
  }, [cursusList, filiere, format]);

  const matchingSyllabus = useMemo(() => {
    if (!selectedCursus) return [];
    return syllabusList
      .filter((s) => s.cursus_id === selectedCursus.id)
      .sort((a, b) => a.ordre_seance - b.ordre_seance);
  }, [syllabusList, selectedCursus]);

  const previewSchedule = useMemo(() => {
    if (!selectedCursus || joursSemaine.length === 0 || !dateDebut) return [];
    return generateSeancesSchedule({
      cohorteId: "preview",
      dateDebut,
      joursSemaine,
      heureDebut,
      syllabusItems: matchingSyllabus,
      nombreSeancesTotal: selectedCursus.nombre_seances_total,
    });
  }, [selectedCursus, dateDebut, joursSemaine, heureDebut, matchingSyllabus]);

  if (!isOpen) return null;

  const toggleJour = (dayValue: number) => {
    setJoursSemaine((prev) =>
      prev.includes(dayValue)
        ? prev.filter((d) => d !== dayValue)
        : [...prev, dayValue]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!nom.trim()) {
      setError("Veuillez saisir le nom du groupe ou de l'élève.");
      return;
    }
    if (joursSemaine.length === 0) {
      setError("Sélectionnez au moins un jour de formation par semaine.");
      return;
    }
    if (!selectedCursus) {
      setError("Aucun cursus correspondant trouvé.");
      return;
    }

    try {
      setSubmitting(true);
      await onCreate(
        {
          cursus_id: selectedCursus.id,
          nom: nom.trim(),
          type: format,
          date_debut: dateDebut,
          jours_semaine: joursSemaine,
          heure_debut: heureDebut,
        },
        selectedCursus,
        matchingSyllabus
      );
      setNom("");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur lors de la création de la cohorte."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const firstSession = previewSchedule[0];
  const lastSession = previewSchedule[previewSchedule.length - 1];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <CalendarPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Nouvelle cohorte ou élève
              </h2>
              <p className="text-xs text-slate-500">
                Génération automatique des séances dans le calendrier depuis le syllabus
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Filière */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Filière de formation
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFiliere("IA")}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                  filiere === "IA"
                    ? "border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    filiere === "IA"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">Intelligence Artificielle</div>
                  <div className="text-xs text-slate-500">LLM, RAG, Agents & n8n</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFiliere("E-commerce")}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                  filiere === "E-commerce"
                    ? "border-amber-600 bg-amber-50/70 ring-2 ring-amber-600/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    filiere === "E-commerce"
                      ? "bg-amber-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">E-commerce</div>
                  <div className="text-xs text-slate-500">Shopify, Meta Ads & CRO</div>
                </div>
              </button>
            </div>
          </div>

          {/* Format */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Format & Durée
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormat("Groupe")}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                  format === "Groupe"
                    ? "border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <Users className="h-5 w-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-900">Groupe (3 mois)</div>
                  <div className="text-xs text-slate-500">24 séances · Parcours complet</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat("Individuel")}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                  format === "Individuel"
                    ? "border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/20"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <User className="h-5 w-5 text-indigo-600 shrink-0" />
                <div>
                  <div className="font-semibold text-slate-900">Individuel (1 mois)</div>
                  <div className="text-xs text-slate-500">8 séances · Coaching 1-to-1</div>
                </div>
              </button>
            </div>
          </div>

          {/* Nom */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {format === "Groupe" ? "Nom du groupe / de la cohorte" : "Nom de l'élève"}
            </label>
            <input
              type="text"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder={
                format === "Groupe"
                  ? "Ex: Cohorte IA Hiver 2027"
                  : "Ex: Karim Mansouri"
              }
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              required
            />
          </div>

          {/* Date et heure */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Date de début
              </label>
              <input
                type="date"
                value={dateDebut}
                onChange={(e) => setDateDebut(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Heure des séances
              </label>
              <div className="relative">
                <Clock className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="time"
                  value={heureDebut}
                  onChange={(e) => setHeureDebut(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  required
                />
              </div>
            </div>
          </div>

          {/* Jours de la semaine */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Jours de formation hebdomadaires
            </label>
            <div className="flex flex-wrap gap-2">
              {JOURS_SEMAINE_LABELS.map((jour) => {
                const active = joursSemaine.includes(jour.value);
                return (
                  <button
                    key={jour.value}
                    type="button"
                    onClick={() => toggleJour(jour.value)}
                    className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                      active
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {jour.short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Aperçu de génération automatique */}
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-indigo-950">
                Aperçu de la planification automatique
              </span>
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                {previewSchedule.length} séances générées
              </span>
            </div>

            {previewSchedule.length > 0 ? (
              <>
                <p className="text-xs text-indigo-800">
                  Du <strong>{formatDateFr(firstSession.date_seance)}</strong> au{" "}
                  <strong>{formatDateFr(lastSession.date_seance)}</strong> à{" "}
                  <strong>{heureDebut}</strong>.
                </p>
                <div className="space-y-1 pt-1">
                  {previewSchedule.slice(0, 3).map((s) => (
                    <div
                      key={s.ordre_seance}
                      className="flex items-center justify-between text-xs text-slate-700 bg-white/80 rounded-lg px-2.5 py-1.5 border border-indigo-100/80"
                    >
                      <span className="truncate font-medium">
                        #{s.ordre_seance} · {s.sujet_etudie}
                      </span>
                      <span className="text-slate-500 shrink-0 ml-2">
                        {formatDateFr(s.date_seance)}
                      </span>
                    </div>
                  ))}
                  {previewSchedule.length > 3 && (
                    <div className="text-center text-[11px] text-indigo-600 font-medium pt-0.5">
                      + {previewSchedule.length - 3} autres séances pré-remplies depuis le syllabus
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="text-xs text-amber-700">
                Sélectionnez au moins un jour pour prévisualiser les séances.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting || previewSchedule.length === 0}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50 transition"
            >
              {submitting
                ? "Création & génération..."
                : `Créer et générer ${previewSchedule.length} séances`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
