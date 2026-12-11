import React, { useState } from "react";
import { CombinedFinancialData, BalanceSheetData, IncomeStatementData } from "../types";
import { fmtE } from "../utils";
import {
  Layers,
  Scale,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  X,
  ShieldCheck,
  Building2,
  Calendar,
  Sparkles,
  PieChart,
} from "lucide-react";

interface Props {
  isOpen: boolean;
  data: CombinedFinancialData | null;
  onClose: () => void;
  onConfirm: (validatedData: CombinedFinancialData) => void;
}

export default function CombinedFinancialValidationModal({
  isOpen,
  data,
  onClose,
  onConfirm,
}: Props) {
  if (!isOpen || !data) return null;

  const [activeTab, setActiveTab] = useState<"bilan" | "compte_resultat">("bilan");
  const [balanceData, setBalanceData] = useState<BalanceSheetData>({ ...data.balanceSheet });
  const [incomeData, setIncomeData] = useState<IncomeStatementData>({ ...data.incomeStatement });

  function handleConfirm() {
    onConfirm({
      ...data,
      balanceSheet: {
        ...balanceData,
        valide: true,
        dateValidation: new Date().toISOString(),
      },
      incomeStatement: {
        ...incomeData,
        valide: true,
        dateValidation: new Date().toISOString(),
      },
      valide: true,
      dateValidation: new Date().toISOString(),
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-850/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 border border-purple-200/50 dark:border-purple-800/50">
              <Layers size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                  Étape 2 & 3 • Document combiné
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  Exercice {data.exercice}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
                Bilan et Compte de résultat (Double analyse)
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

        {/* Tab switcher: Bilan (Patrimoine) vs Compte de résultat (Performance) */}
        <div className="px-5 sm:px-6 pt-3 border-b border-slate-100 dark:border-slate-800 flex gap-4 bg-slate-50/30 dark:bg-slate-850/30">
          <button
            type="button"
            onClick={() => setActiveTab("bilan")}
            className={`pb-3 text-xs font-bold border-b-2 cursor-pointer transition-colors flex items-center gap-2 ${
              activeTab === "bilan"
                ? "border-purple-600 text-purple-600 dark:text-purple-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Scale size={14} />
            <span>Volet Patrimonial (Bilan comptable)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("compte_resultat")}
            className={`pb-3 text-xs font-bold border-b-2 cursor-pointer transition-colors flex items-center gap-2 ${
              activeTab === "compte_resultat"
                ? "border-purple-600 text-purple-600 dark:text-purple-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <TrendingUp size={14} />
            <span>Volet Performance (Compte de résultat)</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* No bank transaction reminder */}
          <div className="p-3.5 rounded-2xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-800/60 flex items-start gap-3">
            <ShieldCheck size={18} className="text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
            <div className="text-xs text-purple-800 dark:text-purple-300 leading-relaxed">
              <strong>Séparation comptable stricte :</strong> Les deux volets sont restitués séparément pour enrichir
              le patrimoine et la vue annuelle. <em>Aucune écriture bancaire mensuelle n'est créée.</em>
            </div>
          </div>

          {activeTab === "bilan" ? (
            /* Bilan Section */
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Trésorerie de clôture
                  </span>
                  <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums mt-1">
                    {fmtE(balanceData.tresorerieCloture)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Disponibilités bancaires</div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Créances clients
                  </span>
                  <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums mt-1">
                    {fmtE(balanceData.creances)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Sommes à encaisser</div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Dettes globales
                  </span>
                  <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums mt-1">
                    {fmtE(balanceData.dettes)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Fournisseurs, fiscales, emprunts</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Fonds propres / associatifs :</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(balanceData.fondsPropres)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Immobilisations nettes :</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(balanceData.immobilisationsNettes || 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">Trésorerie nette estimée :</span>
                  <span className="font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {fmtE(balanceData.tresorerieNetteEstimee)}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Compte de résultat Section */
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Chiffre d'affaires
                  </span>
                  <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums mt-1">
                    {fmtE(incomeData.chiffreAffaires)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Ventes et prestations</div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Total des charges
                  </span>
                  <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums mt-1">
                    {fmtE(incomeData.totalCharges)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Exploitation annuelle</div>
                </div>

                <div
                  className={`p-4 rounded-2xl border ${
                    incomeData.resultatNet >= 0
                      ? "bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60"
                      : "bg-rose-50/60 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60"
                  }`}
                >
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider block ${
                      incomeData.resultatNet >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"
                    }`}
                  >
                    Résultat net
                  </span>
                  <div
                    className={`text-xl font-black tabular-nums mt-1 ${
                      incomeData.resultatNet >= 0 ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"
                    }`}
                  >
                    {fmtE(incomeData.resultatNet)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Performance de l'exercice</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Charges de personnel :</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(incomeData.chargesPersonnel)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Charges externes :</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(incomeData.chargesExternes)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-600 dark:text-slate-300">Frais financiers :</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(incomeData.chargesFinancieres)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-850">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Annuler
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-lg shadow-purple-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
          >
            <CheckCircle2 size={16} />
            <span>Valider et intégrer le document combiné</span>
          </button>
        </div>
      </div>
    </div>
  );
}
