import React, { useState } from "react";
import { IncomeStatementData } from "../types";
import { fmtE } from "../utils";
import {
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  AlertTriangle,
  X,
  Check,
  ShieldCheck,
  Calendar,
  Sparkles,
  PieChart,
  DollarSign,
  Receipt,
  Users,
  Briefcase,
  Layers,
} from "lucide-react";

interface Props {
  isOpen: boolean;
  data: IncomeStatementData | null;
  onClose: () => void;
  onConfirm: (validatedData: IncomeStatementData) => void;
}

export default function IncomeStatementValidationModal({
  isOpen,
  data,
  onClose,
  onConfirm,
}: Props) {
  if (!isOpen || !data) return null;

  const [formData, setFormData] = useState<IncomeStatementData>({ ...data });

  function handleFieldChange(field: keyof IncomeStatementData, value: number) {
    const updated = { ...formData, [field]: value };
    // Recalculate
    updated.totalProduits = updated.chiffreAffaires + updated.autresProduits;
    updated.totalCharges =
      updated.chargesPersonnel + updated.chargesExternes + updated.chargesFinancieres ||
      updated.chargesExploitation;
    updated.resultatExploitation = updated.totalProduits - updated.totalCharges;
    updated.resultatNet = updated.totalProduits - updated.totalCharges;
    setFormData(updated);
  }

  function handleValidate() {
    onConfirm({
      ...formData,
      valide: true,
      dateValidation: new Date().toISOString(),
    });
  }

  const isProfitable = formData.resultatNet >= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-850/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-200/50 dark:border-emerald-800/50">
              <TrendingUp size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Étape 2 & 3 • Aperçu & Intégration
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  Exercice {formData.exercice}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
                Vérification du compte de résultat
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
          {/* Isolation banner: no bank transactions created! */}
          <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 flex items-start gap-3">
            <ShieldCheck size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
              <strong>Aucune transaction bancaire mensuelle ne sera créée.</strong> Les données extraites enrichissent
              directement la vue annuelle globale et les prévisions financières de votre structure sans polluer les écritures de compte.
            </div>
          </div>

          {/* Top KPIs Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Chiffre d'affaires
              </span>
              <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums mt-1">
                {fmtE(formData.chiffreAffaires)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Produits d'activité</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Total des charges
              </span>
              <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums mt-1">
                {fmtE(formData.totalCharges)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Personnel, achats, fixes</div>
            </div>

            <div
              className={`p-4 rounded-2xl border ${
                isProfitable
                  ? "bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60"
                  : "bg-rose-50/60 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60"
              }`}
            >
              <span
                className={`text-[11px] font-bold uppercase tracking-wider block ${
                  isProfitable ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"
                }`}
              >
                Résultat net
              </span>
              <div
                className={`text-xl font-black tabular-nums mt-1 ${
                  isProfitable ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"
                }`}
              >
                {fmtE(formData.resultatNet)}
              </div>
              <div
                className={`text-[11px] font-medium mt-0.5 ${
                  isProfitable ? "text-emerald-600/80" : "text-rose-600/80"
                }`}
              >
                {isProfitable ? "Bénéfice de l'exercice" : "Perte de l'exercice"}
              </div>
            </div>
          </div>

          {/* Breakdown of Extracted Categories */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Détail des postes financiers extraits
            </h4>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">Ventes & Chiffre d'affaires :</span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {fmtE(formData.chiffreAffaires)}
                </span>
              </div>

              {formData.autresProduits > 0 && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Autres produits & subventions :</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(formData.autresProduits)}
                  </span>
                </div>
              )}

              {formData.chargesPersonnel > 0 && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Charges de personnel & salaires :</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(formData.chargesPersonnel)}
                  </span>
                </div>
              )}

              {formData.chargesExternes > 0 && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Charges externes (loyer, prestataires) :</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(formData.chargesExternes)}
                  </span>
                </div>
              )}

              {formData.chargesFinancieres > 0 && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-300">Frais financiers & intérêts :</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(formData.chargesFinancieres)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Observations */}
          {formData.pointsForts && formData.pointsForts.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 text-xs space-y-1.5">
              <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px] block">
                Points clés analysés :
              </span>
              {formData.pointsForts.map((pt, i) => (
                <div key={i} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
                  <span>{pt}</span>
                </div>
              ))}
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
            onClick={handleValidate}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
          >
            <CheckCircle2 size={16} />
            <span>Valider et intégrer le compte de résultat</span>
          </button>
        </div>
      </div>
    </div>
  );
}
