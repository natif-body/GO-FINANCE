import React, { useState } from "react";
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  X,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Sparkles,
  Terminal,
  FileSpreadsheet,
} from "lucide-react";

export interface ImportProgressState {
  isOpen: boolean;
  fileName: string;
  fileIndex: number;
  totalFiles: number;
  percent: number; // 0 to 100
  currentStepIndex: number; // 0 to 4
  currentStepLabel: string;
  detailMessage: string;
  logs: { time: string; text: string; type?: "info" | "success" | "warning" | "error" }[];
  isCompleted: boolean;
  hasWarning: boolean;
  warningMessage?: string;
  rawExtractedPreview?: string;
  onRetryWithAI?: () => void;
  onConfirmAsBank?: () => void;
  onConfirmAsBalance?: () => void;
  onClose?: () => void;
}

const STEPS = [
  { id: 1, title: "Lecture du document", desc: "Extraction des pages PDF / texte brut" },
  { id: 2, title: "Identification du format", desc: "Relevé bancaire ou Bilan comptable" },
  { id: 3, title: "Extraction des opérations", desc: "Dates, libellés et montants" },
  { id: 4, title: "Contrôle anti-doublon", desc: "Filtrage contre l'historique" },
  { id: 5, title: "Finalisation", desc: "Enregistrement et pré-catégorisation" },
];

interface Props {
  state: ImportProgressState;
  onClose: () => void;
}

export default function ImportProgressBarModal({ state, onClose }: Props) {
  const [showLogs, setShowLogs] = useState(true);
  const [showRawText, setShowRawText] = useState(false);

  if (!state.isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-7 shadow-2xl border border-slate-200 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 shadow-xs">
              {state.isCompleted ? (
                <CheckCircle2 size={26} className="text-emerald-600" />
              ) : state.hasWarning ? (
                <AlertTriangle size={24} className="text-amber-600" />
              ) : (
                <RefreshCw size={24} className="animate-spin text-emerald-700" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  {state.isCompleted ? "Import réussi" : "Import en cours"}
                </span>
                {state.totalFiles > 1 && (
                  <span className="text-xs font-semibold text-slate-500">
                    Fichier {state.fileIndex + 1}/{state.totalFiles}
                  </span>
                )}
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1 truncate max-w-xs sm:max-w-md">
                {state.fileName || "Traitement des relevés bancaires"}
              </h3>
            </div>
          </div>

          {(state.isCompleted || state.hasWarning) && (
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Big Visual Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-700">{state.currentStepLabel}</span>
            <span className="text-emerald-700 font-extrabold text-sm">{Math.round(state.percent)}%</span>
          </div>

          <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                state.hasWarning
                  ? "bg-amber-500"
                  : state.isCompleted
                  ? "bg-emerald-600"
                  : "bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600"
              }`}
              style={{ width: `${Math.max(5, Math.min(100, state.percent))}%` }}
            />
          </div>

          <p className="text-xs text-slate-500 font-medium">
            {state.detailMessage}
          </p>
        </div>

        {/* 5 Progress Step Checkpoints */}
        <div className="grid grid-cols-5 gap-1.5 pt-1">
          {STEPS.map((step, idx) => {
            const isDone = state.currentStepIndex > idx || state.isCompleted;
            const isCurrent = state.currentStepIndex === idx && !state.isCompleted;
            return (
              <div key={step.id} className="text-center space-y-1">
                <div
                  className={`w-7 h-7 mx-auto rounded-full flex items-center justify-center text-[11px] font-black transition-all ${
                    isDone
                      ? "bg-emerald-600 text-white shadow-xs"
                      : isCurrent
                      ? "bg-emerald-100 text-emerald-800 ring-2 ring-emerald-500 animate-pulse font-extrabold"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {isDone ? "✓" : step.id}
                </div>
                <div
                  className={`text-[10px] font-semibold leading-tight truncate px-0.5 ${
                    isDone || isCurrent ? "text-slate-800 font-bold" : "text-slate-400"
                  }`}
                  title={step.title}
                >
                  {step.title}
                </div>
              </div>
            );
          })}
        </div>

        {/* Warning / Diagnosis Panel if needed */}
        {state.hasWarning && state.warningMessage && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 space-y-2">
            <div className="flex items-start gap-2.5 font-bold">
              <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <span>Diagnostic de détection :</span>
            </div>
            <p className="leading-relaxed text-amber-800 pl-6">
              {state.warningMessage}
            </p>

            {state.onConfirmAsBank && (
              <div className="pt-2 pl-6 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={state.onConfirmAsBank}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <FileText size={14} />
                  <span>C'est un relevé bancaire (extraire les mouvements)</span>
                </button>
                {state.onConfirmAsBalance && (
                  <button
                    type="button"
                    onClick={state.onConfirmAsBalance}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <FileSpreadsheet size={14} />
                    <span>C'est un bilan comptable</span>
                  </button>
                )}
              </div>
            )}

            {state.onRetryWithAI && (
              <div className="pt-2 pl-6">
                <button
                  onClick={state.onRetryWithAI}
                  className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Sparkles size={13} />
                  <span>Lancer une extraction IA approfondie</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Live Terminal / Activity Log (Expandable) */}
        <div className="bg-slate-900 text-slate-200 rounded-2xl overflow-hidden border border-slate-800 shadow-inner">
          <button
            onClick={() => setShowLogs(!showLogs)}
            className="w-full px-4 py-2.5 bg-slate-800/80 hover:bg-slate-800 flex items-center justify-between text-xs font-bold text-slate-300 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Terminal size={14} className="text-emerald-400" />
              <span>Journal des actions en temps réel ({state.logs.length})</span>
            </div>
            {showLogs ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {showLogs && (
            <div className="p-3.5 max-h-44 overflow-y-auto space-y-1 font-mono text-[11px] leading-relaxed select-text">
              {state.logs.map((log, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2 ${
                    log.type === "success"
                      ? "text-emerald-400 font-semibold"
                      : log.type === "warning"
                      ? "text-amber-400"
                      : log.type === "error"
                      ? "text-rose-400 font-semibold"
                      : "text-slate-300"
                  }`}
                >
                  <span className="text-slate-500 shrink-0">{log.time}</span>
                  <span>{log.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Optional raw text toggle for troubleshooting scans */}
        {state.rawExtractedPreview && (
          <div className="pt-1">
            <button
              onClick={() => setShowRawText(!showRawText)}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline cursor-pointer"
            >
              {showRawText ? "Masquer le texte brut extrait du fichier" : "Afficher le texte brut extrait du fichier (vérification)"}
            </button>
            {showRawText && (
              <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-mono text-slate-700 max-h-36 overflow-y-auto whitespace-pre-wrap select-all">
                {state.rawExtractedPreview.substring(0, 3000)}
                {state.rawExtractedPreview.length > 3000 && "\n... [texte tronqué pour l'aperçu]"}
              </div>
            )}
          </div>
        )}

        {/* Footer actions */}
        <div className="pt-2 flex items-center justify-between border-t border-slate-100">
          <span className="text-xs text-slate-500">
            {state.isCompleted
              ? "Opérations intégrées avec succès."
              : "Veuillez patienter pendant l'analyse..."}
          </span>

          {(state.isCompleted || state.hasWarning) && (
            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              Fermer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
