import React, { useState, useMemo } from "react";
import { useAppContext } from "../context/AppContext";
import { fmtE, fmtMonth, uid } from "../utils";
import {
  TrendingUp,
  TrendingDown,
  Target,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Plus,
  Trash2,
  Zap,
  HelpCircle,
  Sparkles,
  Check,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { ForecastItem } from "../types";
import AnnualHealthSection from "./AnnualHealthSection";

export default function ForecastView() {
  const {
    profile,
    metrics,
    forecast,
    updateForecast,
    toast,
    setActiveView,
  } = useAppContext();

  // Local state for interactive forecast inputs
  const [expectedIncome, setExpectedIncome] = useState<number>(forecast.expectedMonthlyIncome || 8500);
  const [fixedExpenses, setFixedExpenses] = useState<number>(forecast.fixedExpenses || 5200);
  const [variableExpenses, setVariableExpenses] = useState<number>(forecast.variableExpenses || 2100);
  const [exceptions, setExceptions] = useState<ForecastItem[]>(forecast.exceptions || []);

  // New exceptional item form state
  const [newLabel, setNewLabel] = useState("");
  const [newAmount, setNewAmount] = useState<number>(1000);
  const [newType, setNewType] = useState<"income" | "expense">("income");
  const [newMonth, setNewMonth] = useState<string>(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  // Calculate totals
  const totalPlannedExpenses = fixedExpenses + variableExpenses;
  const netMonthlyPlanned = expectedIncome - totalPlannedExpenses;

  // Seuil de rentabilité / Point mort mensuel
  const pointMort = totalPlannedExpenses;

  // Project 6 months ahead
  const projectionData = useMemo(() => {
    const now = new Date();
    let currentBalance = metrics.currentTreasury;
    const monthsData: {
      monthStr: string;
      label: string;
      balance: number;
      income: number;
      expenses: number;
      net: number;
      isNegative: boolean;
    }[] = [];

    let riskMonth: string | null = null;

    for (let i = 0; i <= 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const mLabel = fmtMonth(mStr);

      if (i === 0) {
        monthsData.push({
          monthStr: mStr,
          label: "Aujourd'hui",
          balance: Math.round(currentBalance),
          income: expectedIncome,
          expenses: totalPlannedExpenses,
          net: netMonthlyPlanned,
          isNegative: currentBalance < 0,
        });
      } else {
        // Find exceptional items for this month
        let exIncome = 0;
        let exExpense = 0;
        exceptions.forEach((ex) => {
          if (ex.date === mStr) {
            if (ex.type === "income") exIncome += ex.amount;
            else exExpense += ex.amount;
          }
        });

        const mIncome = expectedIncome + exIncome;
        const mExpenses = totalPlannedExpenses + exExpense;
        const mNet = mIncome - mExpenses;
        currentBalance += mNet;

        if (currentBalance < 0 && !riskMonth) {
          riskMonth = mLabel;
        }

        monthsData.push({
          monthStr: mStr,
          label: mLabel,
          balance: Math.round(currentBalance),
          income: Math.round(mIncome),
          expenses: Math.round(mExpenses),
          net: Math.round(mNet),
          isNegative: currentBalance < 0,
        });
      }
    }

    return { monthsData, riskMonth, finalBalance: currentBalance };
  }, [metrics.currentTreasury, expectedIncome, totalPlannedExpenses, netMonthlyPlanned, exceptions]);

  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // Sync inputs whenever forecast is loaded/updated in context
  React.useEffect(() => {
    if (forecast) {
      if (forecast.expectedMonthlyIncome !== undefined) setExpectedIncome(forecast.expectedMonthlyIncome);
      if (forecast.fixedExpenses !== undefined) setFixedExpenses(forecast.fixedExpenses);
      if (forecast.variableExpenses !== undefined) setVariableExpenses(forecast.variableExpenses);
      if (forecast.exceptions) setExceptions(forecast.exceptions);
    }
  }, [forecast]);

  // Save changes to context and persistent storage
  async function saveForecast() {
    setIsSaving(true);
    try {
      await updateForecast({
        expectedMonthlyIncome: expectedIncome,
        fixedExpenses,
        variableExpenses,
        exceptions,
      });
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 3000);
    } finally {
      setIsSaving(false);
    }
  }

  // Add exceptional item
  function addException(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim() || newAmount <= 0) return;
    const item: ForecastItem = {
      id: uid(),
      label: newLabel.trim(),
      amount: newAmount,
      date: newMonth,
      type: newType,
      nature: "exceptionnelle",
    };
    const updated = [...exceptions, item];
    setExceptions(updated);
    updateForecast({ exceptions: updated });
    setNewLabel("");
    toast("Événement exceptionnel planifié !");
  }

  function removeException(id: string) {
    const updated = exceptions.filter((x) => x.id !== id);
    setExceptions(updated);
    updateForecast({ exceptions: updated });
    toast("Événement retiré");
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <h1 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
          Prévisionnel & Point mort
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Projection de votre trésorerie sur les 6 prochains mois et calcul du seuil d'équilibre.
        </p>
      </div>

      {/* VUE ANNUELLE / SANTÉ FINANCIÈRE */}
      <AnnualHealthSection onGoToImport={() => setActiveView("import")} />

      {/* 1. SYNTHÈSE DIRECTE */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Point Mort / Seuil de rentabilité */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-start gap-4 transition-colors">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Target size={20} />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Point mort mensuel
            </span>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">
              {fmtE(pointMort)} / mois
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Pour couvrir l'ensemble des dépenses régulières ({fmtE(fixedExpenses)} fixes + {fmtE(variableExpenses)} variables), la structure doit générer au moins <strong className="text-slate-900 dark:text-white font-bold">{fmtE(pointMort)}</strong> par mois.
            </p>
          </div>
        </div>

        {/* Rythme & Risque de trésorerie */}
        <div
          className={`rounded-2xl p-5 border shadow-xs flex items-start gap-4 transition-colors ${
            projectionData.riskMonth
              ? "bg-rose-500/5 border-rose-200/90 dark:border-rose-900/50"
              : netMonthlyPlanned >= 0
              ? "bg-emerald-500/5 border-emerald-200/90 dark:border-emerald-900/50"
              : "bg-amber-500/5 border-amber-200/90 dark:border-amber-900/50"
          }`}
        >
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              projectionData.riskMonth
                ? "bg-rose-600 text-white"
                : netMonthlyPlanned >= 0
                ? "bg-emerald-600 text-white"
                : "bg-amber-500 text-white"
            }`}
          >
            {projectionData.riskMonth ? (
              <AlertTriangle size={20} />
            ) : netMonthlyPlanned >= 0 ? (
              <CheckCircle2 size={20} />
            ) : (
              <Zap size={20} />
            )}
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Diagnostic trésorerie à 6 mois
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {projectionData.riskMonth ? (
                <span className="text-rose-600 dark:text-rose-400">Risque détecté en {projectionData.riskMonth}</span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400">Trésorerie saine (+{fmtE(projectionData.finalBalance)})</span>
              )}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {netMonthlyPlanned >= 0 ? (
                <>
                  Au rythme actuel, votre trésorerie augmente d'environ{" "}
                  <strong className="text-emerald-600 dark:text-emerald-400">+{fmtE(netMonthlyPlanned)}</strong> par mois.
                </>
              ) : (
                <>
                  Au rythme actuel, votre trésorerie baisse d'environ{" "}
                  <strong className="text-rose-600 dark:text-rose-400">-{fmtE(Math.abs(netMonthlyPlanned))}</strong> par mois.
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* 2. GRAPHIQUE DE PROJECTION DE TRÉSORERIE */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              Projection de la trésorerie sur les 6 prochains mois
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Évolution du solde bancaire en tenant compte du rythme mensuel et des événements
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600 inline-block" /> Solde bancaire
            </span>
            <span className="flex items-center gap-1.5 text-rose-500">
              <span className="w-2.5 h-0.5 bg-rose-500 border-b border-dashed inline-block" /> Seuil de réserve ({fmtE(profile.seuilCritique || 5000)})
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={projectionData.monthsData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <defs>
                <linearGradient id="treasuryGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `${v / 1000}k€`} tickLine={false} />
              <Tooltip
                formatter={(val: any) => [fmtE(Number(val)), "Trésorerie"]}
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderColor: "#e2e8f0",
                  borderRadius: 12,
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                }}
              />
              <ReferenceLine
                y={profile.seuilCritique || 5000}
                stroke="#F43F5E"
                strokeDasharray="4 4"
                label={{ value: "Seuil critique", fill: "#F43F5E", fontSize: 10, position: "insideTopLeft" }}
              />
              <Area
                type="monotone"
                dataKey="balance"
                stroke="#2563EB"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#treasuryGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. SIMULATEUR INTERACTIF */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recettes mensuelles */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Recettes régulières
            </h4>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {fmtE(expectedIncome)}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Abonnements, ventes et cotisations régulières attendues :
          </p>
          <input
            type="number"
            value={expectedIncome}
            onChange={(e) => setExpectedIncome(Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-indigo-500"
          />
          <input
            type="range"
            min="1000"
            max="30000"
            step="500"
            value={expectedIncome}
            onChange={(e) => setExpectedIncome(parseInt(e.target.value, 10))}
            className="w-full accent-indigo-600"
          />
        </div>

        {/* Dépenses fixes */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              Charges fixes
            </h4>
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
              {fmtE(fixedExpenses)}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Loyer, charges, assurances, abonnements récurrents :
          </p>
          <input
            type="number"
            value={fixedExpenses}
            onChange={(e) => setFixedExpenses(Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-indigo-500"
          />
          <input
            type="range"
            min="500"
            max="20000"
            step="200"
            value={fixedExpenses}
            onChange={(e) => setFixedExpenses(parseInt(e.target.value, 10))}
            className="w-full accent-indigo-600"
          />
        </div>

        {/* Dépenses variables */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Charges variables
            </h4>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {fmtE(variableExpenses)}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Prestataires ponctuels, achats courants, consommables :
          </p>
          <input
            type="number"
            value={variableExpenses}
            onChange={(e) => setVariableExpenses(Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-indigo-500"
          />
          <input
            type="range"
            min="0"
            max="15000"
            step="200"
            value={variableExpenses}
            onChange={(e) => setVariableExpenses(parseInt(e.target.value, 10))}
            className="w-full accent-indigo-600"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        {justSaved && (
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 animate-in fade-in duration-150">
            <Check size={14} />
            <span>Prévisionnel enregistré avec succès !</span>
          </span>
        )}
        <button
          onClick={saveForecast}
          disabled={isSaving}
          className={`px-4 py-2 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 ${
            justSaved ? "bg-emerald-600" : "bg-indigo-600 hover:bg-indigo-700"
          } disabled:opacity-50`}
        >
          {justSaved ? <Check size={14} /> : null}
          <span>{isSaving ? "Enregistrement..." : justSaved ? "Enregistré !" : "Enregistrer les paramètres du prévisionnel"}</span>
        </button>
      </div>

      {/* 4. ÉVÉNEMENTS EXCEPTIONNELS */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
              Événements ponctuels planifiés
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Rentrées ou sorties exceptionnelles à venir (subvention, stage, investissement)
            </p>
          </div>
        </div>

        {/* Add event form */}
        <form onSubmit={addException} className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-5 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
          <input
            type="text"
            required
            placeholder="Intitulé de l'événement"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
          />

          <input
            type="number"
            required
            min="1"
            placeholder="Montant en €"
            value={newAmount}
            onChange={(e) => setNewAmount(parseInt(e.target.value, 10) || 0)}
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 tabular-nums"
          />

          <div className="flex items-center gap-1">
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as any)}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-900 dark:text-white focus:outline-none flex-1 cursor-pointer"
            >
              <option value="income" className="dark:bg-slate-900">+ Recette</option>
              <option value="expense" className="dark:bg-slate-900">- Dépense</option>
            </select>

            <input
              type="month"
              value={newMonth}
              onChange={(e) => setNewMonth(e.target.value)}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-2 text-xs text-slate-900 dark:text-white focus:outline-none cursor-pointer"
            />
          </div>

          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 px-3 rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <Plus size={13} />
            <span>Ajouter</span>
          </button>
        </form>

        {/* Events list */}
        <div className="space-y-2">
          {exceptions.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500 py-3 text-center">Aucun événement ponctuel planifié.</p>
          ) : (
            exceptions.map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      ex.type === "income" ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{ex.label}</span>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 ml-2">Prévu en {fmtMonth(ex.date)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 tabular-nums">
                  <span
                    className={`text-xs font-bold ${
                      ex.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-slate-900 dark:text-white"
                    }`}
                  >
                    {ex.type === "income" ? "+" : "-"}
                    {fmtE(ex.amount)}
                  </span>
                  <button
                    onClick={() => removeException(ex.id)}
                    className="text-slate-300 dark:text-slate-600 hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer"
                    title="Supprimer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
