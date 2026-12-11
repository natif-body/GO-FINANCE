import React, { useState } from "react";
import { CategorizedImportResult } from "../bankParserEngine";
import { fmtE } from "../utils";
import {
  CheckCircle2,
  Sparkles,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  BookmarkPlus,
  Layers,
  X,
  Check,
} from "lucide-react";

interface PostImportSummaryModalProps {
  isOpen: boolean;
  result: CategorizedImportResult | null;
  fileName: string;
  onClose: () => void;
  onValidateAllHighConfidence: () => void;
  onApplyRecurringGroupRule: (group: {
    pattern: string;
    suggestedCategory: string;
    txIds: string[];
  }) => void;
  onGoToReviewQueue: () => void;
}

export default function PostImportSummaryModal({
  isOpen,
  result,
  fileName,
  onClose,
  onValidateAllHighConfidence,
  onApplyRecurringGroupRule,
  onGoToReviewQueue,
}: PostImportSummaryModalProps) {
  if (!isOpen || !result) return null;

  const [appliedPatterns, setAppliedPatterns] = useState<Set<string>>(new Set());

  const handleApplyGroup = (group: {
    pattern: string;
    suggestedCategory: string;
    txIds: string[];
  }) => {
    onApplyRecurringGroupRule(group);
    setAppliedPatterns((prev) => new Set(prev).add(group.pattern));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-3xl my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 bg-linear-to-r from-emerald-50/50 via-white to-indigo-50/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Importation et analyse terminées avec succès
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Fichier traité : <span className="font-mono font-medium text-slate-700">{fileName}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Main KPI cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* Total */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total détecté
              </span>
              <div className="text-2xl font-black text-slate-900 mt-1">
                {result.totalParsed.toLocaleString("fr-FR")}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">Écritures bancaires nettes</p>
            </div>

            {/* Auto High Confidence */}
            <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  Classées automatiquement
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-md">
                  Confiance élevée
                </span>
              </div>
              <div className="text-2xl font-black text-emerald-700 mt-1">
                {result.highConfidenceCount.toLocaleString("fr-FR")}
              </div>
              <p className="text-[11px] text-emerald-600 mt-0.5">
                {result.totalParsed > 0
                  ? `${Math.round((result.highConfidenceCount / result.totalParsed) * 100)} % des opérations`
                  : "0 %"}
              </p>
            </div>

            {/* To Review */}
            <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
                  À vérifier
                </span>
                <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded-md">
                  Attention
                </span>
              </div>
              <div className="text-2xl font-black text-amber-700 mt-1">
                {(result.lowConfidenceCount + result.mediumConfidenceCount).toLocaleString("fr-FR")}
              </div>
              <p className="text-[11px] text-amber-600 mt-0.5">À confirmer ou réaffecter</p>
            </div>
          </div>

          {/* Direct conclusion text */}
          <div className="p-4 rounded-xl bg-indigo-50/40 border border-indigo-100 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              <strong>Bilan de l'import :</strong> Sur les{" "}
              <strong>{result.totalParsed.toLocaleString("fr-FR")} transactions</strong> du fichier,{" "}
              <strong>{result.highConfidenceCount.toLocaleString("fr-FR")}</strong> ont été catégorisées avec une certitude absolue grâce aux règles et catégories officielles.
              {result.lowConfidenceCount + result.mediumConfidenceCount > 0 ? (
                <span>
                  {" "}Il vous reste{" "}
                  <strong>
                    {(result.lowConfidenceCount + result.mediumConfidenceCount).toLocaleString("fr-FR")} opérations
                  </strong>{" "}
                  à valider en masse ou individuellement.
                </span>
              ) : (
                <span> Toutes vos opérations sont parfaitement classées !</span>
              )}
            </div>
          </div>

          {/* Recurring groups detected (1-click validation) */}
          {result.recurringGroups && result.recurringGroups.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Groupes récurrents détectés (Validation rapide en 1 clic)
                  </h4>
                </div>
                <span className="text-xs text-slate-400">
                  {result.recurringGroups.length} groupe(s) identifié(s)
                </span>
              </div>

              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {result.recurringGroups.slice(0, 6).map((group, idx) => {
                  const isApplied = appliedPatterns.has(group.pattern);
                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-slate-200/90 bg-white hover:border-indigo-200 transition-colors flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <strong className="text-slate-900 font-bold truncate">
                            {group.pattern}
                          </strong>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold shrink-0">
                            {group.count} opérations
                          </span>
                          <span className="text-slate-500 font-mono text-[11px] shrink-0">
                            ({fmtE(group.totalAmount)})
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-600 text-[11px] mt-0.5">
                          <span>Attribution proposée :</span>
                          <span className="font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded-md">
                            {group.suggestedCategory}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isApplied}
                        onClick={() => handleApplyGroup(group)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                          isApplied
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default"
                            : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 cursor-pointer"
                        }`}
                      >
                        {isApplied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Validé</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="w-3.5 h-3.5" />
                            <span>Valider le groupe</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 transition-colors"
          >
            Fermer le résumé
          </button>

          <div className="flex items-center gap-2.5">
            {result.highConfidenceCount > 0 && (
              <button
                type="button"
                onClick={onValidateAllHighConfidence}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors cursor-pointer shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Valider les {result.highConfidenceCount.toLocaleString("fr-FR")} opérations certaines</span>
              </button>
            )}

            <button
              type="button"
              onClick={onGoToReviewQueue}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-xs shadow-indigo-200 cursor-pointer"
            >
              <span>Accéder aux opérations à classer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
