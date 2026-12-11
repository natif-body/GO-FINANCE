import React, { useState, useMemo } from "react";
import { Category } from "../types";
import { MASTER_CATEGORIES, CATEGORY_SUBCATEGORIES_CONFIG } from "../data";
import { useAppContext } from "../context/AppContext";
import { Search, X, Check, Sparkles, ArrowRight, CornerDownRight, BookmarkCheck, ChevronDown, ChevronUp, Plus } from "lucide-react";

interface CategoryPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCategory: (categoryName: string, subCategoryName?: string, rememberRule?: boolean) => void;
  selectedCategory?: string;
  selectedSubCategory?: string;
  isExpense?: boolean;
  suggestedCategory?: string;
  suggestedSubCategory?: string;
  suggestedReason?: string;
  targetSupplier?: string;
  categories?: Category[];
}

export default function CategoryPickerModal({
  isOpen,
  onClose,
  onSelectCategory,
  selectedCategory,
  selectedSubCategory,
  suggestedCategory,
  suggestedSubCategory,
  suggestedReason,
  targetSupplier,
  categories: categoriesProp,
}: CategoryPickerModalProps) {
  const { categories: appCategories, addSubCategory } = useAppContext();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | "expense" | "income" | "transfer">("all");
  const [rememberRule, setRememberRule] = useState(true);
  const [expandedCat, setExpandedCat] = useState<string | null>(selectedCategory || null);
  const [addingSubForCat, setAddingSubForCat] = useState<string | null>(null);
  const [newSubInput, setNewSubInput] = useState("");

  const activeCategories = useMemo(() => {
    if (categoriesProp && categoriesProp.length > 0) return categoriesProp;
    if (appCategories && appCategories.length > 0) return appCategories;
    return MASTER_CATEGORIES;
  }, [categoriesProp, appCategories]);

  // Search filter across category names, subcategories, descriptions and examples
  const filteredCategories = useMemo(() => {
    let list = activeCategories;
    if (filterType !== "all") {
      list = list.filter((c) => c.type === filterType);
    }
    if (!search.trim()) return list;

    const q = search.toLowerCase();
    return list.filter((c) => {
      if (c.name.toLowerCase().includes(q)) return true;
      const subs = c.subCategories && c.subCategories.length > 0
        ? c.subCategories
        : CATEGORY_SUBCATEGORIES_CONFIG[c.name as keyof typeof CATEGORY_SUBCATEGORIES_CONFIG] || [];
      if (subs.some((sc) => sc.toLowerCase().includes(q))) return true;
      if (c.description && c.description.toLowerCase().includes(q)) return true;
      if (c.examples && c.examples.some((ex) => ex.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [activeCategories, search, filterType]);

  if (!isOpen) return null;

  const handleSelect = (catName: string, subCatName?: string) => {
    onSelectCategory(catName, subCatName, rememberRule);
    onClose();
  };

  const handleQuickCreateSub = async (catName: string) => {
    const clean = newSubInput.trim();
    if (!clean) return;
    await addSubCategory(catName, clean);
    setAddingSubForCat(null);
    setNewSubInput("");
    handleSelect(catName, clean);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Classification financière à deux niveaux
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Catégorie principale obligatoire • Sous-catégorie précise facultative
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Quick AI Suggestion banner if present */}
          {suggestedCategory && (
            <div className="mb-3 p-3 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl flex items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Sparkles size={14} />
                </div>
                <div className="text-xs truncate">
                  <span className="font-semibold text-emerald-900 dark:text-emerald-300">Recommandation IA : </span>
                  <strong className="text-emerald-950 dark:text-white font-bold">{suggestedCategory}</strong>
                  {suggestedSubCategory && (
                    <span className="text-emerald-800 dark:text-emerald-400 font-semibold ml-1">
                      › {suggestedSubCategory}
                    </span>
                  )}
                  {suggestedReason && (
                    <span className="text-emerald-700 dark:text-emerald-400/80 text-[11px] ml-2 hidden md:inline font-normal">
                      ({suggestedReason})
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSelect(suggestedCategory, suggestedSubCategory)}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <span>Appliquer</span>
                <Check size={13} />
              </button>
            </div>
          )}

          {/* Search bar & Type filter */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher par catégorie ou sous-catégorie (ex: Expert-comptable, Google Ads, Train, Salaires, Loyer...)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
                className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-xs"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Quick Type Filter */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-0.5 rounded-xl text-xs shrink-0 overflow-x-auto">
              <button
                type="button"
                onClick={() => setFilterType("all")}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  filterType === "all" ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                Toutes ({MASTER_CATEGORIES.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterType("expense")}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  filterType === "expense" ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                Dépenses (10)
              </button>
              <button
                type="button"
                onClick={() => setFilterType("income")}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  filterType === "income" ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                Recettes (3)
              </button>
              <button
                type="button"
                onClick={() => setFilterType("transfer")}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  filterType === "transfer" ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                Financement (1)
              </button>
            </div>
          </div>
        </div>

        {/* Content: 14 Categories Cards with Subcategories */}
        <div className="p-4 sm:p-6 overflow-y-auto max-h-[calc(90vh-210px)] space-y-3.5">
          {filteredCategories.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Aucune catégorie ne correspond à votre recherche.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilterType("all");
                }}
                className="mt-2 text-xs text-emerald-700 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
              >
                Réinitialiser la recherche
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCategories.map((cat, idx) => {
                const isSelected = selectedCategory === cat.name;
                const isSuggested = suggestedCategory === cat.name;
                const subs = cat.subCategories || CATEGORY_SUBCATEGORIES_CONFIG[cat.name as keyof typeof CATEGORY_SUBCATEGORIES_CONFIG] || [];
                const isExpanded = expandedCat === cat.name || search.trim().length > 0;

                // Highlight subcategories matching search
                const searchLower = search.trim().toLowerCase();

                return (
                  <div
                    key={cat.id || idx}
                    className={`rounded-2xl border transition-all text-left relative flex flex-col justify-between overflow-hidden ${
                      isSelected
                        ? "border-emerald-500/80 bg-emerald-50/20 dark:bg-emerald-950/20 shadow-sm ring-1 ring-emerald-500/50"
                        : isSuggested
                        ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/15"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div className="p-4">
                      {/* Top Row: Category title, dot, and Type badge */}
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
                            style={{ backgroundColor: cat.color || "#64748B" }}
                          />
                          <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                            {cat.name}
                          </h4>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {cat.type === "transfer" ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                              Hors résultat
                            </span>
                          ) : cat.type === "income" ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                              Recette
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                              Dépense
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                        {cat.description}
                      </p>

                      {/* Primary action: Assign main category only (no subcategory) */}
                      <div className="flex items-center gap-2 mb-3">
                        <button
                          type="button"
                          onClick={() => handleSelect(cat.name, undefined)}
                          className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            isSelected && !selectedSubCategory
                              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                              : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200"
                          }`}
                        >
                          <Check size={13} className={isSelected && !selectedSubCategory ? "opacity-100" : "opacity-0"} />
                          <span>Attribuer uniquement « {cat.name} »</span>
                        </button>

                        {subs.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setExpandedCat(expandedCat === cat.name ? null : cat.name)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 transition-colors cursor-pointer"
                            title={isExpanded ? "Replier les sous-catégories" : "Afficher les sous-catégories"}
                          >
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>
                        )}
                      </div>

                      {/* Subcategories list */}
                      {isExpanded && (
                        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800">
                          <div className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <CornerDownRight size={12} />
                              <span>Préciser une sous-catégorie :</span>
                            </span>
                            <span className="text-[10px] text-slate-400 font-normal">
                              {subs.length} disponible{subs.length > 1 ? "s" : ""}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1 mb-2">
                            {subs.map((sc, sIdx) => {
                              const isSubSelected = isSelected && selectedSubCategory === sc;
                              const isSubSuggested = isSuggested && suggestedSubCategory === sc;
                              const matchesSearch = searchLower && sc.toLowerCase().includes(searchLower);

                              return (
                                <button
                                  key={sIdx}
                                  type="button"
                                  onClick={() => handleSelect(cat.name, sc)}
                                  className={`text-xs py-1 px-2.5 rounded-lg font-medium transition-all cursor-pointer flex items-center gap-1.5 border text-left ${
                                    isSubSelected
                                      ? "bg-emerald-600 text-white border-emerald-600 font-bold shadow-xs"
                                      : isSubSuggested
                                      ? "bg-emerald-100/90 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700 font-bold"
                                      : matchesSearch
                                      ? "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700 font-bold"
                                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/60"
                                  }`}
                                >
                                  <span>{sc}</span>
                                  {isSubSelected && <Check size={12} className="shrink-0" />}
                                </button>
                              );
                            })}
                          </div>

                          {/* Quick add custom subcategory inline */}
                          <div className="pt-1">
                            {addingSubForCat === cat.name ? (
                              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 p-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 animate-in fade-in duration-150">
                                <input
                                  type="text"
                                  placeholder="Nom de la sous-catégorie..."
                                  value={newSubInput}
                                  onChange={(e) => setNewSubInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      handleQuickCreateSub(cat.name);
                                    } else if (e.key === "Escape") {
                                      setAddingSubForCat(null);
                                      setNewSubInput("");
                                    }
                                  }}
                                  autoFocus
                                  className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs flex-1 text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleQuickCreateSub(cat.name)}
                                  disabled={!newSubInput.trim()}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0"
                                >
                                  Créer & Choisir
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAddingSubForCat(null);
                                    setNewSubInput("");
                                  }}
                                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                                  title="Annuler"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setAddingSubForCat(cat.name);
                                  setNewSubInput("");
                                }}
                                className="text-[11px] text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 font-semibold hover:underline flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Plus size={12} />
                                <span>Ajouter une sous-catégorie personnalisée</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer with Remember Rule Checkbox */}
        <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <label className="flex items-center gap-2 cursor-pointer select-none text-slate-700 dark:text-slate-300 font-medium">
            <input
              type="checkbox"
              checked={rememberRule}
              onChange={(e) => setRememberRule(e.target.checked)}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-700 cursor-pointer"
            />
            <BookmarkCheck size={15} className="text-emerald-600 dark:text-emerald-400" />
            <span>
              Mémoriser la règle pour {targetSupplier ? `« ${targetSupplier} »` : "les futures opérations similaires"}
            </span>
          </label>

          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold rounded-xl transition-colors cursor-pointer self-end sm:self-auto"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}
