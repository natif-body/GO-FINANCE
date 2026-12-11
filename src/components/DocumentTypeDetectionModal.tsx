import React, { useState, useEffect } from "react";
import { FinancialDocumentType, DetectedDocumentInfo } from "../types";
import {
  FileText,
  FileSpreadsheet,
  Scale,
  TrendingUp,
  Layers,
  HelpCircle,
  Check,
  ArrowRight,
  ShieldCheck,
  X,
  Sparkles,
  Info,
  CheckCircle2,
  FileCheck,
  BookOpen,
} from "lucide-react";

interface DocumentTypeOption {
  type: FinancialDocumentType;
  title: string;
  shortLabel: string;
  subtitle: string;
  treatment: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color: string;
}

const DOCUMENT_TYPES: DocumentTypeOption[] = [
  {
    type: "bank_statement_pdf",
    title: "Relevé bancaire PDF",
    shortLabel: "Relevé bancaire PDF",
    subtitle: "Extrait de compte mensuel officiel avec solde certifié",
    treatment: "Extrait le compte, la période, le solde de clôture (référence officielle) et les transactions réconciliées.",
    icon: FileText,
    color: "indigo",
  },
  {
    type: "bank_transactions_tabular",
    title: "Fichier Excel / CSV de transactions",
    shortLabel: "Fichier Excel de transactions",
    subtitle: "Export d'opérations bancaires structuré en colonnes",
    treatment: "Analyse intelligente des colonnes, mapping guidé (date, libellé, débit/crédit, solde), déduplication et catégorisation.",
    icon: FileSpreadsheet,
    color: "blue",
  },
  {
    type: "fec_accounting",
    title: "Fichier des Écritures Comptables (FEC)",
    shortLabel: "Fichier FEC",
    subtitle: "Grand livre officiel normalisé (Art. A.47 A-1 du LPF)",
    treatment: "Analyse les journaux, dates, comptes (6xx, 7xx, 445xx, 512xx), vision HT certifiée, TVA collectée/déductible et ventilation sur les catégories actuelles.",
    icon: BookOpen,
    color: "teal",
  },
  {
    type: "balance_sheet",
    title: "Bilan comptable",
    shortLabel: "Bilan comptable",
    subtitle: "Situation patrimoniale annuelle (actif / passif / fonds propres)",
    treatment: "Extrait trésorerie de clôture, créances, dettes, emprunts et fonds propres. Ne crée AUCUNE transaction bancaire.",
    icon: Scale,
    color: "amber",
  },
  {
    type: "income_statement",
    title: "Compte de résultat",
    shortLabel: "Compte de résultat",
    subtitle: "Performance économique annuelle (chiffre d'affaires / charges / résultat net)",
    treatment: "Extrait chiffre d'affaires, charges d'exploitation et résultat net. Enrichit la vue annuelle sans polluer les mouvements bancaires.",
    icon: TrendingUp,
    color: "emerald",
  },
  {
    type: "combined_balance_and_pnl",
    title: "Document combiné (bilan + compte de résultat)",
    shortLabel: "Bilan & Compte de résultat",
    subtitle: "Liasse fiscale complète regroupant patrimoine et compte d'exploitation",
    treatment: "Sépare les deux analyses : situation patrimoniale (bilan) et performance annuelle (compte de résultat) sans créer d'écritures bancaires.",
    icon: Layers,
    color: "purple",
  },
  {
    type: "other_financial",
    title: "Autre document financier",
    shortLabel: "Autre document financier",
    subtitle: "Attestation, échéancier, prévisionnel ou rapport financier général",
    treatment: "Lecture et extraction d'indicateurs financiers généraux sans génération de mouvements de compte.",
    icon: HelpCircle,
    color: "slate",
  },
];

interface Props {
  isOpen: boolean;
  docInfo: DetectedDocumentInfo | null;
  onClose: () => void;
  onConfirmType: (validatedType: FinancialDocumentType, docInfo: DetectedDocumentInfo) => void;
}

export default function DocumentTypeDetectionModal({
  isOpen,
  docInfo,
  onClose,
  onConfirmType,
}: Props) {
  const [selectedType, setSelectedType] = useState<FinancialDocumentType>(
    docInfo?.detectedType || "other_financial"
  );
  const [showTypeSelector, setShowTypeSelector] = useState(false);

  useEffect(() => {
    if (docInfo) {
      setSelectedType(docInfo.detectedType);
      setShowTypeSelector(false);
    }
  }, [docInfo?.id, docInfo?.detectedType]);

  if (!isOpen || !docInfo) return null;

  const isDetectedChoice = selectedType === docInfo.detectedType;
  const currentOption = DOCUMENT_TYPES.find((d) => d.type === selectedType) || DOCUMENT_TYPES[0];

  function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} o`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  }

  function handleValidate() {
    onConfirmType(selectedType, docInfo!);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-850/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-200/50 dark:border-indigo-800/50">
              <Sparkles size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Étape 1 sur 3 • Détection intelligente
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400">
                  {docInfo.confidence}% confiance
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
                Validation du type de document
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Main Statement Banner: « Nous avons détecté : ... » */}
          <div className="bg-gradient-to-br from-indigo-50 via-white to-slate-50 dark:from-slate-850 dark:via-slate-900 dark:to-slate-850 p-5 rounded-2xl border-2 border-indigo-200 dark:border-indigo-900/60 shadow-xs">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-600/20">
                <FileCheck size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
                  Résultat de l'analyse automatique
                </span>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
                  « Nous avons détecté : {docInfo.typeTitle} »
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  Fichier : <span className="font-semibold text-slate-900 dark:text-white">{docInfo.fileName}</span> ({formatSize(docInfo.fileSize)})
                </p>
              </div>
            </div>

            {/* Reasons / Clues */}
            {docInfo.reasons && docInfo.reasons.length > 0 && (
              <div className="mt-4 pt-3 border-t border-indigo-100 dark:border-slate-800/80">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-emerald-500" />
                  <span>Éléments identifiés :</span>
                </div>
                <ul className="space-y-1.5">
                  {docInfo.reasons.map((r, idx) => (
                    <li key={idx} className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* User Confirmation / Modification choice */}
          <div className="bg-slate-50 dark:bg-slate-850 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  Traitement qui sera appliqué :
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {currentOption.treatment}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTypeSelector(!showTypeSelector)}
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0 cursor-pointer px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-900/60"
              >
                {showTypeSelector ? "Masquer la liste" : "Modifier le type"}
              </button>
            </div>
          </div>

          {/* Type Selector List (Expandable or visible when user wants to change) */}
          {showTypeSelector && (
            <div className="space-y-2 pt-1 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Sélectionnez manuellement le type exact :
                </label>
                <span className="text-[11px] text-slate-500">6 types supportés</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DOCUMENT_TYPES.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = selectedType === opt.type;
                  const isOriginal = docInfo.detectedType === opt.type;

                  return (
                    <div
                      key={opt.type}
                      onClick={() => setSelectedType(opt.type)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer text-left relative flex flex-col justify-between ${
                        isSelected
                          ? "border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 shadow-xs ring-2 ring-indigo-500/20"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? "bg-indigo-600 text-white"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                              }`}
                            >
                              <Icon size={15} />
                            </div>
                            <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                              {opt.title}
                            </span>
                          </div>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                              <Check size={12} />
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          {opt.subtitle}
                        </p>
                      </div>

                      {isOriginal && (
                        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                          <Sparkles size={11} />
                          <span>Détecté automatiquement</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Safety rule reminder */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850/80 border border-slate-200/60 dark:border-slate-800 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck size={15} className="text-emerald-500 shrink-0" />
            <span>
              <strong>Règle de sécurité :</strong> Aucune donnée n'est importée sans validation de l'aperçu à l'étape suivante.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-850">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Annuler l'importation
          </button>

          <button
            type="button"
            onClick={handleValidate}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
          >
            {isDetectedChoice ? (
              <>
                <Check size={16} />
                <span>Valider ce type et continuer</span>
              </>
            ) : (
              <>
                <span>Continuer comme « {currentOption.shortLabel} »</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
