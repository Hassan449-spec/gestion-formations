"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Paperclip,
  Trash2,
  Upload,
  X,
  ExternalLink,
} from "lucide-react";
import type {
  Cohorte,
  Cursus,
  PieceJointe,
  Seance,
  StatutSeance,
  SyllabusItem,
} from "@/types/database";
import { formatDateFr } from "@/lib/scheduler";

interface SessionModalProps {
  seance: Seance | null;
  cohorte?: Cohorte;
  cursus?: Cursus;
  syllabusItem?: SyllabusItem | null;
  onClose: () => void;
  onSave: (
    seanceId: string,
    updates: {
      sujet_etudie: string;
      notes_formateur: string | null;
      statut: StatutSeance;
      date_seance: string;
      heure_debut: string;
      pieces_jointes: PieceJointe[];
    }
  ) => Promise<void>;
  onUploadFile: (seance: Seance, file: File) => Promise<PieceJointe>;
  onDeleteFile: (path: string) => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export function SessionModal({
  seance,
  cohorte,
  cursus,
  syllabusItem,
  onClose,
  onSave,
  onUploadFile,
  onDeleteFile,
}: SessionModalProps) {
  const [sujetEtudie, setSujetEtudie] = useState("");
  const [notesFormateur, setNotesFormateur] = useState("");
  const [statut, setStatut] = useState<StatutSeance>("Planifiée");
  const [dateSeance, setDateSeance] = useState("");
  const [heureDebut, setHeureDebut] = useState("18:00");
  const [piecesJointes, setPiecesJointes] = useState<PieceJointe[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (seance) {
      setSujetEtudie(seance.sujet_etudie);
      setNotesFormateur(seance.notes_formateur ?? "");
      setStatut(seance.statut);
      setDateSeance(seance.date_seance);
      setHeureDebut(seance.heure_debut.slice(0, 5));
      setPiecesJointes(seance.pieces_jointes ?? []);
      setError(null);
    }
  }, [seance]);

  if (!seance) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError(null);
    setUploading(true);
    try {
      const uploadedList: PieceJointe[] = [];
      for (const file of Array.from(files)) {
        const pj = await onUploadFile(seance, file);
        uploadedList.push(pj);
      }
      setPiecesJointes((prev) => [...prev, ...uploadedList]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'uploader la pièce jointe."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRemoveAttachment = async (pj: PieceJointe) => {
    try {
      await onDeleteFile(pj.path);
      setPiecesJointes((prev) => prev.filter((item) => item.id !== pj.id));
    } catch {
      setPiecesJointes((prev) => prev.filter((item) => item.id !== pj.id));
    }
  };

  const handleSave = async (overrideStatut?: StatutSeance) => {
    setError(null);
    const nextStatut = overrideStatut ?? statut;
    if (!sujetEtudie.trim()) {
      setError("Le sujet étudié ne peut pas être vide.");
      return;
    }

    try {
      setSaving(true);
      await onSave(seance.id, {
        sujet_etudie: sujetEtudie.trim(),
        notes_formateur: notesFormateur.trim() || null,
        statut: nextStatut,
        date_seance: dateSeance,
        heure_debut: heureDebut,
        pieces_jointes: piecesJointes,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur lors de la sauvegarde."
      );
    } finally {
      setSaving(false);
    }
  };

  const isIA = cursus?.filiere === "IA";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  isIA
                    ? "bg-indigo-100 text-indigo-700"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {cursus?.filiere ?? "Formation"} · {cursus?.format ?? cohorte?.type}
              </span>
              <span className="text-xs font-medium text-slate-500">
                Séance #{seance.ordre_seance}
                {cursus ? ` / ${cursus.nombre_seances_total}` : ""}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  statut === "Réalisée"
                    ? "bg-emerald-100 text-emerald-700"
                    : statut === "Annulée"
                    ? "bg-slate-200 text-slate-600"
                    : "bg-sky-100 text-sky-700"
                }`}
              >
                {statut}
              </span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              {cohorte?.nom ?? "Séance de formation"}
            </h2>
            <p className="text-xs text-slate-500 flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {formatDateFr(dateSeance)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {heureDebut}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Prévisualisation du syllabus prévu */}
          {syllabusItem && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                Matière prévue au syllabus ({syllabusItem.duree_heures}h)
              </div>
              <div className="text-sm font-semibold text-slate-900">
                {syllabusItem.titre_module}
              </div>
              {syllabusItem.objectifs && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {syllabusItem.objectifs}
                </p>
              )}
            </div>
          )}

          {/* Action rapide : Marquer comme Réalisée */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5">
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Statut de la séance
              </div>
              <div className="text-xs text-slate-500">
                Met à jour automatiquement la progression (%) de la cohorte
              </div>
            </div>
            <div className="flex items-center gap-2">
              {(["Planifiée", "Réalisée", "Annulée"] as StatutSeance[]).map(
                (option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setStatut(option)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition flex items-center gap-1.5 ${
                      statut === option
                        ? option === "Réalisée"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : option === "Annulée"
                          ? "bg-slate-700 text-white"
                          : "bg-sky-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {option === "Réalisée" && <CheckCircle2 className="h-3.5 w-3.5" />}
                    {option}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Date / Heure */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Date de la séance
              </label>
              <input
                type="date"
                value={dateSeance}
                onChange={(e) => setDateSeance(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Heure
              </label>
              <input
                type="time"
                value={heureDebut}
                onChange={(e) => setHeureDebut(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Sujet étudié */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Sujet étudié (modifiable)
            </label>
            <input
              type="text"
              value={sujetEtudie}
              onChange={(e) => setSujetEtudie(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Notes du formateur */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Notes pédagogiques & compte-rendu
            </label>
            <textarea
              rows={3}
              value={notesFormateur}
              onChange={(e) => setNotesFormateur(e.target.value)}
              placeholder="Points abordés, exercices donnés, blocages éventuels..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Pièces jointes (PDF, slides) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                <Paperclip className="h-4 w-4 text-slate-500" />
                Pièces jointes (PDF, slides)
              </label>
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Upload..." : "Ajouter un fichier"}
                <input
                  type="file"
                  multiple
                  accept=".pdf,.ppt,.pptx,.key,.odp,.doc,.docx"
                  onChange={handleFileChange}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

            {piecesJointes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 py-5 text-center text-xs text-slate-500">
                Aucun support attaché pour le moment (PDF, PowerPoint, Keynote...).
              </div>
            ) : (
              <div className="space-y-2">
                {piecesJointes.map((pj) => (
                  <div
                    key={pj.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="h-4 w-4 text-indigo-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-slate-800">
                          {pj.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatBytes(pj.size)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      {pj.url !== "#demo-pdf" && (
                        <a
                          href={pj.url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-indigo-600 transition"
                          title="Ouvrir le fichier"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(pj)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/60">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200/60 transition"
          >
            Fermer
          </button>

          <div className="flex items-center gap-2.5">
            {statut !== "Réalisée" && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave("Réalisée")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition"
              >
                <CheckCircle2 className="h-4 w-4" />
                Marquer Réalisée & Enregistrer
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave()}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition"
            >
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
