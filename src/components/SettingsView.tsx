import React, { useState } from "react";
import { useAppContext } from "../context/AppContext";
import { fmtE } from "../utils";
import TeamManagementSection from "./TeamManagementSection";
import {
  Building2,
  Users,
  FolderTree,
  BookmarkCheck,
  ShieldAlert,
  RotateCcw,
  Plus,
  Trash2,
  Check,
  Save,
  LogOut,
  FileSpreadsheet,
  FileText,
  User,
  ShieldCheck,
  CheckCircle2,
  Edit2,
  Eye,
  EyeOff,
  GitMerge,
  ChevronDown,
  ChevronUp,
  CornerDownRight,
  X,
} from "lucide-react";
import { StructureType } from "../types";
import { CATEGORY_SUBCATEGORIES_CONFIG } from "../data";

export default function SettingsView() {
  const {
    structures,
    activeStructureId,
    activeStructure,
    switchStructure,
    deleteStructure,
    setShowOnboardingModal,
    profile,
    updateProfile,
    categories,
    addCategory,
    deleteCategory,
    toggleCategoryDisabled,
    mergeCategories,
    addSubCategory,
    renameSubCategory,
    deleteSubCategory,
    mergeSubCategories,
    rules,
    addRule,
    deleteRule,
    resetToDemo,
    removeDemoTransactions,
    hasDemoData,
    hasRealData,
    clearAllData,
    exportExcel,
    exportCSV,
    exportClubReport,
    currentUser,
    logout,
    setShowAuthModal,
    currentRole,
    toast,
  } = useAppContext();

  // Active settings tab
  const [activeTab, setActiveTab] = useState<"structure" | "all_structures" | "team" | "categories" | "account">("structure");

  // Profile fields state
  const [nom, setNom] = useState(activeStructure.nom);
  const [type, setType] = useState<StructureType>(activeStructure.type);
  const [activite, setActivite] = useState(activeStructure.activite || "");
  const [siren, setSiren] = useState(activeStructure.siren || "");
  const [devise, setDevise] = useState(activeStructure.devise || "EUR");
  const [debutExercice, setDebutExercice] = useState(activeStructure.debutExercice || "01");
  const [soldeInitial, setSoldeInitial] = useState(activeStructure.soldeInitial);
  const [seuilCritique, setSeuilCritique] = useState(activeStructure.seuilCritique || 5000);
  const [alerteDepenseInhabituelle, setAlerteDepenseInhabituelle] = useState(
    activeStructure.alerteDepenseInhabituelle || 800
  );

  // New rule state
  const [rulePattern, setRulePattern] = useState("");
  const [ruleCategory, setRuleCategory] = useState(categories[0]?.name || "Achats et fonctionnement");
  const [ruleSubCategory, setRuleSubCategory] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // Category & subcategory management state
  const [expandedCatName, setExpandedCatName] = useState<string | null>(null);
  const [newSubInputs, setNewSubInputs] = useState<Record<string, string>>({});
  const [editingSub, setEditingSub] = useState<{ catName: string; oldSub: string; val: string } | null>(null);
  const [mergeModal, setMergeModal] = useState<{ sourceCat: string; targetCat: string } | null>(null);

  // Sync fields whenever profile or activeStructure updates from storage
  React.useEffect(() => {
    setNom(profile.nom || activeStructure.nom || "");
    setType(profile.type || activeStructure.type || "societe");
    setActivite(profile.activite || activeStructure.activite || "");
    setSiren(profile.siren || activeStructure.siren || "");
    devise && setDevise(profile.devise || activeStructure.devise || "EUR");
    debutExercice && setDebutExercice(profile.debutExercice || activeStructure.debutExercice || "01");
    setSoldeInitial(profile.soldeInitial ?? activeStructure.soldeInitial ?? 0);
    setSeuilCritique(profile.seuilCritique ?? activeStructure.seuilCritique ?? 5000);
    setAlerteDepenseInhabituelle(
      profile.alerteDepenseInhabituelle ?? activeStructure.alerteDepenseInhabituelle ?? 800
    );
  }, [profile, activeStructure]);

  const canManage = true;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateProfile({
        nom: nom.trim(),
        type,
        activite: activite.trim(),
        siren: siren.trim(),
        devise,
        debutExercice,
        soldeInitial: Number(soldeInitial) || 0,
        seuilCritique: Number(seuilCritique) || 0,
        alerteDepenseInhabituelle: Number(alerteDepenseInhabituelle) || 0,
      });
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rulePattern.trim() || !ruleCategory) return;
    await addRule(rulePattern.trim(), ruleCategory, ruleSubCategory || undefined);
    setRulePattern("");
    setRuleSubCategory("");
  };

  return (
    <div className="space-y-6">
      {/* Settings Navigation Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-2 overflow-x-auto pb-1">
        {[
          { id: "structure", label: `Ma Structure (${activeStructure.nom})`, icon: Building2 },
          { id: "all_structures", label: `Structures du groupe (${structures.length})`, icon: FolderTree },
          { id: "team", label: "Équipe & Rôles", icon: Users },
          { id: "categories", label: "Catégories & Règles", icon: BookmarkCheck },
          { id: "account", label: "Données & Compte", icon: User },
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-2 py-2.5 px-3.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Icon size={15} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. MA STRUCTURE (PARAMÈTRES STRUCTURE COURANTE) */}
      {activeTab === "structure" && (
        <form onSubmit={handleSaveProfile} className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Paramètres de la structure active
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Identité légale, devise et seuils d'alerte pour {activeStructure.nom}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Nom officiel de la structure
              </label>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                disabled={!canManage}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Type de structure
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                disabled={!canManage}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer disabled:opacity-60"
              >
                <option value="societe">Société commerciale (SAS, SARL, SA...)</option>
                <option value="association">Association (Loi 1901)</option>
                <option value="independant">Indépendant / Micro-entreprise / Libéral</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Activité / Secteur
              </label>
              <input
                type="text"
                value={activite}
                onChange={(e) => setActivite(e.target.value)}
                disabled={!canManage}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Numéro SIREN / RNA
              </label>
              <input
                type="text"
                value={siren}
                onChange={(e) => setSiren(e.target.value)}
                disabled={!canManage}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Solde bancaire initial (€)
              </label>
              <input
                type="number"
                value={soldeInitial}
                onChange={(e) => setSoldeInitial(parseFloat(e.target.value) || 0)}
                disabled={!canManage}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Seuil de trésorerie critique (€)
              </label>
              <input
                type="number"
                value={seuilCritique}
                onChange={(e) => setSeuilCritique(parseFloat(e.target.value) || 0)}
                disabled={!canManage}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {justSaved && (
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 animate-in fade-in duration-150">
                <Check size={15} />
                <span>Modifications enregistrées avec succès !</span>
              </span>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs shadow-xs transition-all cursor-pointer ${
                justSaved
                  ? "bg-emerald-600 text-white"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white"
              } disabled:opacity-50`}
            >
              {justSaved ? <Check size={15} /> : <Save size={15} />}
              <span>{isSaving ? "Enregistrement en cours..." : justSaved ? "Enregistré !" : "Enregistrer les modifications"}</span>
            </button>
          </div>
        </form>
      )}

      {/* 2. STRUCTURES DU GROUPE (MULTI-ENTREPRISES) */}
      {activeTab === "all_structures" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Gestion multi-structures
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Basculez entre vos entités ou ajoutez une nouvelle société, association ou holding
              </p>
            </div>
            <button
              onClick={() => setShowOnboardingModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Plus size={15} />
              <span>Créer une structure</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {structures.map((s) => {
              const isCurrent = s.id === activeStructureId;
              return (
                <div
                  key={s.id}
                  className={`p-5 rounded-2xl border transition-all ${
                    isCurrent
                      ? "border-indigo-600 dark:border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                          isCurrent ? "bg-indigo-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {s.nom.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {s.nom}
                          </h4>
                          {isCurrent && (
                            <span className="text-[10px] font-bold bg-indigo-600 text-white px-2 py-0.2 rounded-full">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {s.activite || "Activité non précisée"}
                        </p>
                      </div>
                    </div>

                    {!isCurrent && structures.length > 1 && (
                      <button
                        onClick={() => deleteStructure(s.id)}
                        title="Supprimer cette structure"
                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-lg cursor-pointer transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {s.members?.length || 1} membre{(s.members?.length || 1) > 1 ? "s" : ""}
                    </span>

                    {!isCurrent ? (
                      <button
                        onClick={() => switchStructure(s.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400 text-xs font-bold border border-slate-200 dark:border-slate-700 shadow-2xs transition-all cursor-pointer"
                      >
                        Activer cette structure
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <Check size={14} />
                        En cours d'utilisation
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. ÉQUIPE & RÔLES */}
      {activeTab === "team" && <TeamManagementSection />}

      {/* 4. CATÉGORIES & RÈGLES */}
      {activeTab === "categories" && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-8">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Grandes catégories officielles & Sous-catégories
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Les 14 catégories universelles structurent le tableau de bord. Développez une catégorie pour gérer ses sous-catégories, les renommer ou en ajouter sans impacter l'historique.
            </p>
          </div>

          {/* Categories Grid with Subcategories Accordion */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.map((c) => {
              const subs = c.subCategories || CATEGORY_SUBCATEGORIES_CONFIG[c.name as keyof typeof CATEGORY_SUBCATEGORIES_CONFIG] || [];
              const isExpanded = expandedCatName === c.name;
              const isDisabled = !!c.disabled;

              return (
                <div
                  key={c.id || c.name}
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    isDisabled
                      ? "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 opacity-60"
                      : isExpanded
                      ? "border-indigo-300 dark:border-indigo-800 bg-indigo-50/10 dark:bg-indigo-950/20 shadow-xs"
                      : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  {/* Category Header */}
                  <div className="p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 mt-1 shadow-2xs"
                        style={{ backgroundColor: c.color }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                            {c.name}
                          </h4>
                          {isDisabled && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                              Désactivée
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                          <span>
                            {c.type === "transfer"
                              ? "Hors résultat"
                              : c.type === "income"
                              ? "Recette"
                              : "Dépense"}
                          </span>
                          <span>•</span>
                          <span>{c.nature === "fixe" ? "Frais fixe" : "Frais variable"}</span>
                          <span>•</span>
                          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                            {subs.length} sous-catégorie{subs.length > 1 ? "s" : ""}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Category Action buttons */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleCategoryDisabled(c.id || c.name)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title={isDisabled ? "Réactiver la catégorie" : "Désactiver la catégorie"}
                      >
                        {isDisabled ? <EyeOff size={14} className="text-rose-500" /> : <Eye size={14} />}
                      </button>

                      <button
                        type="button"
                        onClick={() => setMergeModal({ sourceCat: c.name, targetCat: categories.find((x) => x.name !== c.name)?.name || "" })}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="Fusionner vers une autre catégorie"
                      >
                        <GitMerge size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedCatName(isExpanded ? null : c.name)}
                        className={`px-2 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                          isExpanded
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <span>{isExpanded ? "Fermer" : "Sous-catégories"}</span>
                        {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Subcategories Drawer */}
                  {isExpanded && (
                    <div className="p-4 pt-2 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 space-y-3">
                      {/* Subcategories Chips */}
                      <div className="flex flex-wrap gap-1.5">
                        {subs.map((sc, sIdx) => {
                          const isBeingRenamed = editingSub?.catName === c.name && editingSub?.oldSub === sc;

                          if (isBeingRenamed) {
                            return (
                              <div key={sIdx} className="flex items-center gap-1 bg-white dark:bg-slate-800 p-1 rounded-xl border border-indigo-400 shadow-2xs">
                                <input
                                  type="text"
                                  value={editingSub.val}
                                  onChange={(e) => setEditingSub({ ...editingSub, val: e.target.value })}
                                  className="px-2 py-0.5 text-xs text-slate-800 dark:text-white bg-transparent focus:outline-none w-32"
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    renameSubCategory(c.name, sc, editingSub.val);
                                    setEditingSub(null);
                                  }}
                                  className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-md cursor-pointer"
                                  title="Valider"
                                >
                                  <Check size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingSub(null)}
                                  className="p-1 text-slate-400 hover:bg-slate-100 rounded-md cursor-pointer"
                                  title="Annuler"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            );
                          }

                          return (
                            <span
                              key={sIdx}
                              className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-xl text-xs text-slate-700 dark:text-slate-300 font-medium group"
                            >
                              <span>{sc}</span>
                              <button
                                type="button"
                                onClick={() => setEditingSub({ catName: c.name, oldSub: sc, val: sc })}
                                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-indigo-600 transition-opacity p-0.5 cursor-pointer"
                                title="Renommer cette sous-catégorie"
                              >
                                <Edit2 size={10} />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteSubCategory(c.name, sc)}
                                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 transition-opacity p-0.5 cursor-pointer"
                                title="Supprimer cette sous-catégorie"
                              >
                                <X size={10} />
                              </button>
                            </span>
                          );
                        })}
                      </div>

                      {/* Add new subcategory input */}
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          placeholder="Nouvelle sous-catégorie..."
                          value={newSubInputs[c.name] || ""}
                          onChange={(e) =>
                            setNewSubInputs((prev) => ({ ...prev, [c.name]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const val = (newSubInputs[c.name] || "").trim();
                              if (val) {
                                addSubCategory(c.name, val);
                                setNewSubInputs((prev) => ({ ...prev, [c.name]: "" }));
                              }
                            }
                          }}
                          className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 flex-1 max-w-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = (newSubInputs[c.name] || "").trim();
                            if (val) {
                              addSubCategory(c.name, val);
                              setNewSubInputs((prev) => ({ ...prev, [c.name]: "" }));
                            }
                          }}
                          disabled={!newSubInputs[c.name]?.trim()}
                          className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs cursor-pointer shadow-2xs"
                        >
                          + Ajouter
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Merge Category Modal */}
          {mergeModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <GitMerge size={16} className="text-indigo-600" />
                    <span>Fusionner la catégorie « {mergeModal.sourceCat} »</span>
                  </h4>
                  <button
                    onClick={() => setMergeModal(null)}
                    className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Toutes les transactions passées et règles attribuées à <strong>« {mergeModal.sourceCat} »</strong> seront automatiquement transférées vers la catégorie sélectionnée ci-dessous :
                </p>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Catégorie de destination :
                  </label>
                  <select
                    value={mergeModal.targetCat}
                    onChange={(e) => setMergeModal({ ...mergeModal, targetCat: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-white"
                  >
                    {categories
                      .filter((c) => c.name !== mergeModal.sourceCat)
                      .map((c) => (
                        <option key={c.id || c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setMergeModal(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (mergeModal.targetCat) {
                        await mergeCategories(mergeModal.sourceCat, mergeModal.targetCat);
                        setMergeModal(null);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shadow-xs"
                  >
                    Confirmer la fusion
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Rules Section with Subcategory support */}
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Règles d'apprentissage automatique ({rules.length})
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Chaque règle permet d'affecter automatiquement les transactions à une catégorie et éventuellement à une sous-catégorie.
              </p>
            </div>

            {canManage && (
              <form onSubmit={handleAddRule} className="flex gap-2 flex-wrap items-center">
                <input
                  type="text"
                  placeholder="Mot-clé bancaire (ex: TotalEnergies, WeWork, Alan...)"
                  value={rulePattern}
                  onChange={(e) => setRulePattern(e.target.value)}
                  className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 flex-1 min-w-[200px]"
                />
                <select
                  value={ruleCategory}
                  onChange={(e) => {
                    setRuleCategory(e.target.value);
                    setRuleSubCategory("");
                  }}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer font-semibold"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={ruleSubCategory}
                  onChange={(e) => setRuleSubCategory(e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer font-medium"
                >
                  <option value="">(Facultatif) Sans sous-catégorie</option>
                  {(categories.find((c) => c.name === ruleCategory)?.subCategories || CATEGORY_SUBCATEGORIES_CONFIG[ruleCategory as keyof typeof CATEGORY_SUBCATEGORIES_CONFIG] || []).map((sc) => (
                    <option key={sc} value={sc}>
                      {sc}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer shadow-xs shrink-0"
                >
                  Ajouter la règle
                </button>
              </form>
            )}

            <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto pt-1">
              {rules.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">Aucune règle définie pour l'instant.</p>
              ) : (
                rules.map((r) => (
                  <span
                    key={r.id}
                    className="inline-flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 border border-slate-200/60 dark:border-slate-700"
                  >
                    <strong>{r.p}</strong> &rarr;{" "}
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">{r.c}</span>
                    {r.sc && (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        › {r.sc}
                      </span>
                    )}
                    {canManage && (
                      <button
                        onClick={() => deleteRule(r.id)}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer ml-1"
                        title="Supprimer cette règle"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. DONNÉES & COMPTE */}
      {activeTab === "account" && (
        <div className="space-y-6">
          {/* User Account Info */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Compte utilisateur
            </h3>
            {currentUser ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black text-sm flex items-center justify-center shadow-xs">
                    {currentUser.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {currentUser.name}
                    </div>
                    <div className="text-xs text-slate-400">{currentUser.email}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowAuthModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                  >
                    Changer de compte
                  </button>
                  <button
                    onClick={logout}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                  >
                    <LogOut size={14} />
                    <span>Déconnexion</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs cursor-pointer shadow-xs"
              >
                Se connecter
              </button>
            )}
          </div>

          {/* Exports & Backup */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Sauvegardes & Exports comptables
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Téléchargez l'intégralité des transactions et tableaux financiers de {activeStructure.nom}
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={exportExcel}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold hover:bg-emerald-100 cursor-pointer"
              >
                <FileSpreadsheet size={16} />
                <span>Exporter le classeur Excel (.xlsx)</span>
              </button>
              <button
                onClick={exportCSV}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
              >
                <FileText size={16} />
                <span>Exporter au format CSV (.csv)</span>
              </button>
            </div>
          </div>

          {/* Danger zone */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-rose-200 dark:border-rose-950 shadow-xs space-y-4">
            <h3 className="text-base font-extrabold text-rose-600 dark:text-rose-400">
              Zone de réinitialisation
            </h3>

            <div className="flex flex-wrap gap-3">
              {hasDemoData && (
                <button
                  onClick={removeDemoTransactions}
                  className="px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-xs font-bold cursor-pointer"
                >
                  Supprimer les données de démo (garder uniquement les relevés réels)
                </button>
              )}
              <button
                onClick={resetToDemo}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                Recharger le jeu de démonstration
              </button>
              <button
                onClick={clearAllData}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shadow-xs"
              >
                Effacer toutes les transactions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
