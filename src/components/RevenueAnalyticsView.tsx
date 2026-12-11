import React, { useState, useMemo } from "react";
import { useAppContext } from "../context/AppContext";
import { fmtE, fmtDate, fmtMonth, computeRevenueAnalytics } from "../utils";
import { OfferProduct, SaleType, Transaction } from "../types";
import {
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Plus,
  Filter,
  Layers,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  BarChart3,
  PieChart as PieIcon,
  Tag,
  ArrowRight,
  Edit2,
  Trash2,
  Power,
  Info,
  Calendar,
  X,
  Check,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import OfferPickerModal from "./OfferPickerModal";

export default function RevenueAnalyticsView() {
  const {
    txs,
    offers,
    addOffer,
    updateOffer,
    toggleOfferActive,
    deleteOffer,
    attachOfferToTx,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    taxViewMode,
    setTaxViewMode,
    metrics,
    setActiveView,
    toast,
  } = useAppContext();

  // Filtres
  const [periodFilter, setPeriodFilter] = useState<string>(selectedMonth || "all");
  const [subCategoryFilter, setSubCategoryFilter] = useState<string>("all");
  const [offerFilter, setOfferFilter] = useState<string>("all");
  const [saleTypeFilter, setSaleTypeFilter] = useState<string>("all");
  const [showStatsModal, setShowStatsModal] = useState<boolean>(false);

  // Modal d'offre pour une transaction
  const [selectedTxForOffer, setSelectedTxForOffer] = useState<Transaction | null>(null);

  // Modal création / édition d'offre
  const [isEditOfferModalOpen, setIsEditOfferModalOpen] = useState(false);
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("Ventes et prestations");
  const [formSubCategory, setFormSubCategory] = useState("Abonnements & SaaS");
  const [formPrice, setFormPrice] = useState<number>(69);
  const [formSaleType, setFormSaleType] = useState<SaleType>("abonnement");
  const [formDesc, setFormDesc] = useState("");

  const isHT = taxViewMode === "HT";

  // Filtrage des recettes
  const filteredTxs = useMemo(() => {
    return txs.filter((t) => {
      // Uniquement les encaissements réels (montant > 0, hors mouvements financiers / virements internes)
      if (t.amount <= 0) return false;
      const cat = (t.category || "").toLowerCase();
      if (cat.includes("mouvement") || cat.includes("financement") || cat.includes("trésorerie")) return false;

      // Période
      if (periodFilter !== "all" && !t.date.startsWith(periodFilter)) return false;

      // Sous-catégorie
      if (subCategoryFilter !== "all" && t.subCategory !== subCategoryFilter) return false;

      // Offre
      if (offerFilter !== "all") {
        if (!t.offerName || t.offerName !== offerFilter) return false;
      }

      // Type de vente
      if (saleTypeFilter !== "all") {
        if (t.saleType !== saleTypeFilter) return false;
      }

      return true;
    });
  }, [txs, periodFilter, subCategoryFilter, offerFilter, saleTypeFilter]);

  // Statistiques calculées avec utils
  const stats = useMemo(() => {
    return computeRevenueAnalytics(filteredTxs, offers, periodFilter);
  }, [filteredTxs, offers, periodFilter]);

  // Chiffre d'affaires par offre
  const revenueByOffer = useMemo(() => {
    const map: Record<string, { name: string; amount: number; count: number; subCategory?: string; saleType: SaleType }> = {};

    // Initialiser avec toutes les offres configurées
    offers.forEach((o) => {
      map[o.name] = {
        name: o.name,
        amount: 0,
        count: 0,
        subCategory: o.subCategory,
        saleType: o.saleType,
      };
    });

    // Agréger les montants des transactions
    filteredTxs.forEach((t) => {
      const key = t.offerName || "Recettes non assignées";
      if (!map[key]) {
        map[key] = {
          name: key,
          amount: 0,
          count: 0,
          subCategory: t.subCategory || "Autre",
          saleType: t.saleType || "ponctuelle",
        };
      }
      map[key].amount += t.amount;
      map[key].count += t.quantity || 1;
    });

    return Object.values(map)
      .filter((item) => item.amount > 0 || offers.some((o) => o.name === item.name))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredTxs, offers]);

  // Évolution mensuelle des recettes pour graphique
  const monthlyData = useMemo(() => {
    const map: Record<string, number> = {};
    const months = availableMonths.length > 0 ? availableMonths : ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"];

    months.forEach((m) => {
      map[m] = 0;
    });

    txs.forEach((t) => {
      if (t.amount > 0) {
        const cat = (t.category || "").toLowerCase();
        if (!cat.includes("mouvement") && !cat.includes("financement")) {
          const m = t.date.substring(0, 7);
          if (map[m] !== undefined) {
            map[m] += t.amount;
          }
        }
      }
    });

    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, amount]) => ({
        month: fmtMonth(month),
        rawMonth: month,
        amount: Math.round(amount),
      }));
  }, [txs, availableMonths]);

  // Données pour le camembert Recharts
  const pieColors = ["#10b981", "#3b82f6", "#8b5cf6", "#f59e0b", "#ec4899", "#14b8a6", "#64748b"];
  const pieData = useMemo(() => {
    return revenueByOffer
      .filter((o) => o.amount > 0)
      .slice(0, 6)
      .map((o) => ({
        name: o.name,
        value: Math.round(o.amount),
      }));
  }, [revenueByOffer]);

  function openCreateOffer() {
    setEditingOfferId(null);
    setFormName("");
    setFormCategory("Ventes et prestations");
    setFormSubCategory("Abonnements & SaaS");
    setFormPrice(69);
    setFormSaleType("abonnement");
    setFormDesc("");
    setIsEditOfferModalOpen(true);
  }

  function openEditOffer(offer: OfferProduct) {
    setEditingOfferId(offer.id);
    setFormName(offer.name);
    setFormCategory(offer.category || "Ventes et prestations");
    setFormSubCategory(offer.subCategory || "Abonnements & SaaS");
    setFormPrice(offer.defaultPrice || 0);
    setFormSaleType(offer.saleType);
    setFormDesc(offer.description || "");
    setIsEditOfferModalOpen(true);
  }

  async function handleSaveOffer() {
    if (!formName.trim()) return;
    if (editingOfferId) {
      await updateOffer(editingOfferId, {
        name: formName.trim(),
        category: formCategory,
        subCategory: formSubCategory,
        defaultPrice: formPrice,
        saleType: formSaleType,
        description: formDesc.trim(),
      });
    } else {
      await addOffer({
        name: formName.trim(),
        category: formCategory,
        subCategory: formSubCategory,
        defaultPrice: formPrice,
        saleType: formSaleType,
        active: true,
        description: formDesc.trim(),
        source: "manual",
      });
    }
    setIsEditOfferModalOpen(false);
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* En-tête de vue */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200/90 dark:border-slate-800 shadow-sm transition-colors">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-md shrink-0">
              <ShoppingBag size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Pilotage du chiffre d'affaires
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {offers.length} offres configurées
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                Analyse détaillée des recettes & Indicateurs sur les offres
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Sélecteur TTC / HT fluide */}
            <div className="relative flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setTaxViewMode("TTC")}
                className={`relative z-10 px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer rounded-lg ${
                  taxViewMode === "TTC" ? "text-slate-900 dark:text-white" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                TTC
              </button>
              <button
                type="button"
                onClick={() => setTaxViewMode("HT")}
                className={`relative z-10 px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer rounded-lg ${
                  taxViewMode === "HT" ? "text-slate-900 dark:text-white" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                HT
              </button>
              <div
                className={`absolute top-0.5 bottom-0.5 w-[calc(50%-2px)] rounded-lg bg-white dark:bg-slate-900 shadow-xs border border-slate-200/50 transition-all duration-200 ${
                  taxViewMode === "HT" ? "translate-x-[calc(100%+0px)]" : "translate-x-0"
                }`}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowStatsModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer"
            >
              <BarChart3 size={15} className="text-emerald-600" />
              <span>Indicateurs avancés</span>
            </button>

            <button
              type="button"
              onClick={openCreateOffer}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-extrabold shadow-sm transition-all cursor-pointer"
            >
              <Plus size={15} />
              <span>Nouvelle offre</span>
            </button>
          </div>
        </div>

        {/* Barre de filtres multi-critères */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Période */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Période
            </label>
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">Tout l'exercice 2026</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {fmtMonth(m)}
                </option>
              ))}
            </select>
          </div>

          {/* Sous-catégorie */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Sous-catégorie
            </label>
            <select
              value={subCategoryFilter}
              onChange={(e) => setSubCategoryFilter(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">Toutes les sous-catégories</option>
              <option value="Abonnements & SaaS">Abonnements & SaaS</option>
              <option value="Prestations ponctuelles & forfaits">Prestations & forfaits</option>
              <option value="Formations & coaching">Formations & coaching</option>
              <option value="Droits d'adhésion & cotisations membres">Droits d'adhésion</option>
              <option value="Vente de produits ou marchandises">Vente de produits</option>
              <option value="Billetterie & événements">Billetterie & événements</option>
            </select>
          </div>

          {/* Offre / Formule */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Offre / Formule
            </label>
            <select
              value={offerFilter}
              onChange={(e) => setOfferFilter(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">Toutes les offres</option>
              {offers.map((o) => (
                <option key={o.id} value={o.name}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>

          {/* Type de vente */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Type de vente
            </label>
            <select
              value={saleTypeFilter}
              onChange={(e) => setSaleTypeFilter(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">Tous les types</option>
              <option value="abonnement">Abonnement</option>
              <option value="ponctuelle">Vente ponctuelle</option>
              <option value="recurrente">Récurrente</option>
              <option value="renouvellement">Renouvellement</option>
              <option value="remboursement">Remboursement / Avoir</option>
            </select>
          </div>
        </div>
      </div>

      {/* Cartes d'indicateurs clés & qualifications simples */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Chiffre d'affaires */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Chiffre d'affaires {isHT ? "HT" : "TTC"}
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                stats.revenueStability === "stables"
                  ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                  : "bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
              }`}
            >
              {stats.revenueStability === "stables" ? "Recettes stables" : "Recettes variables"}
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums">
            {fmtE(stats.totalRevenue)}
          </div>
          <div className="mt-2 text-xs font-semibold flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            {stats.trend === "en_hausse" ? (
              <span className="text-emerald-600 flex items-center gap-0.5">
                <TrendingUp size={13} />
                +{Math.round(stats.trendPct)}%
              </span>
            ) : stats.trend === "en_baisse" ? (
              <span className="text-rose-600 flex items-center gap-0.5">
                <TrendingDown size={13} />
                {Math.round(stats.trendPct)}%
              </span>
            ) : (
              <span>Stable</span>
            )}
            <span>• Moyenne : {fmtE(stats.monthlyAvgRevenue)}/mois</span>
          </div>
        </div>

        {/* Volume de ventes & abonnements */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Ventes & Abonnements
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
              {stats.activeSubs} actifs
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
            {stats.salesCount} ventes
          </div>
          <div className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <span className="text-emerald-600 font-bold">+{stats.newSubs} nouveaux</span>
            <span>•</span>
            <span>{stats.renewedSubs} renouvelés</span>
            {stats.cancelledSubs > 0 && (
              <>
                <span>•</span>
                <span className="text-rose-500">{stats.cancelledSubs} arrêts</span>
              </>
            )}
          </div>
        </div>

        {/* Panier moyen & Médiane */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Panier moyen & Médiane
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                stats.priceHomogeneity === "homogenes"
                  ? "bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800"
                  : "bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
              }`}
            >
              {stats.priceHomogeneity === "homogenes" ? "Prix homogènes" : "Prix très dispersés"}
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
            {fmtE(stats.avgBasket)}
          </div>
          <div className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Médiane : <strong className="text-slate-800 dark:text-slate-200">{fmtE(stats.medianPrice)}</strong> • Min {fmtE(stats.minPrice)} / Max {fmtE(stats.maxPrice)}
          </div>
        </div>

        {/* Part CRM & Rapprochement */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Intégration Sportigo CRM
            </span>
            <button
              onClick={() => setActiveView("integrations")}
              className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer flex items-center gap-0.5"
            >
              <span>Gérer</span>
              <ChevronRight size={12} />
            </button>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums">
            {metrics.income > 0 ? Math.round((stats.totalRevenue / metrics.income) * 100) : 100}%
          </div>
          <div className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
            <span>Rapproché avec les relevés bancaires</span>
          </div>
        </div>
      </div>

      {/* Graphiques interactifs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Évolution mensuelle du CA */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Évolution mensuelle des recettes
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chiffre d'affaires encaissé mois par mois
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-1 rounded-xl">
              Tendance : {stats.trend === "en_hausse" ? "En hausse" : stats.trend === "en_baisse" ? "En baisse" : "Stable"}
            </span>
          </div>

          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${v / 1000}k€`} />
                <Tooltip
                  formatter={(val: any) => [`${fmtE(val)}`, "Recettes"]}
                  contentStyle={{ backgroundColor: "#0f172a", borderRadius: "12px", color: "#fff", fontSize: "12px" }}
                />
                <Bar dataKey="amount" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Répartition du CA par offre */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Répartition par formule / offre
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Part de chaque offre dans les recettes globales
            </p>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => [`${fmtE(val)}`, "CA"]}
                  contentStyle={{ backgroundColor: "#0f172a", borderRadius: "12px", color: "#fff", fontSize: "12px" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5 mt-2">
            {pieData.map((item, idx) => {
              const pct = stats.totalRevenue > 0 ? Math.round((item.value / stats.totalRevenue) * 100) : 0;
              return (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 truncate pr-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: pieColors[idx % pieColors.length] }} />
                    <span className="text-slate-700 dark:text-slate-300 truncate font-semibold">{item.name}</span>
                  </div>
                  <span className="font-extrabold text-slate-900 dark:text-white shrink-0 tabular-nums">
                    {pct}% ({fmtE(item.value)})
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tableau des offres et formules */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Catalogue des offres, formules et prestations
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gérez, modifiez et suivez le rendement de chacune de vos offres
            </p>
          </div>
          <button
            onClick={openCreateOffer}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>Ajouter une offre</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-bold">
                <th className="py-3 px-3">Offre / Formule</th>
                <th className="py-3 px-3">Sous-catégorie</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3 text-right">Prix indicatif</th>
                <th className="py-3 px-3 text-right">Ventes</th>
                <th className="py-3 px-3 text-right">CA Total</th>
                <th className="py-3 px-3 text-right">Part CA</th>
                <th className="py-3 px-3 text-center">Statut</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {offers.map((offer) => {
                const offerPerf = revenueByOffer.find((r) => r.name.toLowerCase() === offer.name.toLowerCase());
                const ca = offerPerf ? offerPerf.amount : 0;
                const sales = offerPerf ? offerPerf.count : 0;
                const sharePct = stats.totalRevenue > 0 ? Math.round((ca / stats.totalRevenue) * 100) : 0;

                return (
                  <tr key={offer.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900 dark:text-white">{offer.name}</div>
                      {offer.description && (
                        <div className="text-[11px] text-slate-400 truncate max-w-xs">{offer.description}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300 font-medium">
                      {offer.subCategory || "Non spécifiée"}
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md capitalize">
                        {offer.saleType}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                      {offer.defaultPrice ? fmtE(offer.defaultPrice) : "-"}
                    </td>
                    <td className="py-3 px-3 text-right font-bold tabular-nums text-slate-800 dark:text-slate-200">
                      {sales}
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {fmtE(ca)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold tabular-nums text-slate-600 dark:text-slate-400">
                      {sharePct}%
                    </td>
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => toggleOfferActive(offer.id)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                          offer.active
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {offer.active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditOffer(offer)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title="Modifier"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => deleteOffer(offer.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title="Supprimer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recettes récentes & Affectation rapide aux offres */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Recettes récentes & Rattachement aux offres
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chaque encaissement peut être associé à une offre ou formule sans modifier les catégories actuelles
            </p>
          </div>
          <button
            onClick={() => setActiveView("transactions")}
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Voir toutes les opérations</span>
            <ChevronRight size={14} />
          </button>
        </div>

        <div className="space-y-2">
          {filteredTxs.slice(0, 8).map((tx) => (
            <div
              key={tx.id}
              className="p-3 bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 pr-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 font-semibold">{fmtDate(tx.date)}</span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {tx.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tx.category || "Revenus"} › {tx.subCategory || "Ventes"}
                  </span>
                  {tx.crmSource === "sportigo" && (
                    <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950 px-1.5 py-0.2 rounded">
                      Sportigo CRM
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400 tabular-nums">
                  +{fmtE(tx.amount)}
                </span>

                {tx.offerName ? (
                  <button
                    onClick={() => setSelectedTxForOffer(tx)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-bold text-xs cursor-pointer hover:bg-emerald-100 transition-colors"
                  >
                    <Tag size={12} />
                    <span>{tx.offerName}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => setSelectedTxForOffer(tx)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:border-emerald-500 font-bold text-xs cursor-pointer transition-colors"
                  >
                    <Plus size={12} />
                    <span>Rattacher une offre</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal d'attribution de l'offre */}
      {selectedTxForOffer && (
        <OfferPickerModal
          isOpen={true}
          onClose={() => setSelectedTxForOffer(null)}
          transaction={selectedTxForOffer}
          onSelectOffer={(offerName, saleType, quantity, rememberRule) => {
            attachOfferToTx(selectedTxForOffer.id, offerName, saleType, quantity, rememberRule);
            setSelectedTxForOffer(null);
          }}
        />
      )}

      {/* Modal création / modification d'offre */}
      {isEditOfferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingOfferId ? "Modifier l'offre" : "Créer une nouvelle offre ou formule"}
              </h3>
              <button
                onClick={() => setIsEditOfferModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nom de l'offre / produit * :
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex: Abonnement Boxe & Fitness Illimité"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Sous-catégorie :
                  </label>
                  <select
                    value={formSubCategory}
                    onChange={(e) => setFormSubCategory(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Abonnements & SaaS">Abonnements & SaaS</option>
                    <option value="Prestations ponctuelles & forfaits">Prestations & forfaits</option>
                    <option value="Formations & coaching">Formations & coaching</option>
                    <option value="Droits d'adhésion & cotisations membres">Droits d'adhésion & cotisations</option>
                    <option value="Vente de produits ou marchandises">Vente de produits</option>
                    <option value="Billetterie & événements">Billetterie & événements</option>
                    <option value="Autres ventes d'exploitation">Autres ventes</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Type de vente :
                  </label>
                  <select
                    value={formSaleType}
                    onChange={(e) => setFormSaleType(e.target.value as SaleType)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="abonnement">Abonnement</option>
                    <option value="ponctuelle">Ponctuelle</option>
                    <option value="recurrente">Récurrente</option>
                    <option value="renouvellement">Renouvellement</option>
                    <option value="remboursement">Remboursement</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Prix public par défaut (€) :
                </label>
                <input
                  type="number"
                  value={formPrice}
                  onChange={(e) => setFormPrice(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold tabular-nums text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Description / Détails de la formule :
                </label>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Éléments inclus, conditions d'engagement ou public ciblé..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsEditOfferModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/50 rounded-xl cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSaveOffer}
                disabled={!formName.trim()}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-md cursor-pointer disabled:opacity-50"
              >
                {editingOfferId ? "Enregistrer les modifications" : "Créer l'offre"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal des indicateurs statistiques détaillés */}
      {showStatsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BarChart3 size={18} className="text-emerald-600" />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Indicateurs statistiques approfondis
                </h3>
              </div>
              <button
                onClick={() => setShowStatsModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200/70 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    Écart-type des prix
                  </span>
                  <span className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(stats.priceStdDev)}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Dispersion des tarifs vendus autour du panier moyen.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200/70 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    Coefficient de variation
                  </span>
                  <span className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {Math.round(stats.priceVarianceCoeff)}%
                  </span>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {stats.priceHomogeneity === "homogenes"
                      ? "Tarification concentrée et homogène."
                      : "Gamme très hétérogène (petits et gros forfaits)."}
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200/70 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    Écart-type du CA mensuel
                  </span>
                  <span className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(stats.monthlyRevenueStdDev)}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Variabilité de trésorerie observée d'un mois à l'autre.
                  </p>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200/70 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    Moyenne vs Médiane
                  </span>
                  <span className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {fmtE(stats.avgBasket)} / {fmtE(stats.medianPrice)}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-1">
                    50% des ventes se situent en dessous de {fmtE(stats.medianPrice)}.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 text-xs">
                <span className="font-extrabold text-emerald-900 dark:text-emerald-300 block mb-1">
                  Diagnostic synthétique :
                </span>
                <p className="text-emerald-800 dark:text-emerald-400 leading-relaxed">
                  Vos recettes sont qualifiées de <strong>« {stats.revenueStability === "stables" ? "Recettes stables" : "Recettes variables"} »</strong> et votre gamme de prix est <strong>« {stats.priceHomogeneity === "homogenes" ? "Prix homogènes" : "Prix très dispersés"} »</strong>. La récurrence des abonnements Sportigo SDD sécurise le socle incompressible de revenus chaque début de mois.
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850 flex justify-end">
              <button
                type="button"
                onClick={() => setShowStatsModal(false)}
                className="px-5 py-2 bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer"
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
