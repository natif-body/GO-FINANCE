import React, { useState, useMemo } from "react";
import { useAppContext } from "../context/AppContext";
import { fmtE, fmtMonth, fmtDate, extractSupplier } from "../utils";
import { normalizeCategory, MASTER_CATEGORIES } from "../data";
import { Transaction, Category } from "../types";
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ChevronRight,
  BarChart3,
  PieChart,
  ShieldAlert,
  ShieldCheck,
  Zap,
  Info,
  X,
  Target,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  Cell,
  ComposedChart,
  ReferenceLine,
} from "recharts";

export type PeriodType =
  | "current_month"
  | "last_3_months"
  | "last_12_months"
  | "this_year"
  | "prev_year"
  | "all";

interface GlobalAnnualSectionProps {
  initialPeriod?: PeriodType;
  onSelectMonth?: (m: string) => void;
}

export default function GlobalAnnualSection({
  initialPeriod = "last_12_months",
  onSelectMonth,
}: GlobalAnnualSectionProps) {
  const {
    txs,
    selectedMonth,
    availableMonths,
    profile,
    categories,
    setActiveView,
    metrics,
    taxViewMode,
    setTaxViewMode,
  } = useAppContext();

  const [period, setPeriod] = useState<PeriodType>(initialPeriod);
  const [selectedCatDetail, setSelectedCatDetail] = useState<string | null>(null);
  const [classificationMode, setClassificationMode] = useState<"expense" | "income">("expense");

  // Determine chronological list of months sorted ascending (e.g. 2023-11 -> 2024-10)
  const allSortedMonths = useMemo(() => {
    const set = new Set<string>();
    txs.forEach((t) => {
      if (t.date && t.date.length >= 7) {
        set.add(t.date.substring(0, 7));
      }
    });
    if (selectedMonth) set.add(selectedMonth);
    return Array.from(set).sort();
  }, [txs, selectedMonth]);

  // Compute selected month window and previous comparison window
  const { currentMonths, previousMonths, periodLabel, prevPeriodLabel } = useMemo(() => {
    const totalCount = allSortedMonths.length;
    const latestMonth = allSortedMonths[totalCount - 1] || selectedMonth || "2024-10";
    const [latestY, latestM] = latestMonth.split("-").map((v) => parseInt(v, 10));

    let cur: string[] = [];
    let prev: string[] = [];
    let pLabel = "";
    let prevLabel = "";

    if (period === "current_month") {
      const targetM = selectedMonth || latestMonth;
      cur = [targetM];
      pLabel = `Ce mois (${fmtMonth(targetM)})`;

      const [y, m] = targetM.split("-").map(Number);
      const prevD = new Date(y, m - 2, 1);
      const pM = `${prevD.getFullYear()}-${String(prevD.getMonth() + 1).padStart(2, "0")}`;
      prev = [pM];
      prevLabel = `Mois précédent (${fmtMonth(pM)})`;
    } else if (period === "last_3_months") {
      cur = allSortedMonths.slice(-3);
      if (cur.length === 0) cur = [latestMonth];
      pLabel = "3 derniers mois";

      const idx = allSortedMonths.indexOf(cur[0]);
      if (idx >= 3) {
        prev = allSortedMonths.slice(idx - 3, idx);
      } else {
        // Fallback offset
        prev = [];
      }
      prevLabel = "3 mois précédents";
    } else if (period === "last_12_months") {
      cur = allSortedMonths.slice(-12);
      if (cur.length === 0) cur = [latestMonth];
      pLabel = "12 derniers mois";

      const idx = allSortedMonths.indexOf(cur[0]);
      if (idx >= 12) {
        prev = allSortedMonths.slice(idx - 12, idx);
      } else {
        prev = allSortedMonths.slice(0, Math.max(0, idx));
      }
      prevLabel = "12 mois précédents";
    } else if (period === "this_year") {
      const yearStr = `${latestY}`;
      cur = allSortedMonths.filter((m) => m.startsWith(yearStr));
      pLabel = `Année en cours (${yearStr})`;

      const prevYearStr = `${latestY - 1}`;
      prev = allSortedMonths.filter((m) => m.startsWith(prevYearStr));
      prevLabel = `Année ${prevYearStr}`;
    } else if (period === "prev_year") {
      const prevYearStr = `${latestY - 1}`;
      cur = allSortedMonths.filter((m) => m.startsWith(prevYearStr));
      if (cur.length === 0) cur = allSortedMonths.slice(0, Math.max(1, Math.floor(totalCount / 2)));
      pLabel = `Année précédente (${prevYearStr})`;

      const beforeYearStr = `${latestY - 2}`;
      prev = allSortedMonths.filter((m) => m.startsWith(beforeYearStr));
      prevLabel = `Année ${beforeYearStr}`;
    } else {
      // "all"
      cur = [...allSortedMonths];
      pLabel = "Toutes les données disponibles";
      const mid = Math.floor(allSortedMonths.length / 2);
      prev = allSortedMonths.slice(0, mid);
      prevLabel = "Première moitié de l'historique";
    }

    return {
      currentMonths: cur,
      previousMonths: prev,
      periodLabel: pLabel,
      prevPeriodLabel: prevLabel,
    };
  }, [allSortedMonths, selectedMonth, period]);

  // Aggregate financial metrics for current window vs previous window
  const stats = useMemo(() => {
    const curMonthsSet = new Set(currentMonths);
    const prevMonthsSet = new Set(previousMonths);

    let curIncome = 0;
    let curExpenses = 0;
    let prevIncome = 0;
    let prevExpenses = 0;

    // Monthly breakdown map: month -> { inc, exp, net, fixedExp, varExp }
    const monthlyMap: Record<
      string,
      {
        month: string;
        income: number;
        expenses: number;
        net: number;
        fixedExpenses: number;
        variableExpenses: number;
      }
    > = {};

    currentMonths.forEach((m) => {
      monthlyMap[m] = {
        month: m,
        income: 0,
        expenses: 0,
        net: 0,
        fixedExpenses: 0,
        variableExpenses: 0,
      };
    });

    // Per-category spending and income on period: catName -> total
    const curCatSpend: Record<string, number> = {};
    const prevCatSpend: Record<string, number> = {};
    const curCatIncome: Record<string, number> = {};
    const prevCatIncome: Record<string, number> = {};

    // Suppliers and payers map on period: catName -> entityName -> total
    const curSuppliersByCat: Record<string, Record<string, number>> = {};
    const curPayersByCat: Record<string, Record<string, number>> = {};

    // Cumulative treasury reconstruction
    let rollingTreasury = profile.soldeInitial || 0;
    const treasuryAtMonthEnd: Record<string, number> = {};

    // Process all transactions chronologically
    const sortedTxs = [...txs].sort((a, b) => a.date.localeCompare(b.date));

    sortedTxs.forEach((t) => {
      rollingTreasury += t.amount;
      const m = t.date.substring(0, 7);
      treasuryAtMonthEnd[m] = rollingTreasury;

      const cat = normalizeCategory(t.category) || (t.amount < 0 ? "Fonctionnement et achats" : "Autres recettes");
      const isFinancing = cat === "Mouvements financiers" || cat === "Financement et mouvements internes";
      if (isFinancing) return;

      const absAmt = Math.abs(t.amount);
      const isExp = t.amount < 0;
      const supp = t.supplier || extractSupplier(t.label);

      const isFixed =
        cat === "Locaux et frais fixes" ||
        cat === "Rémunérations et charges sociales" ||
        cat === "Salaires et charges sociales";

      // If in current period
      if (curMonthsSet.has(m)) {
        if (isExp) {
          curExpenses += absAmt;
          curCatSpend[cat] = (curCatSpend[cat] || 0) + absAmt;
          if (monthlyMap[m]) {
            monthlyMap[m].expenses += absAmt;
            if (isFixed) monthlyMap[m].fixedExpenses += absAmt;
            else monthlyMap[m].variableExpenses += absAmt;
          }
          if (!curSuppliersByCat[cat]) curSuppliersByCat[cat] = {};
          curSuppliersByCat[cat][supp] = (curSuppliersByCat[cat][supp] || 0) + absAmt;
        } else {
          curIncome += absAmt;
          curCatIncome[cat] = (curCatIncome[cat] || 0) + absAmt;
          if (monthlyMap[m]) {
            monthlyMap[m].income += absAmt;
          }
          if (!curPayersByCat[cat]) curPayersByCat[cat] = {};
          curPayersByCat[cat][supp] = (curPayersByCat[cat][supp] || 0) + absAmt;
        }
      }

      // If in previous period
      if (prevMonthsSet.has(m)) {
        if (isExp) {
          prevExpenses += absAmt;
          prevCatSpend[cat] = (prevCatSpend[cat] || 0) + absAmt;
        } else {
          prevIncome += absAmt;
          prevCatIncome[cat] = (prevCatIncome[cat] || 0) + absAmt;
        }
      }
    });

    const nbMonths = Math.max(currentMonths.length, 1);
    const avgMonthlyIncome = curIncome / nbMonths;
    const avgMonthlyExpenses = curExpenses / nbMonths;
    const avgMonthlyNet = avgMonthlyIncome - avgMonthlyExpenses;
    const totalNet = curIncome - curExpenses;

    // Point mort annuel : calculé en moyenne sur l'année (ou période annuelle couverte)
    const annualAvgBreakEven = Math.round(avgMonthlyExpenses);
    const totalAnnualBreakEven = Math.round(curExpenses);

    // Compute net for each month and compare against annual average break-even
    let profitableMonthsCount = 0;
    let deficitMonthsCount = 0;
    let monthsAboveBreakEvenCount = 0;
    let monthsBelowBreakEvenCount = 0;

    const monthlyList = currentMonths.map((m) => {
      const entry = monthlyMap[m] || {
        month: m,
        income: 0,
        expenses: 0,
        net: 0,
        fixedExpenses: 0,
        variableExpenses: 0,
      };
      const net = entry.income - entry.expenses;
      entry.net = net;
      if (net >= 0) profitableMonthsCount++;
      else deficitMonthsCount++;

      const isAboveBreakEven = entry.income >= annualAvgBreakEven;
      if (isAboveBreakEven) monthsAboveBreakEvenCount++;
      else monthsBelowBreakEvenCount++;
      const breakEvenDiff = entry.income - annualAvgBreakEven;

      return {
        month: fmtMonth(m),
        rawMonth: m,
        Recettes: Math.round(entry.income),
        Dépenses: Math.round(entry.expenses),
        Résultat: Math.round(net),
        PointMort: annualAvgBreakEven, // Point mort annuel moyen de l'année
        isAboveBreakEven,
        breakEvenDiff,
        isDeficit: net < 0,
      };
    });

    // Average bank treasury during current window
    const treasuryValues = currentMonths.map((m) => treasuryAtMonthEnd[m] || rollingTreasury);
    const avgTreasury =
      treasuryValues.length > 0
        ? treasuryValues.reduce((a, b) => a + b, 0) / treasuryValues.length
        : rollingTreasury;

    // Average monthly break-even (Point mort annuel moyen)
    const avgMonthlyBreakEven = annualAvgBreakEven;

    // Evolution vs previous period
    const incomeGrowthPct =
      prevIncome > 0 ? ((curIncome - prevIncome) / prevIncome) * 100 : 0;
    const expensesGrowthPct =
      prevExpenses > 0 ? ((curExpenses - prevExpenses) / prevExpenses) * 100 : 0;
    const prevNet = prevIncome - prevExpenses;
    const netGrowthDiff = totalNet - prevNet;

    // Category breakdown ranking (highest to lowest)
    const catMap = new Map<string, Category>(categories.map((c) => [c.name, c]));
    const categoriesRanking = Object.entries(curCatSpend)
      .map(([name, totalAmount]) => {
        const cat = catMap.get(name) || {
          id: name,
          name,
          type: "expense" as const,
          nature:
            name === "Locaux et frais fixes" ||
            name === "Rémunérations et charges sociales" ||
            name === "Salaires et charges sociales"
              ? "fixe"
              : "variable",
          color: "#94A3B8",
        };
        const avgMonthly = totalAmount / nbMonths;
        const pct = curExpenses > 0 ? (totalAmount / curExpenses) * 100 : 0;
        const prevTotal = prevCatSpend[name] || 0;
        const changePct = prevTotal > 0 ? ((totalAmount - prevTotal) / prevTotal) * 100 : 0;

        // Top suppliers list for this category
        const suppEntries = curSuppliersByCat[name]
          ? Object.entries(curSuppliersByCat[name]).sort((a, b) => b[1] - a[1])
          : [];
        const topSuppliersList = suppEntries.slice(0, 3).map(([sName, sAmt]) => ({
          name: sName,
          amount: sAmt,
          pctOfCategory: totalAmount > 0 ? (sAmt / totalAmount) * 100 : 0,
        }));
        const topSupplier = suppEntries[0] ? { name: suppEntries[0][0], amount: suppEntries[0][1] } : undefined;

        // Formatted sentence
        let executivePhrase = `${name} : ${fmtE(totalAmount)} sur ${nbMonths} mois, soit ${pct.toFixed(0)} % des dépenses totales. Moyenne : ${fmtE(avgMonthly)} par mois.`;
        if (topSupplier && topSupplier.name !== "Opération" && topSupplier.amount >= 500) {
          executivePhrase = `${name} : ${fmtE(totalAmount)} sur ${nbMonths} mois, soit ${pct.toFixed(0)} % des dépenses totales (dont ${fmtE(topSupplier.amount)} chez ${topSupplier.name}). Moyenne : ${fmtE(avgMonthly)}/mois.`;
        }

        return {
          category: cat,
          totalAmount,
          avgMonthly,
          pct,
          prevTotal,
          changePct,
          topSupplier,
          topSuppliersList,
          executivePhrase,
        };
      })
      .sort((a, b) => b.totalAmount - a.totalAmount);

    // Category breakdown ranking for revenues (highest to lowest)
    const incomeCategoriesRanking = Object.entries(curCatIncome)
      .map(([name, totalAmount]) => {
        const cat = catMap.get(name) || {
          id: name,
          name,
          type: "income" as const,
          nature: "variable" as const,
          color: "#10B981",
        };
        const avgMonthly = totalAmount / nbMonths;
        const pct = curIncome > 0 ? (totalAmount / curIncome) * 100 : 0;
        const prevTotal = prevCatIncome[name] || 0;
        const changePct = prevTotal > 0 ? ((totalAmount - prevTotal) / prevTotal) * 100 : 0;

        // Top payers / clients list for this category
        const payerEntries = curPayersByCat[name]
          ? Object.entries(curPayersByCat[name]).sort((a, b) => b[1] - a[1])
          : [];
        const topSuppliersList = payerEntries.slice(0, 3).map(([pName, pAmt]) => ({
          name: pName,
          amount: pAmt,
          pctOfCategory: totalAmount > 0 ? (pAmt / totalAmount) * 100 : 0,
        }));
        const topSupplier = payerEntries[0] ? { name: payerEntries[0][0], amount: payerEntries[0][1] } : undefined;

        let executivePhrase = `${name} : ${fmtE(totalAmount)} sur ${nbMonths} mois, soit ${pct.toFixed(0)} % des recettes totales. Moyenne : ${fmtE(avgMonthly)} par mois.`;
        if (topSupplier && topSupplier.name !== "Opération" && topSupplier.amount >= 500) {
          executivePhrase = `${name} : ${fmtE(totalAmount)} sur ${nbMonths} mois, soit ${pct.toFixed(0)} % des recettes totales (dont ${fmtE(topSupplier.amount)} via ${topSupplier.name}). Moyenne : ${fmtE(avgMonthly)}/mois.`;
        }

        return {
          category: cat,
          totalAmount,
          avgMonthly,
          pct,
          prevTotal,
          changePct,
          topSupplier,
          topSuppliersList,
          executivePhrase,
        };
      })
      .sort((a, b) => b.totalAmount - a.totalAmount);

    // Top 3 cost categories
    const top3Categories = categoriesRanking.slice(0, 3);
    const top3Names = top3Categories.map((c) => c.category.name).join(", ");

    // Dynamic simple and direct conclusion (as requested by user)
    let conclusionText = "";
    if (avgMonthlyNet >= 0) {
      conclusionText = `Sur la période (${periodLabel}), l'activité a été rentable ${profitableMonthsCount} mois sur ${nbMonths}. Les recettes moyennes s'élèvent à ${fmtE(avgMonthlyIncome)} par mois contre ${fmtE(avgMonthlyExpenses)} de dépenses moyennes (bénéfice net moyen de +${fmtE(avgMonthlyNet)} par mois). Les 3 postes qui pèsent le plus sont : ${top3Names || "Prestataires, rémunérations et locaux"}.`;
    } else {
      conclusionText = `Sur la période (${periodLabel}), l'activité a généré en moyenne ${fmtE(avgMonthlyIncome)} de recettes par mois et ${fmtE(avgMonthlyExpenses)} de dépenses par mois. Le déficit moyen est de ${fmtE(Math.abs(avgMonthlyNet))} par mois (${deficitMonthsCount} mois déficitaires sur ${nbMonths}). Pour atteindre l'équilibre, le minimum de recettes mensuelles à maintenir est de ${fmtE(avgMonthlyBreakEven)}.`;
    }

    // Projections à 3, 6 et 12 mois
    const currentBankBalance = rollingTreasury;
    const projected3m = currentBankBalance + avgMonthlyNet * 3;
    const projected6m = currentBankBalance + avgMonthlyNet * 6;
    const projected12m = currentBankBalance + avgMonthlyNet * 12;
    const delta12m = projected12m - currentBankBalance;

    const hasRisk = projected3m < (profile.seuilCritique || 5000) || projected6m < 0 || projected12m < 0;
    let riskMessage = "Trésorerie robuste sur les 12 prochains mois.";
    if (projected3m < 0) {
      riskMessage = "Alerte rouge : risque de trésorerie négative dès les 3 prochains mois.";
    } else if (projected6m < 0) {
      riskMessage = "Alerte : risque de découvert d'ici 6 mois si la perte mensuelle se poursuit.";
    } else if (projected12m < (profile.seuilCritique || 5000)) {
      riskMessage = `Attention : la trésorerie projetée à 12 mois (${fmtE(projected12m)}) passera sous votre seuil de sécurité (${fmtE(profile.seuilCritique || 5000)}).`;
    }

    const forecastSentence =
      delta12m >= 0
        ? `Si la tendance observée se poursuit, la trésorerie augmentera d’environ ${fmtE(delta12m)} sur les 12 prochains mois pour atteindre ${fmtE(projected12m)}.`
        : `Si la tendance observée se poursuit, la trésorerie diminuera d’environ ${fmtE(Math.abs(delta12m))} sur les 12 prochains mois pour s'établir à ${fmtE(projected12m)}.`;

    return {
      nbMonths,
      curIncome,
      curExpenses,
      totalNet,
      avgMonthlyIncome,
      avgMonthlyExpenses,
      avgMonthlyNet,
      avgTreasury,
      avgMonthlyBreakEven,
      annualAvgBreakEven,
      totalAnnualBreakEven,
      profitableMonthsCount,
      deficitMonthsCount,
      monthsAboveBreakEvenCount,
      monthsBelowBreakEvenCount,
      incomeGrowthPct,
      expensesGrowthPct,
      netGrowthDiff,
      monthlyList,
      categoriesRanking,
      incomeCategoriesRanking,
      top3Categories,
      conclusionText,
      currentBankBalance,
      projected3m,
      projected6m,
      projected12m,
      delta12m,
      hasRisk,
      riskMessage,
      forecastSentence,
      curSuppliersByCat,
      curPayersByCat,
    };
  }, [currentMonths, previousMonths, txs, categories, profile, periodLabel]);

  // Modal data for category drilldown
  const activeDetailData = useMemo(() => {
    if (!selectedCatDetail) return null;
    const catItem =
      stats.categoriesRanking.find((c) => c.category.name === selectedCatDetail) ||
      stats.incomeCategoriesRanking.find((c) => c.category.name === selectedCatDetail);
    if (!catItem) return null;

    const isIncome = catItem.category.type === "income";

    // Monthly breakdown for this specific category
    const monthsBreakdown = currentMonths.map((m) => {
      let sum = 0;
      txs.forEach((t) => {
        if (t.date.startsWith(m) && normalizeCategory(t.category) === selectedCatDetail) {
          if (isIncome ? t.amount > 0 : t.amount < 0) {
            sum += Math.abs(t.amount);
          }
        }
      });
      return {
        month: fmtMonth(m),
        rawMonth: m,
        Montant: Math.round(sum),
      };
    });

    // Suppliers / Payers list
    const suppRecord: Record<string, number> = isIncome
      ? stats.curPayersByCat[selectedCatDetail] || {}
      : stats.curSuppliersByCat[selectedCatDetail] || {};
    const suppliers = Object.entries(suppRecord)
      .map(([name, amountVal]) => {
        const amt = Number(amountVal) || 0;
        return {
          name,
          amount: amt,
          pct: catItem.totalAmount > 0 ? (amt / catItem.totalAmount) * 100 : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    // Subcategories breakdown
    const subCatMap: Record<string, { amount: number; count: number }> = {};
    txs.forEach((t) => {
      if (
        currentMonths.some((m) => t.date.startsWith(m)) &&
        normalizeCategory(t.category) === selectedCatDetail &&
        (isIncome ? t.amount > 0 : t.amount < 0)
      ) {
        const sc = t.subCategory || "Non spécifié";
        const abs = Math.abs(t.amount);
        if (!subCatMap[sc]) subCatMap[sc] = { amount: 0, count: 0 };
        subCatMap[sc].amount += abs;
        subCatMap[sc].count += 1;
      }
    });

    const subCategories = Object.entries(subCatMap)
      .map(([name, info]) => ({
        name,
        amount: info.amount,
        count: info.count,
        pct: catItem.totalAmount > 0 ? (info.amount / catItem.totalAmount) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      catItem,
      monthsBreakdown,
      suppliers,
      subCategories,
      isIncome,
    };
  }, [selectedCatDetail, stats, currentMonths, txs]);

  return (
    <div className="space-y-6">
      {/* BANDEAU OFFICIEL DES RELEVÉS BANCAIRES DE L'ANNÉE 2026 */}
      <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-7 shadow-lg border border-indigo-500/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-indigo-800/60">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold uppercase tracking-wider">
              <ShieldCheck size={14} />
              <span>Données bancaires disponibles : {metrics.annual2026Summary.coveredMonthsLabel}</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white mt-1">
              Vision annuelle certifiée · Année 2026
            </h3>
            <p className="text-xs sm:text-sm text-slate-300">
              Synthèse basée exclusivement sur les {metrics.annual2026Summary.coveredCount} relevés bancaires importés (aucune extrapolation théorique).
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-xs px-4 py-3 rounded-2xl border border-white/10 self-start md:self-auto text-left md:text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 block">Dernier solde certifié</span>
            <span className="text-2xl font-extrabold text-white tabular-nums block">
              {fmtE(metrics.annual2026Summary.lastClosingBalance)}
            </span>
            <span className="text-[11px] text-slate-300">
              Solde au {metrics.annual2026Summary.lastClosingDateLabel} — relevé bancaire importé
            </span>
          </div>
        </div>

        {/* 4 Métriques officielles cumulées */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-5 tabular-nums">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Solde de départ</span>
            <div className="text-xl font-bold text-white mt-1">{fmtE(metrics.annual2026Summary.firstOpeningBalance)}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Solde au {metrics.annual2026Summary.firstOpeningDateLabel}</div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">Encaissements cumulés</span>
            <div className="text-xl font-bold text-emerald-400 mt-1">+{fmtE(metrics.annual2026Summary.totalCredits)}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Janvier à octobre 2026</div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <span className="text-[11px] font-bold text-rose-300 uppercase tracking-wider block">Décaissements cumulés</span>
            <div className="text-xl font-bold text-rose-300 mt-1">-{fmtE(metrics.annual2026Summary.totalDebits)}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Janvier à octobre 2026</div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider block">Variation totale de trésorerie</span>
            <div className={`text-xl font-black mt-1 ${metrics.annual2026Summary.netTreasuryVariation >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
              {metrics.annual2026Summary.netTreasuryVariation >= 0 ? "+" : ""}{fmtE(metrics.annual2026Summary.netTreasuryVariation)}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Dernier solde - Premier solde</div>
          </div>
        </div>

        {/* Note sur les mois sans relevé (Novembre & Décembre) */}
        <div className="mt-4 pt-3 border-t border-indigo-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-indigo-200/90">
          <div className="flex items-center gap-2">
            <AlertCircle size={15} className="text-amber-400 shrink-0" />
            <span>
              <strong>Novembre et décembre 2026 :</strong> aucun relevé bancaire importé. Ces mois ne sont pas comptabilisés comme des données bancaires réelles tant que leurs relevés ne sont pas déposés.
            </span>
          </div>
          <button
            onClick={() => setActiveView("import")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shrink-0 cursor-pointer self-start sm:self-auto transition-colors"
          >
            <Upload size={13} />
            <span>Importer les relevés manquants</span>
          </button>
        </div>
      </div>

      {/* 1. SÉLECTEUR DE PÉRIODE & CONCLUSION EXÉCUTIVE */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Vue globale & Tendances de fond
              </span>
              <span className="text-slate-400 dark:text-slate-600">·</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {allSortedMonths.length} mois analysés
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
              Situation moyenne du club
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-wrap self-start lg:self-auto">
            {/* Sliding TTC | HT Toggle */}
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

            {/* Simple Period Selector */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl flex-wrap">
            <button
              onClick={() => setPeriod("current_month")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                period === "current_month"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Ce mois
            </button>
            <button
              onClick={() => setPeriod("last_3_months")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                period === "last_3_months"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              3 derniers mois
            </button>
            <button
              onClick={() => setPeriod("last_12_months")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                period === "last_12_months"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              12 derniers mois
            </button>
            <button
              onClick={() => setPeriod("this_year")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                period === "this_year"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Cette année
            </button>
            <button
              onClick={() => setPeriod("prev_year")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                period === "prev_year"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Année précédente
            </button>
            <button
              onClick={() => setPeriod("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                period === "all"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Tout l'historique
            </button>
          </div>
        </div>
      </div>

        {/* Executive conclusion banner */}
        <div
          className={`mt-5 p-4 rounded-xl border transition-all ${
            stats.avgMonthlyNet >= 0
              ? "bg-emerald-500/5 border-emerald-200/90 dark:border-emerald-900/50"
              : "bg-amber-500/5 border-amber-200/90 dark:border-amber-900/50"
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 shadow-xs ${
                stats.avgMonthlyNet >= 0
                  ? "bg-emerald-600 text-white"
                  : "bg-amber-500 text-white"
              }`}
            >
              {stats.avgMonthlyNet >= 0 ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {stats.avgMonthlyNet >= 0 ? "Structure rentable" : "Structure sous surveillance"}
                </span>
                <span>·</span>
                <span>{periodLabel}</span>
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1 leading-snug">
                « {stats.conclusionText} »
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. LES 4 INDICATEURS MOYENS DE LA VUE GLOBALE */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Recettes moyennes */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Recettes moyennes
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ArrowDownRight size={15} />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums">
            {fmtE(stats.avgMonthlyIncome)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium tabular-nums">
            Total : <strong className="text-slate-700 dark:text-slate-300">{fmtE(stats.curIncome)}</strong>
          </div>
        </div>

        {/* Dépenses moyennes */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Dépenses moyennes
            </span>
            <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center">
              <ArrowUpRight size={15} />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
            {fmtE(stats.avgMonthlyExpenses)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium tabular-nums">
            Total : <strong className="text-slate-700 dark:text-slate-300">{fmtE(stats.curExpenses)}</strong>
          </div>
        </div>

        {/* Résultat moyen */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Résultat moyen
            </span>
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                stats.avgMonthlyNet >= 0
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
              }`}
            >
              {stats.avgMonthlyNet >= 0 ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
            </div>
          </div>
          <div
            className={`text-2xl font-extrabold tracking-tight tabular-nums ${
              stats.avgMonthlyNet >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {stats.avgMonthlyNet >= 0 ? "+" : ""}
            {fmtE(stats.avgMonthlyNet)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium tabular-nums">
            Cumulé : {stats.totalNet >= 0 ? "+" : ""}{fmtE(stats.totalNet)}
          </div>
        </div>

        {/* Point mort annuel moyen */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                Point mort annuel
              </span>
              <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                Moyenne de l'année ({stats.nbMonths} mois)
              </span>
            </div>
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Zap size={15} />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 tracking-tight tabular-nums">
            {fmtE(stats.annualAvgBreakEven)}
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 ml-1">/ mois</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium flex items-center justify-between">
            <span>{stats.monthsAboveBreakEvenCount} mois rentables sur {stats.nbMonths}</span>
            <span className="text-[10px] font-bold text-slate-400">Total annuel : {fmtE(stats.totalAnnualBreakEven)}</span>
          </div>
        </div>
      </div>

      {/* 3. HISTORIQUE MOIS PAR MOIS : RECETTES VS DÉPENSES VS POINT MORT ANNUEL */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Recettes vs Dépenses vs Point mort (par mois)
              </h3>
              <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Target size={12} className="text-amber-600" />
                <span>Point mort annuel moyen : {fmtE(stats.annualAvgBreakEven)}/mois</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Seuil de rentabilité de référence calculé en moyenne sur l'année ({stats.monthsAboveBreakEvenCount} mois au-dessus du point mort sur {stats.nbMonths}).
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-400 flex-wrap">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" /> Recettes
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" /> Dépenses
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 border-t-2 border-dashed border-amber-500 inline-block" /> Point mort moyen ({fmtE(stats.annualAvgBreakEven)})
            </span>
          </div>
        </div>

        <div className="h-68 sm:h-76 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={stats.monthlyList} margin={{ top: 15, right: 15, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.4} vertical={false} />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `${Math.round(v / 1000)}k€`} tickLine={false} />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload || !payload.length) return null;
                  const item = payload[0]?.payload;
                  if (!item) return null;
                  const rec = item.Recettes || 0;
                  const dep = item.Dépenses || 0;
                  const pm = item.PointMort || stats.annualAvgBreakEven;
                  const diff = rec - pm;
                  const isAbove = rec >= pm;
                  return (
                    <div className="bg-slate-900 text-white p-3.5 rounded-xl shadow-xl text-xs space-y-1.5 border border-slate-700 min-w-[220px]">
                      <div className="font-bold border-b border-slate-700 pb-1.5 flex justify-between items-center">
                        <span className="capitalize">{label}</span>
                        <span className={item.Résultat >= 0 ? "text-emerald-400 font-extrabold" : "text-rose-400 font-extrabold"}>
                          Net : {item.Résultat >= 0 ? "+" : ""}{fmtE(item.Résultat)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-emerald-400">
                        <span>Recettes :</span>
                        <span className="font-bold">{fmtE(rec)}</span>
                      </div>
                      <div className="flex justify-between items-center text-rose-400">
                        <span>Dépenses :</span>
                        <span className="font-bold">{fmtE(dep)}</span>
                      </div>
                      <div className="flex justify-between items-center text-amber-400 border-t border-slate-800 pt-1">
                        <span>Point mort annuel moyen :</span>
                        <span className="font-bold">{fmtE(pm)}</span>
                      </div>
                      <div className="flex justify-between items-center pt-0.5">
                        <span className="text-slate-400">Écart vs Point mort :</span>
                        <span className={`font-bold ${isAbove ? "text-emerald-400" : "text-rose-400"}`}>
                          {diff >= 0 ? `+${fmtE(diff)} (au-dessus)` : `-${fmtE(Math.abs(diff))} (sous le point mort)`}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="Recettes" fill="#10B981" radius={[3, 3, 0, 0]} maxBarSize={26} name="Recettes" />
              <Bar dataKey="Dépenses" fill="#F43F5E" radius={[3, 3, 0, 0]} maxBarSize={26} name="Dépenses" />
              <Line
                type="monotone"
                dataKey="PointMort"
                stroke="#F59E0B"
                strokeWidth={2.5}
                strokeDasharray="4 4"
                dot={{ r: 4, fill: "#F59E0B" }}
                name="Point mort annuel moyen"
              />
              <ReferenceLine
                y={stats.annualAvgBreakEven}
                stroke="#D97706"
                strokeDasharray="3 3"
                strokeWidth={1.5}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Détail mois par mois vis-à-vis du point mort annuel */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2.5 flex-wrap gap-1">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Détail mois par mois vs Point mort annuel ({fmtE(stats.annualAvgBreakEven)}/mois) :
            </span>
            <span className="text-[11px] text-slate-500 font-medium">
              {stats.monthsAboveBreakEvenCount} mois au-dessus · {stats.monthsBelowBreakEvenCount} mois sous le seuil
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {stats.monthlyList.map((m) => {
              const diff = m.breakEvenDiff;
              const isAbove = m.isAboveBreakEven;
              return (
                <div
                  key={m.rawMonth}
                  onClick={() => onSelectMonth && onSelectMonth(m.rawMonth)}
                  className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all hover:scale-[1.02] ${
                    isAbove
                      ? "bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60"
                      : "bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-900 dark:text-white capitalize">{m.month}</span>
                    <span
                      className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ${
                        isAbove
                          ? "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300"
                          : "bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-300"
                      }`}
                    >
                      {isAbove ? "Rentable" : "Déficit"}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 flex justify-between">
                    <span>Recettes :</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">{fmtE(m.Recettes)}</span>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 flex justify-between">
                    <span>Dépenses :</span>
                    <span className="font-semibold text-rose-600 dark:text-rose-400">{fmtE(m.Dépenses)}</span>
                  </div>
                  <div className="text-[10px] mt-1 pt-1 border-t border-slate-200/50 dark:border-slate-800/60 flex justify-between font-bold">
                    <span>Écart PM :</span>
                    <span className={isAbove ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}>
                      {diff >= 0 ? `+${fmtE(diff)}` : `-${fmtE(Math.abs(diff))}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. CLASSEMENT PAR CATÉGORIE (DÉPENSES OU RECETTES) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {classificationMode === "expense"
                  ? "Classement annuel des dépenses par catégorie"
                  : "Classement annuel des recettes par catégorie"}
              </h3>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                ({classificationMode === "expense" ? stats.categoriesRanking.length : stats.incomeCategoriesRanking.length} catégories)
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {classificationMode === "expense"
                ? "Total période, moyenne mensuelle et part du budget · Cliquez pour voir l'historique"
                : "Total période, moyenne mensuelle et ventilation des flux de rentrées · Cliquez pour voir l'historique"}
            </p>
          </div>

          {/* Segmented Switch Dépenses / Recettes */}
          <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setClassificationMode("expense")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                classificationMode === "expense"
                  ? "bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <ArrowUpRight size={13} className={classificationMode === "expense" ? "text-rose-500" : ""} />
              <span>Dépenses ({fmtE(stats.curExpenses)})</span>
            </button>
            <button
              type="button"
              onClick={() => setClassificationMode("income")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                classificationMode === "income"
                  ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <ArrowDownRight size={13} className={classificationMode === "income" ? "text-emerald-500" : ""} />
              <span>Recettes ({fmtE(stats.curIncome)})</span>
            </button>
          </div>
        </div>

        {/* Categories list */}
        {((classificationMode === "expense" ? stats.categoriesRanking : stats.incomeCategoriesRanking).length === 0) ? (
          <div className="text-center py-8 text-xs text-slate-400">
            Aucune opération enregistrée dans cette catégorie sur la période sélectionnée.
          </div>
        ) : (
          <div className="space-y-2.5">
            {(classificationMode === "expense" ? stats.categoriesRanking : stats.incomeCategoriesRanking).map((item, idx) => (
              <div
                key={item.category.id || idx}
                onClick={() => setSelectedCatDetail(item.category.name)}
                className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/90 hover:border-indigo-300 dark:hover:border-indigo-800/80 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-all cursor-pointer group"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded text-slate-400 dark:text-slate-500 text-[10px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.category.color || (classificationMode === "income" ? "#10B981" : "#F43F5E") }}
                    />
                    <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {item.category.name}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                      · {classificationMode === "income" ? "Recette" : (item.category.nature === "fixe" ? "Frais fixes" : "Variable")}
                    </span>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 text-right tabular-nums">
                    <div>
                      <span className={`text-xs font-bold ${classificationMode === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-slate-900 dark:text-white"}`}>
                        {classificationMode === "income" ? "+" : ""}{fmtE(item.totalAmount)}
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 ml-1">
                        (~{fmtE(item.avgMonthly)}/m)
                      </span>
                    </div>
                    <span className={`text-xs font-bold w-10 text-right ${classificationMode === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-indigo-600 dark:text-indigo-400"}`}>
                      {item.pct.toFixed(0)} %
                    </span>
                    <ChevronRight size={14} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(item.pct, 100)}%`,
                      backgroundColor: item.category.color || (classificationMode === "income" ? "#10B981" : "#F43F5E"),
                    }}
                  />
                </div>

                {/* Top beneficiaries or payers preview */}
                {item.topSuppliersList.length > 0 && (
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
                    <span className="font-medium text-slate-400 dark:text-slate-500">
                      {classificationMode === "income" ? "Principaux émetteurs / clients :" : "Principaux bénéficiaires :"}
                    </span>
                    {item.topSuppliersList.map((supp, sIdx) => (
                      <span
                        key={sIdx}
                        className={`border px-2 py-0.5 rounded font-medium text-[10px] ${
                          classificationMode === "income"
                            ? "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200/60 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300"
                            : "bg-slate-50 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {supp.name} ({fmtE(supp.amount)})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. PRÉVISION GLOBALE & PROJECTION */}
      <div className="bg-slate-900 dark:bg-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="text-indigo-400 font-bold uppercase tracking-wider">
                Projection de trésorerie
              </span>
              <span>·</span>
              <span className={stats.hasRisk ? "text-amber-400" : "text-emerald-400"}>
                {stats.hasRisk ? "Vigilance recommandée" : "Trajectoire saine"}
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-1">
              Projection à 3, 6 et 12 mois
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Basée sur les recettes moyennes ({fmtE(stats.avgMonthlyIncome)}/m) et dépenses moyennes ({fmtE(stats.avgMonthlyExpenses)}/m)
            </p>
          </div>
        </div>

        {/* 3 Projections Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
          {/* 3 Mois */}
          <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/60 tabular-nums">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Dans 3 mois
            </div>
            <div
              className={`text-2xl font-black mt-1 ${
                stats.projected3m > (profile.seuilCritique || 5000)
                  ? "text-emerald-400"
                  : stats.projected3m > 0
                  ? "text-amber-400"
                  : "text-rose-400"
              }`}
            >
              {fmtE(stats.projected3m)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Variation : {stats.avgMonthlyNet * 3 >= 0 ? "+" : ""}{fmtE(stats.avgMonthlyNet * 3)}
            </div>
          </div>

          {/* 6 Mois */}
          <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/60 tabular-nums">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Dans 6 mois
            </div>
            <div
              className={`text-2xl font-black mt-1 ${
                stats.projected6m > (profile.seuilCritique || 5000)
                  ? "text-emerald-400"
                  : stats.projected6m > 0
                  ? "text-amber-400"
                  : "text-rose-400"
              }`}
            >
              {fmtE(stats.projected6m)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Variation : {stats.avgMonthlyNet * 6 >= 0 ? "+" : ""}{fmtE(stats.avgMonthlyNet * 6)}
            </div>
          </div>

          {/* 12 Mois */}
          <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/60 tabular-nums">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Dans 12 mois
            </div>
            <div
              className={`text-2xl font-black mt-1 ${
                stats.projected12m > (profile.seuilCritique || 5000)
                  ? "text-emerald-400"
                  : stats.projected12m > 0
                  ? "text-amber-400"
                  : "text-rose-400"
              }`}
            >
              {fmtE(stats.projected12m)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Variation : {stats.delta12m >= 0 ? "+" : ""}{fmtE(stats.delta12m)}
            </div>
          </div>
        </div>

        {/* Strategic Minimum */}
        <div className="mt-3 p-3 rounded-xl bg-slate-800/40 border border-slate-700/50 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Target size={15} className="text-amber-400 shrink-0" />
            <span className="text-slate-300">
              Minimum de recettes mensuelles à maintenir : <strong className="text-white">{fmtE(stats.avgMonthlyBreakEven)}</strong>
            </span>
          </div>
          <span className="text-[11px] text-slate-400 hidden sm:inline">Pour couvrir les charges</span>
        </div>
      </div>

      {/* 6. MODAL INTERACTIVE DE DÉTAIL D'UNE CATÉGORIE */}
      {activeDetailData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
                  style={{ backgroundColor: activeDetailData.catItem.category.color }}
                />
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {activeDetailData.catItem.category.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {fmtE(activeDetailData.catItem.totalAmount)} sur la période · Moyenne : {fmtE(activeDetailData.catItem.avgMonthly)}/m
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCatDetail(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-5 overflow-y-auto max-h-[calc(90vh-140px)]">
              {/* Monthly breakdown bar chart */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  {activeDetailData.isIncome ? "Évolution des recettes mois par mois" : "Évolution des dépenses mois par mois"}
                </h4>
                <div className="h-44 w-full bg-slate-50/60 dark:bg-slate-800/40 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activeDetailData.monthsBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.4} vertical={false} />
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} tickFormatter={(v) => `${v}€`} />
                      <Tooltip
                        formatter={(val: any) => [fmtE(Number(val)), activeDetailData.isIncome ? "Recette" : "Dépense"]}
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          color: "#f8fafc",
                          borderColor: "#334155",
                          borderRadius: 8,
                          fontSize: 11,
                        }}
                      />
                      <Bar
                        dataKey="Montant"
                        fill={activeDetailData.catItem.category.color || (activeDetailData.isIncome ? "#10B981" : "#4F46E5")}
                        radius={[3, 3, 0, 0]}
                        maxBarSize={28}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Subcategories breakdown */}
              {activeDetailData.subCategories && activeDetailData.subCategories.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                    Ventilation par sous-catégorie
                  </h4>
                  <div className="space-y-2">
                    {activeDetailData.subCategories.map((sub, sIdx) => (
                      <div
                        key={sIdx}
                        className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40"
                      >
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">{sub.name}</span>
                            <span className="text-[10px] text-slate-400 font-normal">({sub.count} op.)</span>
                          </div>
                          <div className="flex items-center gap-2 tabular-nums">
                            <span className="font-bold text-slate-900 dark:text-white">{fmtE(sub.amount)}</span>
                            <span className={`text-[11px] font-bold w-10 text-right ${activeDetailData.isIncome ? "text-emerald-600 dark:text-emerald-400" : "text-indigo-600 dark:text-indigo-400"}`}>
                              {sub.pct.toFixed(0)} %
                            </span>
                          </div>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${activeDetailData.isIncome ? "bg-emerald-500" : "bg-indigo-600 dark:bg-indigo-400"}`}
                            style={{ width: `${Math.min(sub.pct, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Suppliers breakdown */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  {activeDetailData.isIncome ? "Clients, émetteurs & plateformes rattachés" : "Bénéficiaires & Fournisseurs rattachés"}
                </h4>
                {activeDetailData.suppliers.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">
                    {activeDetailData.isIncome ? "Aucun émetteur rattaché." : "Aucun fournisseur rattaché."}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeDetailData.suppliers.map((supp, sIdx) => (
                      <div
                        key={sIdx}
                        className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold text-[11px] flex items-center justify-center">
                            {sIdx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{supp.name}</span>
                        </div>
                        <div className="flex items-center gap-3 tabular-nums">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{fmtE(supp.amount)}</span>
                          <span className="text-[11px] text-slate-400 dark:text-slate-500 w-11 text-right font-semibold">
                            {supp.pct.toFixed(0)} %
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
