import React, { useState, useMemo, useEffect } from "react";
import { Transaction } from "../types";
import { fmtE, fmtDate } from "../utils";
import { Sparkles, Check, ArrowRight, X, BookmarkCheck, CheckSquare, Square, Tag, Filter } from "lucide-react";

interface SimilarTransactionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  triggerTx: Transaction;
  targetCategory: string;
  targetSubCategory?: string;
  similarTxs: Transaction[];
  onConfirmBatch: (ids: string[], category: string, subCategory: string | undefined, rememberRule: boolean, pattern: string) => Promise<void>;
  onKeepSingleOnly: () => void;
  detectedPattern: string;
}

/**
 * Extrait intelligemment des mots-clés suggérés depuis le libellé et le tiers
 */
function extractSuggestedKeywords(label: string, supplier?: string, initialPattern?: string): string[] {
  const list: string[] = [];
  if (initialPattern && initialPattern.trim().length >= 2) {
    list.push(initialPattern.trim());
  }
  if (supplier && supplier.trim().length >= 2 && !list.some(s => s.toLowerCase() === supplier.trim().toLowerCase())) {
    list.push(supplier.trim());
  }

  const lower = (label || "").toLowerCase();
  const known = ["SPORTIGO", "Mollie", "Stichting Mollie", "GoCardless", "Enerfrance", "TotalEnergies", "Stripe", "URSSAF", "Tiime"];
  for (const k of known) {
    if (lower.includes(k.toLowerCase()) && !list.some(s => s.toLowerCase() === k.toLowerCase())) {
      list.push(k);
    }
  }

  const stopWords = new Set([
    "prelevement", "prélèvement", "virement", "carte", "cb", "facture", "periode", "période",
    "sepa", "ref", "frais", "commission", "pour", "avec", "dans", "chez", "october", "octobre",
    "september", "septembre", "august", "août", "juillet", "june", "juin", "mai", "avril", "mars", "fevrier", "janvier", "2026", "2025", "2024", "via", "par"
  ]);

  const words = (label || "")
    .replace(/[^\w\sÀ-ÿ]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !stopWords.has(w.toLowerCase()));

  for (const w of words) {
    if (!list.some((item) => item.toLowerCase() === w.toLowerCase())) {
      list.push(w);
    }
  }

  // Déduplication insensible à la casse et limitation
  const dedup: string[] = [];
  for (const item of list) {
    if (!dedup.some((d) => d.toLowerCase() === item.toLowerCase())) {
      dedup.push(item);
    }
    if (dedup.length >= 7) break;
  }
  return dedup;
}

export default function SimilarTransactionsModal({
  isOpen,
  onClose,
  triggerTx,
  targetCategory,
  targetSubCategory,
  similarTxs,
  onConfirmBatch,
  onKeepSingleOnly,
  detectedPattern,
}: SimilarTransactionsModalProps) {
  // Choix de la règle commune
  const [rememberRule, setRememberRule] = useState<boolean>(true);
  
  // Composition libre des mots-clés de la règle
  const [composedKeywords, setComposedKeywords] = useState<string>(detectedPattern || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Mots-clés suggérés
  const suggestedChips = useMemo(() => {
    return extractSuggestedKeywords(triggerTx.label, triggerTx.supplier, detectedPattern);
  }, [triggerTx.label, triggerTx.supplier, detectedPattern]);

  // Liste des mots-clés actifs sous forme de tableau
  const activeKeywords = useMemo(() => {
    return composedKeywords
      .split(/[,;|]+/)
      .map((k) => k.trim().toLowerCase())
      .filter((k) => k.length >= 2);
  }, [composedKeywords]);

  // Filtrage dynamique des opérations similaires selon les mots-clés composés
  const displayedTxs = useMemo(() => {
    if (activeKeywords.length === 0) return similarTxs;
    return similarTxs.filter((t) => {
      const txt = `${t.label || ""} ${t.supplier || ""}`.toLowerCase();
      return activeKeywords.some((k) => txt.includes(k));
    });
  }, [similarTxs, activeKeywords]);

  // Ensemble des IDs cochés
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set(similarTxs.map((t) => t.id)));

  // Réinitialiser les coches si les opérations correspondantes changent
  useEffect(() => {
    if (displayedTxs.length > 0) {
      setSelectedIds(new Set(displayedTxs.map((t) => t.id)));
    }
  }, [displayedTxs]);

  if (!isOpen || similarTxs.length === 0) return null;

  const isExp = triggerTx.amount < 0;
  const allDisplayedSelected = displayedTxs.length > 0 && displayedTxs.every((t) => selectedIds.has(t.id));

  // Bascule individuelle fiable d'une case à cocher
  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  // Bascule Tout cocher / Tout décocher
  function toggleSelectAll() {
    if (allDisplayedSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        displayedTxs.forEach((t) => next.delete(t.id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        displayedTxs.forEach((t) => next.add(t.id));
        return next;
      });
    }
  }

  // Clic sur un chip de suggestion pour composer les mots-clés
  function handleToggleChip(chip: string) {
    const chipLower = chip.toLowerCase();
    const currentList = composedKeywords
      .split(/[,;|]+/)
      .map((k) => k.trim())
      .filter(Boolean);

    const existsIndex = currentList.findIndex((k) => k.toLowerCase() === chipLower);
    if (existsIndex >= 0) {
      // Retirer le mot-clé
      currentList.splice(existsIndex, 1);
      setComposedKeywords(currentList.join(", "));
    } else {
      // Ajouter le mot-clé
      if (currentList.length === 0) {
        setComposedKeywords(chip);
      } else {
        setComposedKeywords(`${currentList.join(", ")}, ${chip}`);
      }
    }
  }

  // Total sélectionné
  const selectedCount = displayedTxs.filter((t) => selectedIds.has(t.id)).length;
  const selectedSum = displayedTxs
    .filter((t) => selectedIds.has(t.id))
    .reduce((sum, t) => sum + t.amount, 0);

  const totalAssignedCount = selectedCount + 1; // comprend l'opération de déclenchement

  async function handleBatchConfirm() {
    setIsSubmitting(true);
    try {
      const idsToAssign: string[] = [
        triggerTx.id,
        ...displayedTxs.filter((t) => selectedIds.has(t.id)).map((t) => t.id),
      ];
      const finalPattern = composedKeywords.trim() || detectedPattern || triggerTx.supplier || triggerTx.label;
      await onConfirmBatch(idsToAssign, targetCategory, targetSubCategory, rememberRule, finalPattern);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête de la modale */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-emerald-950/40">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Sparkles size={20} />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-900/60 px-2 py-0.5 rounded-full inline-block mb-0.5">
                  Détection intelligente de similarité
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Attribuer les {displayedTxs.length} autres {isExp ? "dépenses similaires" : "recettes similaires"} ?
                </h3>
              </div>
            </div>

            <button
              onClick={() => {
                onKeepSingleOnly();
                onClose();
              }}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Corps de la modale */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Opération venant d'être attribuée */}
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            Vous venez d'attribuer <strong className="text-slate-900 dark:text-white">« {triggerTx.label} »</strong> à la catégorie{" "}
            <span className="font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
              {targetCategory}
              {targetSubCategory && ` › ${targetSubCategory}`}
            </span>
            .
          </p>

          {/* COMPOSITION DES MOTS-CLÉS DE LA RÈGLE COMMUNE */}
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Tag size={14} className="text-emerald-600 dark:text-emerald-400" />
                Composer les mots-clés de la règle commune :
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                (Séparez par des virgules)
              </span>
            </div>

            {/* Champ de composition libre */}
            <div className="relative">
              <input
                type="text"
                value={composedKeywords}
                onChange={(e) => setComposedKeywords(e.target.value)}
                placeholder="Ex: SPORTIGO, Mollie, Stichting Mollie..."
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 pr-8"
              />
              {composedKeywords && (
                <button
                  type="button"
                  onClick={() => setComposedKeywords("")}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  title="Effacer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Chips de suggestions pour composer facilement */}
            {suggestedChips.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                  Cliquez pour ajouter ou retirer un terme :
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {suggestedChips.map((chip) => {
                    const isChipActive = activeKeywords.includes(chip.toLowerCase());
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleToggleChip(chip)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                          isChipActive
                            ? "bg-emerald-600 text-white shadow-xs"
                            : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-400"
                        }`}
                      >
                        <span>{isChipActive ? "✓" : "+"}</span>
                        <span>{chip}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Choix explicite du comportement de la règle */}
            <div className="space-y-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs select-none">
                <input
                  type="radio"
                  name="ruleChoice"
                  checked={rememberRule}
                  onChange={() => setRememberRule(true)}
                  className="mt-0.5 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">
                    Enregistrer comme règle commune permanente
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Toutes les opérations actuelles et futures contenant ces mots-clés seront classées directement dans « <strong>{targetCategory}{targetSubCategory ? ` › ${targetSubCategory}` : ""}</strong> ».
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer text-xs select-none">
                <input
                  type="radio"
                  name="ruleChoice"
                  checked={!rememberRule}
                  onChange={() => setRememberRule(false)}
                  className="mt-0.5 text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <div>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Attribution ponctuelle uniquement
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Attribue uniquement les opérations cochées ci-dessous sans enregistrer de règle automatique.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* En-tête de la liste des opérations avec bouton Tout cocher / Tout décocher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs pt-1">
            <p className="text-slate-700 dark:text-slate-300 font-semibold">
              Sélectionnez les opérations à attribuer ({displayedTxs.length} opération{displayedTxs.length > 1 ? "s" : ""}) :
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors cursor-pointer"
              >
                {allDisplayedSelected ? <CheckSquare size={14} className="text-emerald-600" /> : <Square size={14} />}
                <span>{allDisplayedSelected ? "Tout décocher" : `Tout cocher (${displayedTxs.length})`}</span>
              </button>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                {selectedCount}/{displayedTxs.length}
              </span>
            </div>
          </div>

          {/* LISTE DES OPÉRATIONS AVEC CASES À COCHER 100% FONCTIONNELLES */}
          <div className="max-h-56 overflow-y-auto space-y-1.5 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 bg-slate-50/70 dark:bg-slate-800/40">
            {displayedTxs.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500 dark:text-slate-400">
                Aucune opération ne correspond aux mots-clés saisis.
              </div>
            ) : (
              displayedTxs.map((st) => {
                const isChecked = selectedIds.has(st.id);
                return (
                  <label
                    key={st.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-xs transition-all cursor-pointer select-none ${
                      isChecked
                        ? "bg-white dark:bg-slate-850 border-emerald-400 dark:border-emerald-700 shadow-2xs"
                        : "bg-white/60 dark:bg-slate-900/60 border-slate-200/60 dark:border-slate-800 opacity-60 hover:opacity-90"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelect(st.id)}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-700 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium block">
                          {fmtDate(st.date)}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                          {st.label}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`font-bold shrink-0 text-xs tabular-nums ${
                        st.amount < 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {st.amount < 0 ? "" : "+"}
                      {fmtE(st.amount)}
                    </span>
                  </label>
                );
              })
            )}
          </div>

          {/* Résumé de sélection */}
          {selectedCount > 0 && (
            <div className="flex items-center justify-between text-xs px-2 text-slate-600 dark:text-slate-400">
              <span>
                {selectedCount} opération{selectedCount > 1 ? "s" : ""} cochée{selectedCount > 1 ? "s" : ""}
              </span>
              <span className="font-bold tabular-nums">
                Total sélectionné : <strong className="text-slate-900 dark:text-white">{fmtE(selectedSum)}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Boutons d'action en bas */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850/80 flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              onKeepSingleOnly();
              onClose();
            }}
            disabled={isSubmitting}
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            {isExp ? "Garder seulement cette dépense" : "Garder seulement cette recette"}
          </button>

          <button
            type="button"
            onClick={handleBatchConfirm}
            disabled={isSubmitting || (selectedCount === 0 && !triggerTx)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs sm:text-sm font-extrabold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Check size={16} />
            <span>
              {selectedCount > 0
                ? `Valider pour les ${totalAssignedCount} opérations`
                : "Valider uniquement cette dépense"}
            </span>
            <ArrowRight size={14} className="opacity-70" />
          </button>
        </div>
      </div>
    </div>
  );
}
