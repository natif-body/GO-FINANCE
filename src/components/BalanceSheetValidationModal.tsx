import React, { useState } from "react";
import {
  BalanceSheetData,
  BalanceSheetMetric,
} from "../types";
import { fmtE } from "../utils";
import {
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  X,
  Check,
  Edit2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Scale,
  Building2,
  Receipt,
  PiggyBank,
  ArrowRight,
} from "lucide-react";

interface Props {
  data: BalanceSheetData;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (validatedData: BalanceSheetData) => void;
}

export default function BalanceSheetValidationModal({
  data,
  isOpen,
  onClose,
  onConfirm,
}: Props) {
  if (!isOpen) return null;

  // Local editable state
  const [formData, setFormData] = useState<BalanceSheetData>({
    ...data,
    metricsList: data.metricsList || [],
  });

  const [activeTab, setActiveTab] = useState<"all" | "uncertain" | "recognized">("all");
  const [editingKey, setEditingKey] = useState<string | null>(null);

  // Compute live estimated net cash
  const calculatedNetCash =
    Number(formData.tresorerieCloture || 0) +
    Number(formData.creances || 0) -
    Number(formData.dettes || 0);

  function handleMetricAmountChange(key: string, valueStr: string) {
    const num = parseFloat(valueStr.replace(/\s/g, "").replace(",", ".")) || 0;

    // Update in metricsList
    const updatedList = formData.metricsList.map((m) =>
      m.key === key ? { ...m, amount: num, status: "recognized" as const } : m
    );

    // Update top-level field if matches
    const updated: any = { ...formData, metricsList: updatedList };
    if (key === "tresorerieCloture") updated.tresorerieCloture = num;
    if (key === "creances") updated.creances = num;
    if (key === "dettes") updated.dettes = num;
    if (key === "fondsPropres") updated.fondsPropres = num;
    if (key === "resultatExercice") updated.resultatExercice = num;
    if (key === "produitsAnnuels") updated.produitsAnnuels = num;
    if (key === "chargesAnnuelles") updated.chargesAnnuelles = num;
    if (key === "immobilisationsNettes") updated.immobilisationsNettes = num;
    if (key === "amortissements") updated.amortissements = num;

    updated.tresorerieNetteEstimee =
      Number(updated.tresorerieCloture || 0) +
      Number(updated.creances || 0) -
      Number(updated.dettes || 0);

    setFormData(updated);
  }

  function handleMetricLabelChange(key: string, newLabel: string) {
    const updatedList = formData.metricsList.map((m) =>
      m.key === key ? { ...m, label: newLabel } : m
    );
    setFormData({ ...formData, metricsList: updatedList });
  }

  function handleSaveAndIntegrate() {
    onConfirm({
      ...formData,
      tresorerieNetteEstimee: calculatedNetCash,
      valide: true,
      dateValidation: new Date().toISOString(),
    });
  }

  const recognizedCount = formData.metricsList.filter((m) => m.status === "recognized").length;
  const uncertainCount = formData.metricsList.filter((m) => m.status === "uncertain").length;
  const missingCount = formData.metricsList.filter((m) => m.status === "missing").length;

  const filteredMetrics = formData.metricsList.filter((m) => {
    if (activeTab === "uncertain") return m.status === "uncertain";
    if (activeTab === "recognized") return m.status === "recognized";
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                <FileSpreadsheet size={24} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                    Validation Bilan & Compte de résultat
                  </span>
                  <span className="text-xs font-bold bg-white/10 text-slate-200 px-2 py-0.5 rounded-full">
                    Exercice {formData.exercice || "Annuel"}
                  </span>
                </div>
                <h3 className="text-lg font-black text-white mt-1">
                  {formData.documentTitle || "Bilan comptable annuel"}
                </h3>
              </div>
            </div>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* Confirmation Banner */}
          <div className="mt-4 p-3 bg-white/10 rounded-2xl border border-white/10 flex items-center gap-3 text-xs text-slate-200">
            <Sparkles size={16} className="text-emerald-400 shrink-0" />
            <span className="leading-relaxed">
              <strong>Document détecté :</strong> Bilan comptable et/ou compte de résultat {formData.exercice || ""}.
              Les montants ne sont <strong>pas convertis en faux mouvements mensuels</strong> : ils complètent votre <strong>« Vue annuelle / santé financière »</strong>.
            </span>
          </div>
        </div>

        {/* Synthesis KPI Preview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4 sm:p-5 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Trésorerie de clôture
            </div>
            <div className="text-base font-black text-slate-900 mt-0.5">
              {fmtE(formData.tresorerieCloture || 0)}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Banque, caisse, disponibilités</div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
              Créances à recevoir
            </div>
            <div className="text-base font-black text-blue-700 mt-0.5">
              +{fmtE(formData.creances || 0)}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Clients, subventions en attente</div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">
              Dettes à payer
            </div>
            <div className="text-base font-black text-rose-700 mt-0.5">
              -{fmtE(formData.dettes || 0)}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Fournisseurs, fiscales, sociales</div>
          </div>

          <div className="bg-emerald-50/80 p-3 rounded-xl border border-emerald-200 shadow-2xs">
            <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
              <Scale size={11} />
              <span>Trésorerie nette estimée</span>
            </div>
            <div className="text-base font-black text-emerald-800 mt-0.5">
              {fmtE(calculatedNetCash)}
            </div>
            <div className="text-[10px] text-emerald-700 mt-0.5">Trésorerie + Créances - Dettes</div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 bg-white shrink-0 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                activeTab === "all" ? "bg-slate-900 text-white font-bold" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Tous les indicateurs ({formData.metricsList.length})
            </button>
            <button
              onClick={() => setActiveTab("recognized")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                activeTab === "recognized" ? "bg-emerald-600 text-white font-bold" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <CheckCircle2 size={13} className={activeTab === "recognized" ? "text-white" : "text-emerald-600"} />
              <span>Reconnus ({recognizedCount})</span>
            </button>
            {uncertainCount > 0 && (
              <button
                onClick={() => setActiveTab("uncertain")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  activeTab === "uncertain" ? "bg-amber-500 text-white font-bold" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <AlertTriangle size={13} className={activeTab === "uncertain" ? "text-white" : "text-amber-500"} />
                <span>À confirmer ({uncertainCount})</span>
              </button>
            )}
          </div>

          <div className="text-xs text-slate-500 hidden sm:block">
            Cliquez sur un montant pour l'ajuster avant validation
          </div>
        </div>

        {/* Metrics List (Scrollable) */}
        <div className="p-5 overflow-y-auto space-y-3 flex-1">
          {filteredMetrics.map((metric) => {
            const isEditing = editingKey === metric.key;
            return (
              <div
                key={metric.key}
                className={`p-3.5 rounded-2xl border transition-all ${
                  metric.status === "uncertain"
                    ? "bg-amber-50/60 border-amber-200"
                    : metric.status === "recognized"
                    ? "bg-white border-slate-200 hover:border-slate-300"
                    : "bg-slate-50 border-slate-200/80 text-slate-400"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                        metric.status === "recognized"
                          ? "bg-emerald-100 text-emerald-700"
                          : metric.status === "uncertain"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {metric.status === "recognized" && <Check size={14} />}
                      {metric.status === "uncertain" && <AlertTriangle size={14} />}
                      {metric.status === "missing" && <HelpCircle size={14} />}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{metric.label}</span>
                        {metric.sourcePage && (
                          <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                            Page {metric.sourcePage}
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            metric.status === "recognized"
                              ? "bg-emerald-100 text-emerald-800"
                              : metric.status === "uncertain"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {metric.status === "recognized"
                            ? "Donnée reconnue"
                            : metric.status === "uncertain"
                            ? "À confirmer"
                            : "Non mentionné"}
                        </span>
                      </div>
                      {metric.notes && (
                        <p className="text-[11px] text-slate-500 mt-0.5">{metric.notes}</p>
                      )}
                    </div>
                  </div>

                  {/* Amount / Inline Editor */}
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <div className="relative">
                      <input
                        type="text"
                        defaultValue={metric.amount !== null ? String(metric.amount) : "0"}
                        onBlur={(e) => handleMetricAmountChange(metric.key, e.target.value)}
                        className="w-32 px-2.5 py-1.5 text-right font-black text-sm bg-white border border-slate-300 rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
                        placeholder="0.00"
                      />
                      <span className="absolute right-2 top-1.5 text-xs text-slate-400 font-bold pointer-events-none">
                        €
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Financial Highlights & Risks from Analysis */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {formData.pointsForts && formData.pointsForts.length > 0 && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4">
                <h5 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5 mb-2">
                  <TrendingUp size={14} className="text-emerald-700" />
                  <span>Points forts identifiés</span>
                </h5>
                <ul className="space-y-1.5 text-xs text-emerald-800">
                  {formData.pointsForts.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">•</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {formData.risquesFinanciers && formData.risquesFinanciers.length > 0 && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4">
                <h5 className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-2">
                  <AlertTriangle size={14} className="text-amber-700" />
                  <span>Points de vigilance & dettes</span>
                </h5>
                <ul className="space-y-1.5 text-xs text-amber-800">
                  {formData.risquesFinanciers.map((r, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-amber-600 font-bold">•</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <p className="text-xs text-slate-500">
            Ce document enrichira la section <strong>« Vue annuelle / santé financière »</strong> du tableau de bord.
          </p>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Annuler
            </button>

            <button
              onClick={handleSaveAndIntegrate}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
            >
              <ShieldCheck size={16} />
              <span>Valider & intégrer à la santé financière</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
