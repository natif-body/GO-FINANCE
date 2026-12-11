import React, { useState } from "react";
import { useAppContext } from "../context/AppContext";
import { fmtE } from "../utils";
import {
  Scale,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  Building2,
  FileSpreadsheet,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Info,
  CheckCircle2,
  HelpCircle,
  ExternalLink,
  Trash2,
} from "lucide-react";
import BalanceSheetValidationModal from "./BalanceSheetValidationModal";

interface Props {
  onGoToImport?: () => void;
}

export default function AnnualHealthSection({ onGoToImport }: Props) {
  const {
    activeBalanceSheet,
    balanceSheets,
    deleteBalanceSheet,
    saveBalanceSheet,
    metrics,
    setActiveView,
  } = useAppContext();

  const [showDetails, setShowDetails] = useState(false);
  const [editingSheet, setEditingSheet] = useState<boolean>(false);

  if (!activeBalanceSheet) {
    return (
      <div className="bg-gradient-to-r from-slate-900 to-emerald-950 rounded-3xl p-6 text-white shadow-xs border border-emerald-900/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <FileSpreadsheet size={24} />
            </div>
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                Santé financière annuelle
              </span>
              <h3 className="text-lg font-black text-white mt-1">
                Complétez votre vision avec votre bilan comptable
              </h3>
              <p className="text-xs text-slate-300 mt-0.5 max-w-xl">
                Déposez votre bilan annuel ou compte de résultat dans l'encart d'import pour faire apparaître la trésorerie nette réelle, les créances et les dettes.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              if (onGoToImport) onGoToImport();
              else setActiveView("import");
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer shrink-0"
          >
            <span>Déposer un bilan ou compte de résultat</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    );
  }

  const bankTreasury = metrics.currentTreasury;
  const dettes = activeBalanceSheet.dettes || 0;
  const creances = activeBalanceSheet.creances || 0;
  // Dynamic formula: bank account cash + creances - dettes
  const realNetTreasury = bankTreasury + creances - dettes;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden transition-all">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <Scale size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                  Vue annuelle · Santé financière
                </span>
                <span className="text-xs font-bold bg-white/10 text-slate-200 px-2.5 py-0.5 rounded-full">
                  Exercice {activeBalanceSheet.exercice || "Annuel"}
                </span>
                <span className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1">
                  <CheckCircle2 size={12} /> Bilan intégré
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-white mt-1">
                {activeBalanceSheet.documentTitle || "Bilan comptable annuel"}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => setEditingSheet(true)}
              className="text-xs font-bold text-slate-300 hover:text-white bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              Ajuster les chiffres
            </button>
            <button
              onClick={() => deleteBalanceSheet(activeBalanceSheet.id)}
              title="Supprimer ce bilan"
              className="text-xs font-bold text-rose-300 hover:text-rose-100 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Highlighted explanation sentence requested by user */}
        <div className="mt-4 p-4 bg-white/10 backdrop-blur-xs rounded-2xl border border-white/15 text-xs text-white leading-relaxed">
          <span className="font-medium">
            Le compte bancaire affiche <strong className="font-extrabold text-emerald-300 tabular-nums">{fmtE(bankTreasury)}</strong>,
            mais le bilan indique <strong className="font-extrabold text-rose-300 tabular-nums">{fmtE(dettes)} de dettes</strong> à régler
            et <strong className="font-extrabold text-blue-300 tabular-nums">{fmtE(creances)} de créances</strong> à recevoir.
            La <strong className="underline underline-offset-2 decoration-emerald-400 font-black text-white">trésorerie nette réelle estimée est de <span className="tabular-nums">{fmtE(realNetTreasury)}</span></strong>.
          </span>
        </div>
      </div>

      {/* Main 4 Synthetic Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-100 dark:border-slate-800">
        {/* Résultat annuel */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Résultat annuel
          </div>
          <div
            className={`text-xl font-black mt-1 tabular-nums ${
              activeBalanceSheet.resultatExercice >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {activeBalanceSheet.resultatExercice >= 0 ? "+" : ""}
            {fmtE(activeBalanceSheet.resultatExercice)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {activeBalanceSheet.resultatExercice >= 0 ? "Excédent net de l'exercice" : "Déficit annuel"}
          </div>
        </div>

        {/* Sommes restant à payer (Dettes) */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <div className="text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
            Dettes à payer
          </div>
          <div className="text-xl font-black text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
            -{fmtE(dettes)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Fournisseurs, fiscales, sociales
          </div>
        </div>

        {/* Sommes restant à recevoir (Créances) */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <div className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            Créances à recevoir
          </div>
          <div className="text-xl font-black text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
            +{fmtE(creances)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Clients, subventions en attente
          </div>
        </div>

        {/* Fonds propres */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
            Fonds propres
          </div>
          <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums">
            {fmtE(activeBalanceSheet.fondsPropres || 0)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Capitaux propres & réserves
          </div>
        </div>
      </div>

      {/* Details & Risks / Strengths Accordion */}
      <div className="p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Key Risks */}
          <div className="bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/40 rounded-2xl p-4">
            <h4 className="text-xs font-bold text-rose-900 dark:text-rose-200 flex items-center gap-2 mb-2">
              <AlertTriangle size={15} className="text-rose-600 dark:text-rose-400" />
              <span>Principaux risques financiers</span>
            </h4>
            <ul className="space-y-1.5 text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
              {activeBalanceSheet.risquesFinanciers && activeBalanceSheet.risquesFinanciers.length > 0 ? (
                activeBalanceSheet.risquesFinanciers.map((risk, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-rose-500 font-bold">•</span>
                    <span>{risk}</span>
                  </li>
                ))
              ) : (
                <li className="flex items-start gap-1.5">
                  <span className="text-rose-500 font-bold">•</span>
                  <span><span className="tabular-nums font-semibold">{fmtE(dettes)}</span> d'engagements à court terme à anticiper avec la trésorerie disponible.</span>
                </li>
              )}
            </ul>
          </div>

          {/* Key Strengths */}
          <div className="bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl p-4">
            <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2 mb-2">
              <TrendingUp size={15} className="text-emerald-700 dark:text-emerald-400" />
              <span>Points forts & solvabilité</span>
            </h4>
            <ul className="space-y-1.5 text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
              {activeBalanceSheet.pointsForts && activeBalanceSheet.pointsForts.length > 0 ? (
                activeBalanceSheet.pointsForts.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-emerald-600 font-bold">•</span>
                    <span>{pt}</span>
                  </li>
                ))
              ) : (
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>Fonds propres positifs (<span className="tabular-nums font-semibold">{fmtE(activeBalanceSheet.fondsPropres)}</span>) protégeant la structure.</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Toggle Detailed Metrics Breakdown */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-bold cursor-pointer"
          >
            <span>{showDetails ? "Masquer le détail comptable" : "Voir tout le détail comptable extrait"}</span>
            {showDetails ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          <span className="text-slate-400 dark:text-slate-500 text-[11px]">
            Source : {activeBalanceSheet.documentName}
          </span>
        </div>

        {showDetails && (
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
              {activeBalanceSheet.metricsList && activeBalanceSheet.metricsList.map((m) => (
                <div key={m.key} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/80 flex justify-between items-center">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{m.label}</div>
                    {m.sourcePage && (
                      <div className="text-[10px] text-slate-400 dark:text-slate-500">Page {m.sourcePage}</div>
                    )}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {m.amount !== null ? fmtE(m.amount) : "—"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Edit modal */}
      {editingSheet && (
        <BalanceSheetValidationModal
          data={activeBalanceSheet}
          isOpen={editingSheet}
          onClose={() => setEditingSheet(false)}
          onConfirm={(updated) => {
            saveBalanceSheet(updated);
            setEditingSheet(false);
          }}
        />
      )}
    </div>
  );
}
