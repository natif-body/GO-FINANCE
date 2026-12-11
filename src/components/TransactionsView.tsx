import React, { useState, useMemo } from "react";
import { useAppContext } from "../context/AppContext";
import { fmtE, fmtDate, getAISuggestion, findSimilarTransactions, extractSupplier, detectBestRulePattern } from "../utils";
import {
  Search,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  Trash2,
  Edit2,
  Plus,
  Check,
  X,
  Calendar,
  Layers,
  Sparkles,
  CheckCircle2,
  Grid,
  Undo2,
  MessageSquareText,
  Send,
  RefreshCw,
  BookmarkPlus,
  HelpCircle,
  CheckSquare,
  Square,
  Tag,
} from "lucide-react";
import { Transaction, AISuggestion } from "../types";
import { CATEGORY_SUBCATEGORIES_CONFIG } from "../data";
import CategoryPickerModal from "./CategoryPickerModal";
import SimilarTransactionsModal from "./SimilarTransactionsModal";

export default function TransactionsView() {
  const {
    txs,
    updateTxs,
    deleteTx,
    classifyTx,
    batchClassifyTxs,
    rules,
    categories,
    selectedMonth,
    availableMonths,
    setSelectedMonth,
    categoryFilter,
    setCategoryFilter,
    subCategoryFilter,
    setSubCategoryFilter,
    toast,
    removeDemoTransactions,
    hasDemoData,
    hasRealData,
    realTxsCount,
    demoTxsCount,
    canUndo,
    undoLastAction,
    lastActionDesc,
    setActiveView,
  } = useAppContext();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "expenses" | "incomes" | "unclassified">("all");
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [editCategoryVal, setEditCategoryVal] = useState<string>("");
  const [editSubCategoryVal, setEditSubCategoryVal] = useState<string>("");

  // Mini-chat precision inputs & refined AI suggestions for transaction re-categorization
  const [miniChatInputs, setMiniChatInputs] = useState<Record<string, string>>({});
  const [refinedSuggestions, setRefinedSuggestions] = useState<Record<string, AISuggestion>>({});
  const [refinedHints, setRefinedHints] = useState<Record<string, string>>({});
  const [isRefiningId, setIsRefiningId] = useState<string | null>(null);
  const [rememberRules, setRememberRules] = useState<Record<string, boolean>>({});
  const [customKeywords, setCustomKeywords] = useState<Record<string, string>>({});

  // Modals state
  const [pickerModalTx, setPickerModalTx] = useState<Transaction | null>(null);
  const [similarPrompt, setSimilarPrompt] = useState<{
    triggerTx: Transaction;
    targetCategory: string;
    targetSubCategory?: string;
    similarTxs: Transaction[];
    pattern: string;
  } | null>(null);

  // Multi-sélection manuelle des opérations pour groupement et catégorisation en lot
  const [selectedTxIds, setSelectedTxIds] = useState<Set<string>>(new Set());
  const [isBatchCategorizeOpen, setIsBatchCategorizeOpen] = useState(false);
  const [batchCategory, setBatchCategory] = useState<string>("");
  const [batchSubCategory, setBatchSubCategory] = useState<string>("");
  const [batchRememberRule, setBatchRememberRule] = useState<boolean>(true);

  // Filtered transactions
  const filteredTxs = useMemo(() => {
    return txs.filter((t) => {
      // Month filter
      if (monthFilter !== "all" && !t.date.startsWith(monthFilter)) {
        return false;
      }

      // Category filter
      if (categoryFilter && t.category !== categoryFilter) {
        return false;
      }

      // SubCategory filter
      if (subCategoryFilter && t.subCategory !== subCategoryFilter) {
        return false;
      }

      // Type filter
      if (typeFilter === "expenses" && t.amount >= 0) return false;
      if (typeFilter === "incomes" && t.amount <= 0) return false;
      if (typeFilter === "unclassified" && t.category && t.category !== "") return false;

      // Search text
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchesLabel = t.label.toLowerCase().includes(query);
        const matchesSupp = (t.supplier || "").toLowerCase().includes(query);
        const matchesCat = (t.category || "").toLowerCase().includes(query);
        const matchesSubCat = (t.subCategory || "").toLowerCase().includes(query);
        if (!matchesLabel && !matchesSupp && !matchesCat && !matchesSubCat) return false;
      }

      return true;
    });
  }, [txs, monthFilter, categoryFilter, subCategoryFilter, typeFilter, search]);

  // Total summary of current view
  const { totalIncomes, totalExpenses, netBalance } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    filteredTxs.forEach((t) => {
      if (t.amount > 0) inc += t.amount;
      else exp += Math.abs(t.amount);
    });
    return { totalIncomes: inc, totalExpenses: exp, netBalance: inc - exp };
  }, [filteredTxs]);

  const allFilteredSelected =
    filteredTxs.length > 0 && filteredTxs.every((t) => selectedTxIds.has(t.id));

  function toggleSelectTx(id: string) {
    setSelectedTxIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAllFiltered() {
    if (allFilteredSelected) {
      setSelectedTxIds(new Set());
    } else {
      setSelectedTxIds(new Set(filteredTxs.map((t) => t.id)));
    }
  }

  const selectedTxs = useMemo(() => {
    return txs.filter((t) => selectedTxIds.has(t.id));
  }, [txs, selectedTxIds]);

  const selectedTxsTotal = useMemo(() => {
    return selectedTxs.reduce((sum, t) => sum + t.amount, 0);
  }, [selectedTxs]);

  async function handleBatchCategorizeSubmit() {
    if (!batchCategory || selectedTxIds.size === 0) return;
    const ids = Array.from(selectedTxIds);
    await batchClassifyTxs(ids, batchCategory, batchSubCategory || undefined, batchRememberRule);
    toast(`${ids.length} opération(s) groupée(s) et classée(s) dans "${batchCategory}" !`);
    setIsBatchCategorizeOpen(false);
    setSelectedTxIds(new Set());
    setBatchCategory("");
    setBatchSubCategory("");
  }

  async function handleBatchDelete() {
    if (selectedTxIds.size === 0) return;
    const ids = Array.from(selectedTxIds);
    const updated = txs.filter((t) => !selectedTxIds.has(t.id));
    await updateTxs(updated);
    toast(`${ids.length} opération(s) supprimée(s) !`);
    setSelectedTxIds(new Set());
  }

  function startEdit(t: Transaction) {
    if (editingTxId === t.id) {
      setEditingTxId(null);
      return;
    }
    setEditingTxId(t.id);
    setEditCategoryVal(t.category || "");
    setEditSubCategoryVal(t.subCategory || "");
    if (rememberRules[t.id] === undefined) {
      setRememberRules((prev) => ({ ...prev, [t.id]: true }));
    }
    if (!customKeywords[t.id]) {
      setCustomKeywords((prev) => ({
        ...prev,
        [t.id]: t.supplier || extractSupplier(t.label),
      }));
    }
  }

  // Handle AI suggestion refinement via the inline mini-chat
  async function handleRefineSuggestion(t: Transaction) {
    const hint = miniChatInputs[t.id]?.trim();
    if (!hint) return;

    setIsRefiningId(t.id);
    try {
      const catsList = categories
        .map((c) => `- ${c.name} (${c.type === "expense" ? "Dépense" : "Recette"})`)
        .join("\n");
      const res = await fetch("/api/suggest-single", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: t.label,
          amount: t.amount,
          supplier: t.supplier,
          categories: catsList,
          userHint: hint,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.category) {
          const newSug: AISuggestion = {
            category: data.category,
            confidence: data.confidence || 99,
            reason: data.reason || `Précision utilisateur prise en compte : "${hint}"`,
            ruleKeyword: data.ruleKeyword || hint,
          };
          setRefinedSuggestions((prev) => ({ ...prev, [t.id]: newSug }));
          setRefinedHints((prev) => ({ ...prev, [t.id]: hint }));
          setEditCategoryVal(data.category);
          if (data.ruleKeyword) {
            setCustomKeywords((prev) => ({ ...prev, [t.id]: data.ruleKeyword }));
          }
          toast(`Suggestion IA actualisée : « ${data.category} »`);
        }
      }
    } catch (e) {
      console.error(e);
      toast("Erreur lors de l'affinement IA");
    } finally {
      setIsRefiningId(null);
    }
  }

  async function applyAISuggestion(t: Transaction, directSug?: AISuggestion) {
    const sug = directSug || refinedSuggestions[t.id] || getAISuggestion(t, rules);
    setEditCategoryVal(sug.category);
    setEditSubCategoryVal(sug.subCategory || "");
    if (sug.ruleKeyword) {
      setCustomKeywords((prev) => ({ ...prev, [t.id]: sug.ruleKeyword }));
    }
    await saveEdit(t.id, sug.category, sug.subCategory, sug.ruleKeyword);
  }

  async function saveEdit(id: string, newCategory?: string, newSubCategory?: string, customRuleKeyword?: string) {
    const targetCat = newCategory !== undefined ? newCategory : editCategoryVal;
    const targetSubCat = newSubCategory !== undefined ? newSubCategory : editSubCategoryVal;
    const targetTx = txs.find((t) => t.id === id);
    if (!targetTx) return;

    let pattern = customRuleKeyword || customKeywords[id] || detectBestRulePattern(targetTx.label, targetTx.supplier);
    const targetLabel = (targetTx.label || "").toLowerCase();
    if (!pattern || (!targetLabel.includes(pattern.toLowerCase()) && !detectBestRulePattern(targetTx.label).toLowerCase().includes(pattern.toLowerCase()))) {
      pattern = detectBestRulePattern(targetTx.label, targetTx.supplier);
    }
    const shouldRemember = rememberRules[id] ?? true;

    // 1. Immediately classify the transaction so it never stays unclassified
    await classifyTx(id, targetCat, targetSubCat || undefined, shouldRemember, pattern);
    setEditingTxId(null);

    // 2. Check for similar transactions to offer batch propagation
    if (targetCat) {
      const similar = findSimilarTransactions(targetTx, txs, targetCat, targetSubCat || undefined);
      if (similar.length > 0) {
        setSimilarPrompt({
          triggerTx: { ...targetTx, category: targetCat, subCategory: targetSubCat || undefined },
          targetCategory: targetCat,
          targetSubCategory: targetSubCat || undefined,
          similarTxs: similar,
          pattern,
        });
        return;
      }
    }

    toast("Catégorie mise à jour avec succès");
  }

  async function handleBatchConfirmSimilar(
    ids: string[],
    category: string,
    subCategory: string | undefined,
    remember: boolean,
    pattern: string
  ) {
    await batchClassifyTxs(ids, category, subCategory, remember, pattern);
    setSimilarPrompt(null);
  }

  async function handleKeepSingleOnly() {
    setSimilarPrompt(null);
  }

  return (
    <div className="space-y-5 max-w-6xl mx-auto pb-12">
      {/* Top Banner & Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Transactions
            </h1>
            <span className="text-slate-400 dark:text-slate-600">·</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {filteredTxs.length} opération{filteredTxs.length > 1 ? "s" : ""}
            </span>
          </div>
        </div>

        {/* Quick summary totals */}
        <div className="flex items-center gap-2 self-start sm:self-auto text-xs font-semibold flex-wrap tabular-nums">
          {canUndo && (
            <button
              onClick={undoLastAction}
              title={`Annuler la dernière action : ${lastActionDesc || ""} (Ctrl+Z)`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <Undo2 size={13} className="text-amber-600 dark:text-amber-400" />
              <span>Annuler</span>
            </button>
          )}

          <span className="text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg">
            +{fmtE(totalIncomes)}
          </span>
          <span className="text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
            -{fmtE(totalExpenses)}
          </span>
          <span
            className={`px-2.5 py-1 rounded-lg font-bold ${
              netBalance >= 0
                ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
            }`}
          >
            Solde : {netBalance >= 0 ? "+" : ""}{fmtE(netBalance)}
          </span>
        </div>
      </div>

      {/* Demo Data Management Alert Banner */}
      {hasDemoData && hasRealData && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles size={16} />
            </div>
            <div>
              <h3 className="text-xs font-bold text-amber-900 dark:text-amber-200">
                {realTxsCount} opérations importées + {demoTxsCount} opérations d'exemple
              </h3>
              <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                Vous pouvez retirer les exemples de démonstration pour ne conserver que votre relevé bancaire.
              </p>
            </div>
          </div>
          <button
            onClick={removeDemoTransactions}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <Trash2 size={13} />
            <span>Supprimer les exemples</span>
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 transition-colors">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Rechercher par libellé, tiers, mot-clé..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Type filter buttons */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-xs">
            <button
              onClick={() => setTypeFilter("all")}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                typeFilter === "all"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Toutes
            </button>
            <button
              onClick={() => setTypeFilter("incomes")}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                typeFilter === "incomes"
                  ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Recettes
            </button>
            <button
              onClick={() => setTypeFilter("expenses")}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                typeFilter === "expenses"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Dépenses
            </button>
            <button
              onClick={() => setTypeFilter("unclassified")}
              className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                typeFilter === "unclassified"
                  ? "bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs font-bold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              À classer
            </button>
          </div>

          {/* Month selector */}
          <div className="flex items-center bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl px-2 py-1.5">
            <Calendar size={13} className="text-slate-400 dark:text-slate-500 mr-1.5" />
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="bg-transparent text-xs text-slate-700 dark:text-slate-300 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="all" className="dark:bg-slate-900">Tous les mois</option>
              {availableMonths.map((m) => (
                <option key={m} value={m} className="dark:bg-slate-900">
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Category filter active tag */}
          {categoryFilter && (
            <div className="inline-flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-2.5 py-1 rounded-xl text-xs font-semibold">
              <span>{categoryFilter}</span>
              <button
                onClick={() => {
                  setCategoryFilter(null);
                  setSubCategoryFilter(null);
                }}
                className="hover:text-indigo-900 dark:hover:text-white p-0.5 cursor-pointer"
                title="Retirer le filtre de catégorie"
              >
                <X size={12} />
              </button>
            </div>
          )}

          {/* SubCategory filter active tag */}
          {subCategoryFilter && (
            <div className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-xl text-xs font-semibold">
              <span>› {subCategoryFilter}</span>
              <button
                onClick={() => setSubCategoryFilter(null)}
                className="hover:text-emerald-900 dark:hover:text-white p-0.5 cursor-pointer"
                title="Retirer le filtre de sous-catégorie"
              >
                <X size={12} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
        {filteredTxs.length === 0 ? (
          <div className="p-12 text-center text-xs space-y-3">
            <div className="text-slate-500 dark:text-slate-400 font-medium">
              {txs.length === 0
                ? "Aucune opération bancaire enregistrée pour le moment."
                : "Aucune opération ne correspond à vos critères de recherche."}
            </div>
            {txs.length === 0 && (
              <div>
                <button
                  onClick={() => setActiveView("import")}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
                >
                  <span>Importer mes premiers relevés bancaires</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Barre d'action groupée pour opérations sélectionnées */}
            {selectedTxIds.size > 0 && (
              <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white p-3.5 sm:p-4 border-b border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in slide-in-from-top-2 duration-200">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/30 text-indigo-300 flex items-center justify-center font-black text-xs shrink-0 border border-indigo-400/30">
                    {selectedTxIds.size}
                  </div>
                  <div>
                    <span className="font-extrabold text-xs sm:text-sm text-white block">
                      {selectedTxIds.size} opération{selectedTxIds.size > 1 ? "s" : ""} sélectionnée{selectedTxIds.size > 1 ? "s" : ""}
                    </span>
                    <span className="text-[11px] text-indigo-200">
                      Montant total sélectionné : <strong className="text-white">{fmtE(selectedTxsTotal)}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setBatchCategory(categories[0]?.name || "Achats et fonctionnement");
                      setBatchSubCategory("");
                      setIsBatchCategorizeOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs"
                  >
                    <Tag size={13} />
                    <span>Grouper & Catégoriser ({selectedTxIds.size})</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBatchDelete}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 size={13} />
                    <span>Supprimer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedTxIds(new Set())}
                    className="px-3 py-2 text-xs text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
                  >
                    Désélectionner tout
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAllFiltered}
                        title={allFilteredSelected ? "Tout décocher" : "Tout cocher"}
                        className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4 w-28">Date</th>
                    <th className="py-3 px-4">Fournisseur / Libellé</th>
                    <th className="py-3 px-4 w-60">Catégorie</th>
                    <th className="py-3 px-4 text-right w-36">Montant</th>
                    <th className="py-3 px-4 text-center w-14"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                  {filteredTxs.map((t) => {
                    const isSelected = selectedTxIds.has(t.id);
                    const isExp = t.amount < 0;
                    const isEditing = editingTxId === t.id;
                    const relevantCats = isExp
                      ? categories.filter((c) => c.type === "expense")
                      : categories.filter((c) => c.type === "income");

                    const currentSug = refinedSuggestions[t.id] || getAISuggestion(t, rules);
                    const activeHint = refinedHints[t.id];
                    const isRefining = isRefiningId === t.id;

                    return (
                      <React.Fragment key={t.id}>
                        <tr
                          className={`transition-colors ${
                            isSelected
                              ? "bg-indigo-50/80 dark:bg-indigo-950/40"
                              : isEditing
                              ? "bg-indigo-50/40 dark:bg-indigo-950/20 font-medium"
                              : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                          }`}
                        >
                          {/* Checkbox */}
                          <td className="py-3 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectTx(t.id)}
                              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                            />
                          </td>

                          {/* Date */}
                          <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap tabular-nums">
                            {fmtDate(t.date)}
                          </td>

                        {/* Label & Supplier */}
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">{t.supplier || "Tiers"}</div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 line-clamp-1 max-w-md">
                            <span className="truncate">{t.label}</span>
                            {t.sourceFile && (
                              <span className="text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-1.5 py-0.2 rounded font-mono shrink-0">
                                {t.sourceFile}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Category & AI Tool */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => startEdit(t)}
                              className="group inline-flex items-center gap-1.5 cursor-pointer text-left focus:outline-none"
                              title="Modifier la catégorie"
                            >
                              {t.category ? (
                                <span
                                  className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                                    isEditing
                                      ? "bg-indigo-600 text-white shadow-xs"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                                  }`}
                                >
                                  <span>{t.category}</span>
                                  {t.subCategory && (
                                    <span className="opacity-60 font-normal ml-1 flex items-center gap-0.5">
                                      <span className="text-[10px]">›</span>
                                      <span>{t.subCategory}</span>
                                    </span>
                                  )}
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                                  À classer
                                </span>
                              )}

                              <span
                                className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 rounded-md transition-colors"
                                title="Modifier"
                              >
                                <Edit2 size={12} />
                              </span>
                            </button>

                            {/* Outil IA button */}
                            <button
                              type="button"
                              onClick={() => {
                                if (!isEditing) startEdit(t);
                              }}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                                isEditing
                                  ? "bg-indigo-700 text-white"
                                  : "text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                              }`}
                              title="Outil IA : suggestions et règles"
                            >
                              <Sparkles size={11} className={isEditing ? "text-amber-300" : "text-indigo-500"} />
                              <span>IA</span>
                            </button>
                          </div>
                        </td>

                        {/* Montant */}
                        <td
                          className={`py-3 px-4 text-right font-extrabold whitespace-nowrap tabular-nums ${
                            isExp ? "text-slate-900 dark:text-white" : "text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {isExp ? "" : "+"}
                          {fmtE(t.amount)}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => deleteTx(t.id)}
                            className="text-slate-300 dark:text-slate-600 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-md transition-colors cursor-pointer"
                            title="Supprimer cette opération"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>

                      {/* Expanded Editing & Smart AI Drawer */}
                      {isEditing && (
                        <tr className="bg-slate-50/60 dark:bg-slate-800/30">
                          <td colSpan={6} className="p-4">
                            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-sm space-y-4">
                              {/* Header */}
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                                <div className="flex items-center gap-2">
                                  <span className="p-1.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-lg">
                                    <Sparkles size={15} />
                                  </span>
                                  <div>
                                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                                      Modifier la catégorie ·{" "}
                                      <span className="text-indigo-600 dark:text-indigo-400">
                                        {t.supplier || t.label}
                                      </span>
                                    </h4>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                      {fmtDate(t.date)} — Montant :{" "}
                                      <span className={isExp ? "text-slate-900 dark:text-white font-bold" : "text-emerald-600 dark:text-emerald-400 font-bold"}>
                                        {isExp ? "" : "+"}
                                        {fmtE(t.amount)}
                                      </span>
                                      {t.category && (
                                        <span className="ml-2">
                                          (actuellement : <strong>{t.category}</strong>)
                                        </span>
                                      )}
                                    </p>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setEditingTxId(null)}
                                  className="self-end sm:self-auto p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                                  title="Fermer"
                                >
                                  <X size={15} />
                                </button>
                              </div>

                              {/* Outil IA Section */}
                              <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3.5 space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <div className="flex items-start sm:items-center gap-2 flex-wrap">
                                    <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                                      <Sparkles size={13} className="text-emerald-600" />
                                      Suggestion IA GO Finance :
                                    </span>
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-200/80 text-emerald-900 border border-emerald-300">
                                      ✦ {currentSug.category}
                                    </span>
                                    <span className="text-[11px] font-semibold text-emerald-700">
                                      ({currentSug.confidence}% confiance)
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => applyAISuggestion(t, currentSug)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer self-start sm:self-auto"
                                  >
                                    <Check size={13} />
                                    <span>Appliquer cette suggestion IA</span>
                                  </button>
                                </div>

                                {/* AI explanation */}
                                <div className="text-xs text-emerald-900 bg-white/80 rounded-lg px-3 py-2 border border-emerald-100 flex items-start gap-2">
                                  <HelpCircle size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                                  <div>
                                    <p className="font-medium">{currentSug.reason}</p>
                                    {activeHint && (
                                      <p className="text-[11px] text-teal-800 font-semibold mt-0.5">
                                        Précision prise en compte : « {activeHint} »
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Mini-Chat with AI */}
                                <div className="pt-1">
                                  <label className="block text-[11px] font-bold text-emerald-950 mb-1 flex items-center gap-1.5">
                                    <MessageSquareText size={12} className="text-emerald-700" />
                                    Préciser le contexte à l'IA si ce n'est pas la bonne catégorie :
                                  </label>
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="text"
                                      value={miniChatInputs[t.id] || ""}
                                      onChange={(e) =>
                                        setMiniChatInputs((prev) => ({
                                          ...prev,
                                          [t.id]: e.target.value,
                                        }))
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          e.preventDefault();
                                          handleRefineSuggestion(t);
                                        }
                                      }}
                                      placeholder="Ex. : c'était la société de nettoyage des locaux, honoraires avocat, matériel informatique..."
                                      className="flex-1 bg-white border border-emerald-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleRefineSuggestion(t)}
                                      disabled={isRefining || !miniChatInputs[t.id]?.trim()}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0"
                                    >
                                      {isRefining ? (
                                        <>
                                          <RefreshCw size={12} className="animate-spin" />
                                          <span>Analyse...</span>
                                        </>
                                      ) : (
                                        <>
                                          <Send size={12} />
                                          <span>Affiner avec l'IA</span>
                                        </>
                                      )}
                                    </button>
                                  </div>

                                  {/* Quick suggestion context chips */}
                                  <div className="flex items-center gap-1.5 mt-2 flex-wrap text-[10px]">
                                    <span className="text-slate-400 font-medium">Exemples rapides :</span>
                                    {[
                                      "Société de nettoyage",
                                      "Frais de déplacement / train",
                                      "Abonnement logiciel informatique",
                                      "Honoraires comptables",
                                      "Fournitures de bureau",
                                    ].map((example) => (
                                      <button
                                        key={example}
                                        type="button"
                                        onClick={() => {
                                          setMiniChatInputs((prev) => ({ ...prev, [t.id]: example }));
                                        }}
                                        className="px-2 py-0.5 bg-white/80 hover:bg-white text-emerald-800 border border-emerald-200 rounded-md cursor-pointer transition-colors"
                                      >
                                        + {example}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Manual Category Selection & Rule */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                                {/* Category Selector */}
                                <div>
                                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                    Catégorie & Sous-catégorie :
                                  </label>
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                      <select
                                        value={editCategoryVal}
                                        onChange={(e) => {
                                          setEditCategoryVal(e.target.value);
                                          setEditSubCategoryVal("");
                                        }}
                                        className="flex-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                      >
                                        <option value="">-- Sans catégorie (À classer) --</option>
                                        {relevantCats.map((c) => (
                                          <option key={c.id} value={c.name}>
                                            {c.name}
                                          </option>
                                        ))}
                                      </select>

                                      <button
                                        type="button"
                                        onClick={() => setPickerModalTx(t)}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0"
                                        title="Parcourir toutes les catégories et sous-catégories"
                                      >
                                        <Grid size={13} />
                                        <span>Toutes les catégories</span>
                                      </button>
                                    </div>

                                    {editCategoryVal && (
                                      <div className="flex items-center gap-2">
                                        <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">Sous-catégorie :</span>
                                        <select
                                          value={editSubCategoryVal}
                                          onChange={(e) => setEditSubCategoryVal(e.target.value)}
                                          className="flex-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                                        >
                                          <option value="">(Facultatif) Aucune sous-catégorie</option>
                                          {(() => {
                                            const currentCatObj = categories.find((c) => c.name.toLowerCase() === editCategoryVal.toLowerCase());
                                            const subs = currentCatObj?.subCategories && currentCatObj.subCategories.length > 0
                                              ? currentCatObj.subCategories
                                              : (CATEGORY_SUBCATEGORIES_CONFIG[editCategoryVal as keyof typeof CATEGORY_SUBCATEGORIES_CONFIG] || []);
                                            return subs.map((sc) => (
                                              <option key={sc} value={sc}>
                                                {sc}
                                              </option>
                                            ));
                                          })()}
                                        </select>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Rule Checkbox & Pattern */}
                                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                                  <label className="flex items-start gap-2 cursor-pointer select-none">
                                    <input
                                      type="checkbox"
                                      checked={rememberRules[t.id] ?? true}
                                      onChange={(e) =>
                                        setRememberRules((prev) => ({
                                          ...prev,
                                          [t.id]: e.target.checked,
                                        }))
                                      }
                                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                                    />
                                    <div className="text-xs">
                                      <span className="font-bold text-slate-800 flex items-center gap-1">
                                        <BookmarkPlus size={12} className="text-emerald-600" />
                                        Mémoriser la règle automatique
                                      </span>
                                      <p className="text-[11px] text-slate-500">
                                        Affectera automatiquement les futures écritures avec ce mot-clé.
                                      </p>
                                    </div>
                                  </label>

                                  {(rememberRules[t.id] ?? true) && (
                                    <div className="mt-2 pl-5">
                                      <input
                                        type="text"
                                        value={
                                          customKeywords[t.id] !== undefined
                                            ? customKeywords[t.id]
                                            : t.supplier || extractSupplier(t.label)
                                        }
                                        onChange={(e) =>
                                          setCustomKeywords((prev) => ({
                                            ...prev,
                                            [t.id]: e.target.value,
                                          }))
                                        }
                                        placeholder="Mot-clé déclencheur (ex: Uber, CleanCorp, etc.)"
                                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Footer buttons */}
                              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => setEditingTxId(null)}
                                  className="px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                                >
                                  Annuler
                                </button>

                                <button
                                  type="button"
                                  onClick={() => saveEdit(t.id)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
                                >
                                  <Check size={14} />
                                  <span>Valider la catégorie</span>
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>

      {/* Category Picker Modal */}
      {pickerModalTx && (
        <CategoryPickerModal
          isOpen={true}
          onClose={() => setPickerModalTx(null)}
          isExpense={pickerModalTx.amount < 0}
          selectedCategory={editCategoryVal || pickerModalTx.category}
          selectedSubCategory={editSubCategoryVal || pickerModalTx.subCategory}
          suggestedCategory={getAISuggestion(pickerModalTx, rules).category}
          suggestedSubCategory={getAISuggestion(pickerModalTx, rules).subCategory}
          suggestedReason={getAISuggestion(pickerModalTx, rules).reason}
          targetSupplier={pickerModalTx.supplier || extractSupplier(pickerModalTx.label)}
          categories={categories}
          onSelectCategory={(catName, subCatName) => {
            setEditCategoryVal(catName);
            setEditSubCategoryVal(subCatName || "");
            saveEdit(pickerModalTx.id, catName, subCatName);
            setPickerModalTx(null);
          }}
        />
      )}

      {/* Similar Transactions Batch Prompt Modal */}
      {similarPrompt && (
        <SimilarTransactionsModal
          isOpen={true}
          onClose={() => setSimilarPrompt(null)}
          triggerTx={similarPrompt.triggerTx}
          targetCategory={similarPrompt.targetCategory}
          targetSubCategory={similarPrompt.targetSubCategory}
          similarTxs={similarPrompt.similarTxs}
          detectedPattern={similarPrompt.pattern}
          onConfirmBatch={handleBatchConfirmSimilar}
          onKeepSingleOnly={handleKeepSingleOnly}
        />
      )}

      {/* Manual Bulk Categorize Modal */}
      {isBatchCategorizeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <Tag size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Grouper et catégoriser la sélection
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedTxIds.size} opération{selectedTxIds.size > 1 ? "s" : ""} sélectionnée{selectedTxIds.size > 1 ? "s" : ""} · Total : <strong>{fmtE(selectedTxsTotal)}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBatchCategorizeOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {/* List preview of selected */}
            <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-xs">
              {selectedTxs.map((st) => (
                <div key={st.id} className="flex items-center justify-between gap-2 py-1 px-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-[11px]">
                  <div className="truncate flex-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 mr-2">{st.date}</span>
                    <span className="text-slate-900 dark:text-white font-medium">{st.supplier || st.label}</span>
                  </div>
                  <span className={`font-bold tabular-nums shrink-0 ${st.amount < 0 ? "text-slate-800 dark:text-slate-200" : "text-emerald-600 dark:text-emerald-400"}`}>
                    {fmtE(st.amount)}
                  </span>
                </div>
              ))}
            </div>

            {/* Category selection */}
            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Attribuer à la catégorie :
                </label>
                <select
                  value={batchCategory}
                  onChange={(e) => {
                    setBatchCategory(e.target.value);
                    setBatchSubCategory("");
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Sélectionner une catégorie existante --</option>
                  <optgroup label="Dépenses & Achats">
                    {categories.filter(c => c.type === "expense").map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Recettes & Ventes">
                    {categories.filter(c => c.type === "income").map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {batchCategory && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Sous-catégorie (facultatif) :
                  </label>
                  <select
                    value={batchSubCategory}
                    onChange={(e) => setBatchSubCategory(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Aucune sous-catégorie</option>
                    {(() => {
                      const currentCatObj = categories.find((c) => c.name.toLowerCase() === batchCategory.toLowerCase());
                      const subs = currentCatObj?.subCategories && currentCatObj.subCategories.length > 0
                        ? currentCatObj.subCategories
                        : (CATEGORY_SUBCATEGORIES_CONFIG[batchCategory as keyof typeof CATEGORY_SUBCATEGORIES_CONFIG] || []);
                      return subs.map((sc) => (
                        <option key={sc} value={sc}>
                          {sc}
                        </option>
                      ));
                    })()}
                  </select>
                </div>
              )}

              <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={batchRememberRule}
                  onChange={(e) => setBatchRememberRule(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 mt-0.5"
                />
                <span>Mémoriser automatiquement les règles de détection pour les prochains relevés</span>
              </label>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsBatchCategorizeOpen(false)}
                className="px-4 py-2 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={!batchCategory}
                onClick={handleBatchCategorizeSubmit}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
              >
                <Check size={14} />
                <span>Valider pour les {selectedTxIds.size} opérations</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
