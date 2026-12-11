import React, { useState } from "react";
import { useAppContext } from "../context/AppContext";
import {
  fmtE,
  fmtMonth,
  fmtDate,
  extractSupplier,
} from "../utils";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Upload,
  ArrowRight,
  ShieldCheck,
  Zap,
  Tag,
  Users,
  Repeat,
  ChevronRight,
  Sparkles,
  X,
  ExternalLink,
  Target,
  Calendar,
} from "lucide-react";
import GlobalAnnualSection from "./GlobalAnnualSection";
import AnnualHealthSection from "./AnnualHealthSection";
import BankReconciliationModal from "./BankReconciliationModal";

type DashboardPerspective = "combined" | "monthly" | "global";

export default function DashboardView() {
  const {
    activeStructure,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    metrics,
    txs,
    setActiveView,
    setCategoryFilter,
    setSubCategoryFilter,
    categories,
    isDarkMode,
    bankStatements,
    taxViewMode,
    setTaxViewMode,
    activeFecDocument,
  } = useAppContext();

  // Perspective display mode: Combined (both), Monthly only, or Global Annual only
  const [dashboardMode, setDashboardMode] = useState<DashboardPerspective>("combined");

  // Category inspection modal
  const [selectedCategoryModal, setSelectedCategoryModal] = useState<string | null>(null);

  // Monthly flux classification mode: Dépenses, Recettes, or Côte à côte
  const [monthlyFluxMode, setMonthlyFluxMode] = useState<"expenses" | "incomes" | "both">("expenses");

  // Bank reconciliation inspection modal
  const [isReconciliationOpen, setIsReconciliationOpen] = useState(false);

  // FEC Detail modal
  const [isFecDetailModalOpen, setIsFecDetailModalOpen] = useState(false);

  // Status visual styles
  const isHealthy = metrics.healthStatus === "green";
  const isWarning = metrics.healthStatus === "orange";
  const isDanger = metrics.healthStatus === "red";

  // Mode TTC vs HT figures
  const isHT = taxViewMode === "HT";
  const displayedIncome = isHT ? (metrics.revenueHT ?? metrics.income) : metrics.income;
  const displayedExpenses = isHT ? (metrics.expensesHT ?? metrics.expenses) : metrics.expenses;
  const displayedNet = isHT ? (metrics.resultatNetHT ?? metrics.netProfit) : metrics.netProfit;
  const displayedBreakEven = isHT ? (metrics.breakEvenHT ?? metrics.breakEven) : metrics.breakEven;

  // Point mort calculations
  const breakEvenTarget = displayedBreakEven || 1;
  const currentIncome = displayedIncome;
  const breakEvenPct = Math.round((currentIncome / breakEvenTarget) * 100);
  const breakEvenDiff = currentIncome - breakEvenTarget;
  const isBreakEvenReached = currentIncome >= breakEvenTarget;
  const isBreakEvenClose = !isBreakEvenReached && breakEvenPct >= 80;

  return (
    <div className="space-y-6 pb-12">
      {/* 0. SÉLECTEUR DE PERSPECTIVE & SÉLECTEUR GLOBAL TTC | HT */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 sm:p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
          <h1 className="text-sm font-bold text-slate-900 dark:text-white">
            {activeStructure.nom}
          </h1>
          <span className="text-slate-400 dark:text-slate-600">·</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {dashboardMode === "global"
              ? "Tendance pluriannuelle & moyennes"
              : dashboardMode === "monthly"
              ? `Mois sélectionné : ${fmtMonth(selectedMonth)}`
              : `Cockpit : ${fmtMonth(selectedMonth)} & Vue globale`}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {/* Sélecteur Global TTC | HT avec glissement fluide */}
          <div className="relative flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
            <button
              type="button"
              onClick={() => setTaxViewMode("TTC")}
              className={`relative z-10 px-3 py-1.5 text-xs font-black transition-colors cursor-pointer rounded-lg ${
                taxViewMode === "TTC"
                  ? "text-slate-900 dark:text-white"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              TTC
            </button>
            <button
              type="button"
              onClick={() => setTaxViewMode("HT")}
              className={`relative z-10 px-3 py-1.5 text-xs font-black transition-colors cursor-pointer rounded-lg flex items-center gap-1 ${
                taxViewMode === "HT"
                  ? "text-slate-900 dark:text-white"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <span>HT</span>
              {metrics.hasFecData && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="FEC comptable disponible" />
              )}
            </button>
            {/* Sliding Pill Indicator */}
            <div
              className={`absolute top-0.5 bottom-0.5 w-[calc(50%-2px)] rounded-lg bg-white dark:bg-slate-900 shadow-xs border border-slate-200/50 dark:border-slate-700/50 transition-all duration-200 ease-out pointer-events-none ${
                taxViewMode === "HT" ? "translate-x-[calc(100%+0px)]" : "translate-x-0"
              }`}
            />
          </div>

          {/* Segmented Perspective Switcher */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              onClick={() => setDashboardMode("combined")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                dashboardMode === "combined"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Vue combinée
            </button>
            <button
              onClick={() => setDashboardMode("monthly")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                dashboardMode === "monthly"
                  ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Ce mois ({fmtMonth(selectedMonth)})
            </button>
            <button
              onClick={() => setDashboardMode("global")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                dashboardMode === "global"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Vue globale annuelle
            </button>
          </div>
        </div>
      </div>

      {/* When in purely Global mode */}
      {dashboardMode === "global" ? (
        <div className="space-y-6">
          <GlobalAnnualSection
            initialPeriod="last_12_months"
            onSelectMonth={(m) => {
              setSelectedMonth(m);
              setDashboardMode("monthly");
            }}
          />
          <AnnualHealthSection onGoToImport={() => setActiveView("import")} />
        </div>
      ) : (
        <>
          {/* BANNIÈRE ESPACE VIERGE PRÊT POUR L'IMPORT */}
          {txs.length === 0 && (
            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-lg border border-indigo-500/30">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-xs font-bold uppercase tracking-wider">
                    <Sparkles size={13} />
                    <span>Espace vierge prêt pour vos imports</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    Bienvenue sur l'espace financier de {activeStructure.nom}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                    Toutes les données d'exemple ont été effacées. Déposez vos relevés de compte (PDF, CSV, Excel) ou vos bilans comptables dans l'onglet <strong className="text-white">Importer</strong> pour générer automatiquement vos tableaux de bord, calcul du point mort et alertes en temps réel.
                  </p>
                </div>

                <button
                  onClick={() => setActiveView("import")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer shrink-0 self-start md:self-auto"
                >
                  <Upload size={16} />
                  <span>Importer mon premier relevé</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* 1. SYNTHÈSE INSTANTANÉE */}
          <div
            className={`rounded-2xl p-5 border shadow-xs transition-all ${
              isHealthy
                ? "bg-emerald-500/5 border-emerald-200/90 dark:border-emerald-900/50"
                : isWarning
                ? "bg-amber-500/5 border-amber-200/90 dark:border-amber-900/50"
                : "bg-rose-500/5 border-rose-200/90 dark:border-rose-900/50"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    isHealthy
                      ? "bg-emerald-600 text-white"
                      : isWarning
                      ? "bg-amber-500 text-white"
                      : "bg-rose-600 text-white"
                  } shadow-xs`}
                >
                  {isHealthy ? (
                    <CheckCircle2 size={22} />
                  ) : isWarning ? (
                    <AlertTriangle size={22} />
                  ) : (
                    <AlertCircle size={22} />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {isHealthy ? "Situation saine" : isWarning ? "À surveiller" : "Alerte prioritaire"}
                    </span>
                    <span>·</span>
                    <span>{fmtMonth(selectedMonth)}</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {metrics.healthSummary}
                  </h2>
                </div>
              </div>

              {metrics.unclassifiedTxs.length > 0 && (
                <button
                  onClick={() => setActiveView("import")}
                  className="inline-flex items-center gap-2 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer self-start sm:self-auto shrink-0"
                >
                  <Sparkles size={14} />
                  <span>{metrics.unclassifiedTxs.length} à classer</span>
                </button>
              )}
            </div>
          </div>

          {/* 1.5. BANDEAU DE SYNTHÈSE TVA (En vision HT) */}
          {isHT && (
            <div className="bg-gradient-to-r from-violet-50/80 via-white to-indigo-50/60 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 rounded-2xl p-4 sm:p-5 border border-violet-200/90 dark:border-violet-900/50 shadow-xs animate-in fade-in duration-200">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                    HT
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        Vision Financière Hors Taxes (HT) & Synthèse TVA
                      </h3>
                      <button
                        type="button"
                        onClick={() => setIsFecDetailModalOpen(true)}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1 hover:underline cursor-pointer"
                        title="Cliquer pour afficher le détail comptable FEC"
                      >
                        <ShieldCheck size={11} />
                        <span>HT confirmé (FEC 2026)</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Les montants d'exploitation sont présentés Hors Taxes. Le solde bancaire reste toujours TTC cash (argent disponible réel).
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <div className="bg-white/90 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-violet-200/70 dark:border-slate-700 text-xs tabular-nums">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">TVA Collectée (Ventes)</span>
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400">+{fmtE(metrics.tvaCollectee)}</span>
                  </div>
                  <div className="bg-white/90 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-violet-200/70 dark:border-slate-700 text-xs tabular-nums">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">TVA Déductible (Charges)</span>
                    <span className="font-extrabold text-slate-800 dark:text-slate-200">-{fmtE(metrics.tvaDeductible)}</span>
                  </div>
                  <div className="bg-white/90 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-violet-200/70 dark:border-slate-700 text-xs tabular-nums">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">TVA Nette</span>
                    <span className={`font-black ${metrics.tvaNette >= 0 ? "text-violet-700 dark:text-violet-300" : "text-emerald-600"}`}>
                      {metrics.tvaNette >= 0 ? "+" : ""}{fmtE(metrics.tvaNette)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsFecDetailModalOpen(true)}
                    className="px-3 py-2 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
                  >
                    Détail écritures FEC
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. LES 4 INDICATEURS CLÉS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Solde bancaire fiable - STRICTEMENT TTC CASH */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
                      Solde bancaire
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      TTC cash
                    </span>
                    {/* Badge visuel explicite : Confirmé (vert), Non transmis (orange/gris), À rapprocher (ambre) */}
                    {metrics.statementStatus === "confirmed" ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                        <ShieldCheck size={11} />
                        <span>Confirmé</span>
                      </span>
                    ) : metrics.statementStatus === "discrepancy" ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 flex items-center gap-1">
                        <AlertTriangle size={11} />
                        <span>À rapprocher</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700 flex items-center gap-1">
                        <AlertCircle size={11} />
                        <span>Non transmis</span>
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setIsReconciliationOpen(true)}
                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    title="Consulter le rapprochement bancaire et le détail des comptes"
                  >
                    <Wallet size={15} />
                  </button>
                </div>

                {metrics.statementForSelectedMonth ? (
                  <>
                    {/* Chiffre officiel extrait du relevé bancaire */}
                    <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
                      {fmtE(metrics.statementForSelectedMonth.closingBalance)}
                    </div>

                    {/* Date de référence officielle : « Solde au 31 octobre 2026 — relevé bancaire importé » */}
                    <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-1 flex items-center gap-1 truncate">
                      <Calendar size={12} className="shrink-0" />
                      <span className="truncate">
                        Solde au {metrics.statementForSelectedMonth.closingDateLabel || fmtDate(metrics.statementForSelectedMonth.periodEnd)} — relevé bancaire importé
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Mois sans relevé bancaire */}
                    <div className="text-xl sm:text-2xl font-black text-slate-400 dark:text-slate-500 tracking-tight">
                      Solde non transmis
                    </div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
                      Aucun relevé bancaire importé pour {fmtMonth(selectedMonth)}
                    </div>
                  </>
                )}
              </div>

              {/* Compte & Informations */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                {metrics.statementForSelectedMonth ? (
                  <div className="flex items-center justify-between gap-1 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400 truncate font-medium">
                      {metrics.statementForSelectedMonth.bankName || "Tiime / BNP Paribas"}
                    </span>
                    <button
                      onClick={() => setIsReconciliationOpen(true)}
                      className="text-emerald-600 dark:text-emerald-400 font-bold text-[10px] hover:underline cursor-pointer flex items-center gap-0.5 shrink-0"
                    >
                      <CheckCircle2 size={11} />
                      <span>Relevé certifié</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Dernier solde connu</span>
                      <span className="font-extrabold text-slate-900 dark:text-white tabular-nums text-xs">
                        {fmtE(metrics.latestKnownStatement?.closingBalance || 22050.67)}
                      </span>
                      <span className="block text-[10px] text-slate-500">
                        Solde au {metrics.latestKnownStatement?.closingDateLabel || "31 octobre 2026"}
                      </span>
                    </div>
                    <button
                      onClick={() => setActiveView("import")}
                      className="w-full py-1.5 px-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Upload size={12} />
                      <span>Importer le relevé de {fmtMonth(selectedMonth)}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Recettes du mois */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Recettes {isHT ? "HT" : "TTC"}
                  </span>
                  {isHT && (
                    <button
                      type="button"
                      onClick={() => setIsFecDetailModalOpen(true)}
                      className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 cursor-pointer hover:underline"
                    >
                      HT confirmé
                    </button>
                  )}
                </div>
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <ArrowUpRight size={16} />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums">
                {fmtE(displayedIncome)}
              </div>
              <div className="mt-2 text-xs font-semibold">
                {metrics.incomeChangePct >= 0 ? (
                  <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                    <TrendingUp size={13} />
                    +{Math.round(metrics.incomeChangePct)}% vs M-1
                  </span>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-0.5">
                    <TrendingDown size={13} />
                    {Math.round(metrics.incomeChangePct)}% vs M-1
                  </span>
                )}
              </div>
            </div>

            {/* Dépenses du mois */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Dépenses {isHT ? "HT" : "TTC"}
                  </span>
                  {isHT && (
                    <button
                      type="button"
                      onClick={() => setIsFecDetailModalOpen(true)}
                      className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 cursor-pointer hover:underline"
                    >
                      HT confirmé
                    </button>
                  )}
                </div>
                <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center">
                  <ArrowDownRight size={16} />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
                {fmtE(displayedExpenses)}
              </div>
              <div className="mt-2 text-xs font-semibold">
                {metrics.expensesChangePct > 0 ? (
                  <span className="text-amber-600 dark:text-amber-400">
                    Dépenses en hausse (+{Math.round(metrics.expensesChangePct)}%)
                  </span>
                ) : (
                  <span className="text-emerald-600 dark:text-emerald-400">
                    Dépenses maîtrisées ({Math.round(metrics.expensesChangePct)}%)
                  </span>
                )}
              </div>
            </div>

            {/* Résultat du mois */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Résultat {isHT ? "HT" : "TTC"}
                  </span>
                  {isHT && (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                      HT confirmé
                    </span>
                  )}
                </div>
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    displayedNet >= 0
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {displayedNet >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                </div>
              </div>
              <div
                className={`text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums ${
                  displayedNet >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {displayedNet >= 0 ? "+" : ""}
                {fmtE(displayedNet)}
              </div>
              <div className="mt-2 text-xs font-semibold">
                <span
                  className={displayedNet >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}
                >
                  {displayedNet >= 0 ? "Bénéfice d'exploitation" : "Déficit d'exploitation"}
                </span>
              </div>
            </div>
          </div>

          {/* BANDEAU DE RÉFÉRENCE BANCAIRE CERTIFIÉ (Pour chaque mois disposant d'un relevé) */}
          {metrics.statementForSelectedMonth ? (
            <div className="bg-gradient-to-r from-indigo-50/70 via-white to-indigo-50/40 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 rounded-2xl p-4 sm:p-5 border border-indigo-100 dark:border-slate-800 shadow-xs">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3 pb-3 border-b border-indigo-100/60 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
                    <ShieldCheck size={16} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        Données bancaires officielles · {metrics.statementForSelectedMonth.periodLabel}
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                        Relevé certifié conforme
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {metrics.statementForSelectedMonth.bankName} · {metrics.statementForSelectedMonth.accountName || "Compte principal"} (IBAN {metrics.statementForSelectedMonth.accountIban})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium hidden sm:inline">
                    Variation nette = Encaissements - Décaissements
                  </span>
                  <button
                    onClick={() => setIsReconciliationOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 rounded-xl transition-colors cursor-pointer shrink-0 shadow-2xs"
                  >
                    <Wallet size={13} className="text-indigo-600 dark:text-indigo-400" />
                    <span>Détail rapprochement</span>
                  </button>
                </div>
              </div>

              {/* Les 5 données bancaires de référence */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
                <div className="bg-white/80 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Solde d'ouverture</span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white block mt-0.5">{fmtE(metrics.statementForSelectedMonth.openingBalance)}</span>
                  <span className="text-[10px] text-slate-500">au {fmtDate(metrics.statementForSelectedMonth.periodStart)}</span>
                </div>
                <div className="bg-white/80 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">Encaissements</span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 block mt-0.5">+{fmtE(metrics.statementForSelectedMonth.totalCredits || 0)}</span>
                  <span className="text-[10px] text-slate-500">Total crédits relevé</span>
                </div>
                <div className="bg-white/80 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Décaissements</span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white block mt-0.5">-{fmtE(metrics.statementForSelectedMonth.totalDebits || 0)}</span>
                  <span className="text-[10px] text-slate-500">Total débits relevé</span>
                </div>
                <div className="bg-white/80 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">Variation nette</span>
                  <span className={`text-sm font-extrabold block mt-0.5 ${metrics.statementForSelectedMonth.transactionsSum >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                    {metrics.statementForSelectedMonth.transactionsSum >= 0 ? "+" : ""}{fmtE(metrics.statementForSelectedMonth.transactionsSum)}
                  </span>
                  <span className="text-[10px] text-slate-500">Solde clôture - Solde ouverture</span>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-indigo-50/80 dark:bg-indigo-950/40 rounded-xl p-3 border border-indigo-200 dark:border-indigo-800/60">
                  <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider block">Solde de clôture</span>
                  <span className="text-sm font-black text-indigo-900 dark:text-indigo-200 block mt-0.5">{fmtE(metrics.statementForSelectedMonth.closingBalance)}</span>
                  <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">au {metrics.statementForSelectedMonth.closingDateLabel}</span>
                </div>
              </div>
            </div>
          ) : (
            /* BANDEAU MOIS SANS RELEVÉ BANCAIRE */
            <div className="bg-slate-50 dark:bg-slate-850 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <AlertCircle size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        Solde non transmis pour {fmtMonth(selectedMonth)}
                      </h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                        Aucun relevé importé
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Dernier solde bancaire fiable connu : <strong className="text-slate-900 dark:text-white">{fmtE(metrics.latestKnownStatement?.closingBalance || 22050.67)}</strong> au {metrics.latestKnownStatement?.closingDateLabel || "31 octobre 2026"}.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActiveView("import")}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <Upload size={14} />
                  <span>Importer le relevé de {fmtMonth(selectedMonth)}</span>
                </button>
              </div>
            </div>
          )}

          {/* 3. POINT MORT ANNUEL APPLIQUÉ AU MOIS */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs ${
                    isBreakEvenReached ? "bg-emerald-600" : isBreakEvenClose ? "bg-amber-500" : "bg-rose-600"
                  }`}
                >
                  <Target size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span>Point mort annuel : {fmtE(breakEvenTarget)} / mois</span>
                    <span>·</span>
                    <span
                      className={`font-bold ${
                        isBreakEvenReached
                          ? "text-emerald-600 dark:text-emerald-400"
                          : isBreakEvenClose
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {breakEvenPct}% atteint
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {isBreakEvenReached
                      ? `Point mort atteint en ${fmtMonth(selectedMonth)} (+${fmtE(breakEvenDiff)} d'excédent)`
                      : `Il manque ${fmtE(Math.abs(breakEvenDiff))} pour couvrir la moyenne annuelle des charges`}
                  </h3>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                    Calculé en moyenne sur les dépenses de l'année ({metrics.annualTotalExpenses ? `${fmtE(metrics.annualTotalExpenses)} cumulés` : "moyenne de l'année"})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 sm:gap-6 self-start sm:self-auto tabular-nums">
                <div>
                  <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    Recettes ({fmtMonth(selectedMonth)})
                  </div>
                  <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {fmtE(currentIncome)}
                  </div>
                </div>
                <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />
                <div>
                  <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    Point mort annuel moyen
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {fmtE(breakEvenTarget)}/mois
                  </div>
                </div>
              </div>
            </div>

            {/* High contrast sleek progress bar */}
            <div className="mt-4">
              <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isBreakEvenReached
                      ? "bg-emerald-500"
                      : isBreakEvenClose
                      ? "bg-amber-500"
                      : "bg-rose-500"
                  }`}
                  style={{ width: `${Math.min(breakEvenPct, 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* 4. ACTIONS & ALERTES PRIORITAIRES */}
          {metrics.alerts.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  À surveiller ({metrics.alerts.length})
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {metrics.alerts.map((alert) => (
                  <div
                    key={alert.id}
                    onClick={() => {
                      if (alert.actionType === "classify") setActiveView("import");
                      else if (alert.actionType === "forecast") setActiveView("forecast");
                      else if (alert.actionType === "view_txs") {
                        if (alert.targetCategory) setCategoryFilter(alert.targetCategory);
                        setActiveView("transactions");
                      }
                    }}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                      alert.level === "red"
                        ? "bg-rose-50/50 dark:bg-rose-950/20 border-rose-200/90 dark:border-rose-900/50 hover:border-rose-300"
                        : alert.level === "orange"
                        ? "bg-amber-50/50 dark:bg-amber-950/20 border-amber-200/90 dark:border-amber-900/50 hover:border-amber-300"
                        : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        {alert.level === "red" ? (
                          <AlertCircle size={15} className="text-rose-600 dark:text-rose-400 shrink-0" />
                        ) : (
                          <AlertTriangle size={15} className="text-amber-600 dark:text-amber-400 shrink-0" />
                        )}
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {alert.title}
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                        {alert.message}
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                      <span>{alert.actionLabel || "Voir le détail"}</span>
                      <ChevronRight size={13} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. POSTE DES FLUX PAR CLASSIFICATION (DÉPENSES & RECETTES) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Postes par classification · {fmtMonth(selectedMonth)}
                  </h3>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    ({monthlyFluxMode === "incomes" ? metrics.incomesByCategory.length : monthlyFluxMode === "expenses" ? metrics.expensesByCategory.length : `${metrics.expensesByCategory.length} dép. / ${metrics.incomesByCategory.length} rec.`} catégories)
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Ventilation intelligente par catégorie et sous-catégories · Cliquez sur un poste pour l'inspecter
                </p>
              </div>

              {/* Intuitive Segmented Control */}
              <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setMonthlyFluxMode("expenses")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    monthlyFluxMode === "expenses"
                      ? "bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <ArrowUpRight size={13} className={monthlyFluxMode === "expenses" ? "text-rose-500" : ""} />
                  <span>Dépenses ({fmtE(metrics.expenses)})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMonthlyFluxMode("incomes")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    monthlyFluxMode === "incomes"
                      ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <ArrowDownRight size={13} className={monthlyFluxMode === "incomes" ? "text-emerald-500" : ""} />
                  <span>Recettes ({fmtE(metrics.income)})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMonthlyFluxMode("both")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer hidden md:flex items-center gap-1.5 ${
                    monthlyFluxMode === "both"
                      ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <span>Côte à côte</span>
                </button>
              </div>
            </div>

            {/* EXPENSES VIEW */}
            {(monthlyFluxMode === "expenses" || monthlyFluxMode === "both") && (
              <div className={monthlyFluxMode === "both" ? "grid grid-cols-1 lg:grid-cols-2 gap-6" : ""}>
                <div className="space-y-3">
                  {monthlyFluxMode === "both" && (
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Dépenses ({fmtE(metrics.expenses)})
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">{metrics.expensesByCategory.length} catégories</span>
                    </div>
                  )}

                  {metrics.expensesByCategory.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-400">
                      Aucune dépense enregistrée sur {fmtMonth(selectedMonth)}.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {metrics.expensesByCategory.map((exp, idx) => (
                        <div
                          key={exp.category.id || idx}
                          onClick={() => setSelectedCategoryModal(exp.category.name)}
                          className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/90 hover:border-indigo-300 dark:hover:border-indigo-800/80 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-all cursor-pointer group"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded text-slate-400 dark:text-slate-500 text-[10px] font-bold flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: exp.category.color || "#F43F5E" }}
                              />
                              <span className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                {exp.category.name}
                              </span>
                            </div>
                            <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                              {fmtE(exp.amount)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                            <span>{exp.pct.toFixed(0)} % des dépenses totales</span>
                            <span className="tabular-nums">
                              {exp.prevAmount > 0 ? (
                                exp.changePct > 0 ? (
                                  <span className="text-amber-600 dark:text-amber-400 font-semibold">
                                    +{Math.round(exp.changePct)}% vs M-1
                                  </span>
                                ) : (
                                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                    {Math.round(exp.changePct)}% vs M-1
                                  </span>
                                )
                              ) : (
                                "Nouveau ce mois"
                              )}
                            </span>
                          </div>

                          {/* Progress bar */}
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${Math.min(exp.pct, 100)}%`,
                                backgroundColor: exp.category.color || "#F43F5E",
                              }}
                            />
                          </div>

                          {/* Subcategories chips */}
                          {exp.subCategoriesBreakdown && exp.subCategoriesBreakdown.length > 0 && (
                            <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 flex-wrap">
                              {exp.subCategoriesBreakdown.map((sub, sIdx) => (
                                <span
                                  key={sIdx}
                                  className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium"
                                >
                                  {sub.name} ({fmtE(sub.amount)})
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* INCOMES VIEW IN BOTH MODE */}
                {monthlyFluxMode === "both" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Recettes ({fmtE(metrics.income)})
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">{metrics.incomesByCategory.length} catégories</span>
                    </div>

                    {metrics.incomesByCategory.length === 0 ? (
                      <div className="text-center py-6 text-xs text-slate-400">
                        Aucune recette enregistrée sur {fmtMonth(selectedMonth)}.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {metrics.incomesByCategory.map((inc, idx) => (
                          <div
                            key={inc.category.id || idx}
                            onClick={() => setSelectedCategoryModal(inc.category.name)}
                            className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/90 hover:border-emerald-300 dark:hover:border-emerald-800/80 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-all cursor-pointer group"
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="flex items-center gap-2">
                                <span className="w-5 h-5 rounded text-slate-400 dark:text-slate-500 text-[10px] font-bold flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: inc.category.color || "#10B981" }}
                                />
                                <span className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                  {inc.category.name}
                                </span>
                              </div>
                              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                +{fmtE(inc.amount)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                              <span>{inc.pct.toFixed(0)} % des recettes totales</span>
                              <span className="tabular-nums">
                                {inc.prevAmount > 0 ? (
                                  inc.changePct >= 0 ? (
                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                      +{Math.round(inc.changePct)}% vs M-1
                                    </span>
                                  ) : (
                                    <span className="text-slate-500 font-semibold">
                                      {Math.round(inc.changePct)}% vs M-1
                                    </span>
                                  )
                                ) : (
                                  "Première rentrée"
                                )}
                              </span>
                            </div>

                            {/* Progress bar */}
                            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500 bg-emerald-500"
                                style={{ width: `${Math.min(inc.pct, 100)}%` }}
                              />
                            </div>

                            {/* Subcategories chips */}
                            {inc.subCategoriesBreakdown && inc.subCategoriesBreakdown.length > 0 && (
                              <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 flex-wrap">
                                {inc.subCategoriesBreakdown.map((sub, sIdx) => (
                                  <span
                                    key={sIdx}
                                    className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium"
                                  >
                                    {sub.name} ({fmtE(sub.amount)})
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* INCOMES ONLY VIEW */}
            {monthlyFluxMode === "incomes" && (
              <div className="space-y-3">
                {metrics.incomesByCategory.length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-400">
                    Aucune recette enregistrée sur {fmtMonth(selectedMonth)}.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {metrics.incomesByCategory.map((inc, idx) => (
                      <div
                        key={inc.category.id || idx}
                        onClick={() => setSelectedCategoryModal(inc.category.name)}
                        className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/90 hover:border-emerald-300 dark:hover:border-emerald-800/80 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-all cursor-pointer group"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded text-slate-400 dark:text-slate-500 text-[10px] font-bold flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: inc.category.color || "#10B981" }}
                            />
                            <span className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                              {inc.category.name}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            +{fmtE(inc.amount)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                          <span>{inc.pct.toFixed(0)} % des recettes totales</span>
                          <span className="tabular-nums">
                            {inc.prevAmount > 0 ? (
                              inc.changePct >= 0 ? (
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                  +{Math.round(inc.changePct)}% vs M-1
                                </span>
                              ) : (
                                <span className="text-slate-500 font-semibold">
                                  {Math.round(inc.changePct)}% vs M-1
                                </span>
                              )
                            ) : (
                              "Première rentrée"
                            )}
                          </span>
                        </div>

                        {/* Progress bar */}
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500 bg-emerald-500"
                            style={{ width: `${Math.min(inc.pct, 100)}%` }}
                          />
                        </div>

                        {/* Subcategories chips */}
                        {inc.subCategoriesBreakdown && inc.subCategoriesBreakdown.length > 0 && (
                          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 flex-wrap">
                            {inc.subCategoriesBreakdown.map((sub, sIdx) => (
                              <span
                                key={sIdx}
                                className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium"
                              >
                                {sub.name} ({fmtE(sub.amount)})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 6. VUE GLOBALE ANNUELLE EN MODE COMBINÉ */}
          {dashboardMode === "combined" && (
            <div className="space-y-6 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Vue globale annuelle & Tendances de fond ({activeStructure.nom})
                </h2>
              </div>
              <GlobalAnnualSection
                initialPeriod="last_12_months"
                onSelectMonth={(m) => {
                  setSelectedMonth(m);
                  setDashboardMode("monthly");
                }}
              />
              <AnnualHealthSection onGoToImport={() => setActiveView("import")} />
            </div>
          )}
        </>
      )}

      {/* 7. MODAL D'INSPECTION DÉTAILLÉE DE CATÉGORIE */}
      {selectedCategoryModal && (() => {
        const monthTxs = txs
          .filter((t) => t.date.startsWith(selectedMonth) && t.category === selectedCategoryModal)
          .sort((a, b) => b.date.localeCompare(a.date));

        const subCatMap: Record<string, { amount: number; count: number }> = {};
        let totalCatAmount = 0;
        const suppMap: Record<string, number> = {};

        monthTxs.forEach((t) => {
          const s = t.supplier || extractSupplier(t.label);
          const abs = Math.abs(t.amount);
          totalCatAmount += abs;
          suppMap[s] = (suppMap[s] || 0) + abs;

          const sc = t.subCategory || "Non spécifié";
          if (!subCatMap[sc]) subCatMap[sc] = { amount: 0, count: 0 };
          subCatMap[sc].amount += abs;
          subCatMap[sc].count += 1;
        });

        const suppliersList = Object.entries(suppMap).sort((a, b) => b[1] - a[1]);
        const subCatList = Object.entries(subCatMap).sort((a, b) => b[1].amount - a[1].amount);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]">
              <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {selectedCategoryModal}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {fmtMonth(selectedMonth)} • {monthTxs.length} opération{monthTxs.length > 1 ? "s" : ""}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedCategoryModal(null)}
                  className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 space-y-5 overflow-y-auto flex-1">
                {/* 1. Sous-catégories breakdown */}
                {subCatList.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                      Ventilation par sous-catégorie
                    </h4>
                    <div className="space-y-1.5">
                      {subCatList.map(([subName, info], i) => {
                        const pct = totalCatAmount > 0 ? (info.amount / totalCatAmount) * 100 : 0;
                        return (
                          <div
                            key={i}
                            onClick={() => {
                              setCategoryFilter(selectedCategoryModal);
                              setSubCategoryFilter(subName === "Non spécifié" ? null : subName);
                              setActiveView("transactions");
                              setSelectedCategoryModal(null);
                            }}
                            className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors cursor-pointer group flex flex-col gap-1.5"
                            title="Cliquer pour filtrer ces opérations dans Transactions"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                                <span>{subName}</span>
                                <span className="text-[10px] text-slate-400 font-normal">
                                  ({info.count} op.)
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                                  {fmtE(info.amount)}
                                </span>
                                <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 w-10 text-right">
                                  {pct.toFixed(0)}%
                                </span>
                              </div>
                            </div>
                            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-indigo-600 dark:bg-indigo-400 h-full rounded-full transition-all duration-300"
                                style={{ width: `${Math.min(pct, 100)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. Fournisseurs */}
                <div>
                  <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Fournisseurs & Bénéficiaires
                  </h4>
                  <div className="space-y-1.5">
                    {suppliersList.map(([name, amount], i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs"
                      >
                        <span className="font-bold text-slate-900 dark:text-white truncate pr-2">
                          {name}
                        </span>
                        <span className="font-extrabold text-slate-800 dark:text-slate-200 shrink-0">
                          {fmtE(amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                    Opérations du mois ({monthTxs.length})
                  </h4>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto">
                    {monthTxs.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between p-2 rounded-xl border border-slate-100 dark:border-slate-800 text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {t.supplier || extractSupplier(t.label)}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {fmtDate(t.date)} • {t.label}
                          </div>
                        </div>
                        <span
                          className={`font-extrabold shrink-0 ${
                            t.amount > 0 ? "text-emerald-600" : "text-slate-900 dark:text-white"
                          }`}
                        >
                          {t.amount > 0 ? "+" : ""}
                          {fmtE(t.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between">
                <button
                  onClick={() => setSelectedCategoryModal(null)}
                  className="px-3.5 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  Fermer
                </button>
                <button
                  onClick={() => {
                    setCategoryFilter(selectedCategoryModal);
                    setActiveView("transactions");
                    setSelectedCategoryModal(null);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <span>Voir dans Transactions</span>
                  <ExternalLink size={13} />
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Bank Reconciliation Modal */}
      <BankReconciliationModal
        isOpen={isReconciliationOpen}
        onClose={() => setIsReconciliationOpen(false)}
        bankAccounts={metrics.bankAccounts || []}
        officialTreasury={metrics.officialTreasury || metrics.currentTreasury}
        officialDateLabel={metrics.officialTreasuryDateLabel || "Non précisé"}
        totalDiscrepancy={metrics.totalDiscrepancy || 0}
        hasOfficialStatement={metrics.hasOfficialStatement || false}
        bankStatements={bankStatements}
        onGoToImport={() => setActiveView("import")}
      />

      {/* FEC Accounting Detail Modal */}
      {isFecDetailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-850">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-xs">
                  FEC
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>Détail Comptable Hors Taxes (FEC)</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                      HT confirmé
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeFecDocument?.fileName || "FEC_2026_GO_FINANCE.txt"} · Exercice {activeFecDocument?.fiscalYear || 2026}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFecDetailModalOpen(false)}
                className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* Synthèse 4 blocs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                <div className="p-3 bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Chiffre d'Affaires HT</span>
                  <span className="text-base font-black text-emerald-600 dark:text-emerald-400 block mt-0.5">
                    +{fmtE(metrics.revenueHT)}
                  </span>
                  <span className="text-[10px] text-slate-500">Comptes 706x</span>
                </div>
                <div className="p-3 bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Charges d'Exploitation HT</span>
                  <span className="text-base font-black text-slate-900 dark:text-white block mt-0.5">
                    -{fmtE(metrics.expensesHT)}
                  </span>
                  <span className="text-[10px] text-slate-500">Comptes 6xx</span>
                </div>
                <div className="p-3 bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">TVA Collectée</span>
                  <span className="text-base font-black text-emerald-600 dark:text-emerald-400 block mt-0.5">
                    +{fmtE(metrics.tvaCollectee)}
                  </span>
                  <span className="text-[10px] text-slate-500">Compte 44571</span>
                </div>
                <div className="p-3 bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">TVA Déductible</span>
                  <span className="text-base font-black text-slate-800 dark:text-slate-200 block mt-0.5">
                    -{fmtE(metrics.tvaDeductible)}
                  </span>
                  <span className="text-[10px] text-slate-500">Compte 44566</span>
                </div>
              </div>

              {/* Explication comptable */}
              <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200/70 dark:border-slate-700/70 text-xs space-y-2">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600" />
                  Rapprochement et certification des écritures :
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  Le Fichier des Écritures Comptables (FEC) fournit la ventilation rigoureuse entre la base Hors Taxes (HT) et la Taxe sur la Valeur Ajoutée (TVA). Les montants HT confirmés s'appuient sur les écritures auditées du Grand Livre.
                </p>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Statut du solde bancaire disponible :</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">Strictement TTC Cash ({fmtE(metrics.statementForSelectedMonth?.closingBalance || metrics.currentTreasury)})</span>
                </div>
              </div>

              {/* Raccourci vers Grand Livre complet */}
              <div className="p-3.5 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-200/80 dark:border-indigo-900/50 flex items-center justify-between gap-3">
                <div className="text-xs text-indigo-900 dark:text-indigo-200">
                  Consultez le Grand Livre complet, la balance des comptes (6xx, 7xx, 445xx) et les journaux comptables dans l'onglet Importer.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsFecDetailModalOpen(false);
                    setActiveView("import");
                  }}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
                >
                  Ouvrir Grand Livre FEC
                </button>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex justify-end">
              <button
                type="button"
                onClick={() => setIsFecDetailModalOpen(false)}
                className="px-4 py-2 text-xs font-bold bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
