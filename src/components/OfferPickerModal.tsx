import React, { useState } from "react";
import { Transaction, OfferProduct, SaleType } from "../types";
import { fmtE, fmtDate } from "../utils";
import { useAppContext } from "../context/AppContext";
import { Sparkles, Check, X, Plus, Tag, ArrowRight, BookmarkCheck, ShoppingBag, ShieldCheck } from "lucide-react";

interface OfferPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction;
  suggestedOffer?: OfferProduct;
  suggestedSaleType?: SaleType;
  suggestedReason?: string;
  onSelectOffer: (offerName: string, saleType?: SaleType, quantity?: number, rememberRule?: boolean) => void;
  onSkip?: () => void;
}

export default function OfferPickerModal({
  isOpen,
  onClose,
  transaction,
  suggestedOffer,
  suggestedSaleType,
  suggestedReason,
  onSelectOffer,
  onSkip,
}: OfferPickerModalProps) {
  const { offers, addOffer } = useAppContext();
  const [selectedOfferName, setSelectedOfferName] = useState<string>(
    suggestedOffer?.name || transaction.offerName || ""
  );
  const [selectedSaleType, setSelectedSaleType] = useState<SaleType>(
    suggestedSaleType || transaction.saleType || suggestedOffer?.saleType || "ponctuelle"
  );
  const [quantity, setQuantity] = useState<number>(transaction.quantity || 1);
  const [rememberRule, setRememberRule] = useState<boolean>(true);

  // Mode création d'une nouvelle offre à la volée
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newOfferName, setNewOfferName] = useState("");
  const [newOfferSubCategory, setNewOfferSubCategory] = useState("Vente de services");
  const [newOfferPrice, setNewOfferPrice] = useState<number>(Math.abs(transaction.amount));
  const [newOfferSaleType, setNewOfferSaleType] = useState<SaleType>("ponctuelle");

  if (!isOpen) return null;

  async function handleCreateAndSelect() {
    if (!newOfferName.trim()) return;
    await addOffer({
      name: newOfferName.trim(),
      category: "Ventes et prestations",
      subCategory: newOfferSubCategory,
      defaultPrice: newOfferPrice,
      saleType: newOfferSaleType,
      active: true,
      source: "manual",
    });
    onSelectOffer(newOfferName.trim(), newOfferSaleType, quantity, rememberRule);
    onClose();
  }

  function handleConfirm() {
    if (!selectedOfferName.trim()) {
      if (onSkip) onSkip();
      onClose();
      return;
    }
    onSelectOffer(selectedOfferName.trim(), selectedSaleType, quantity, rememberRule);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-emerald-950/40">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <ShoppingBag size={20} />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-900/60 px-2 py-0.5 rounded-full inline-block mb-0.5">
                  Analyse des recettes
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  À quelle offre ou produit rattacher cette recette ?
                </h3>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Corps */}
        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Opération ciblée */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200/70 dark:border-slate-750 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                {fmtDate(transaction.date)} {transaction.supplier && `• ${transaction.supplier}`}
              </span>
              <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">
                {transaction.label}
              </span>
            </div>
            <div className="text-right shrink-0">
              <span className="text-sm sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                +{fmtE(transaction.amount)}
              </span>
              {transaction.subCategory && (
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                  {transaction.subCategory}
                </span>
              )}
            </div>
          </div>

          {/* Recommandation intelligente si disponible */}
          {suggestedOffer && (
            <div className="p-3 bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="text-xs truncate">
                  <span className="text-slate-600 dark:text-slate-400">Suggestion IA : </span>
                  <strong className="text-emerald-900 dark:text-white">{suggestedOffer.name}</strong>
                  {suggestedReason && (
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-1.5 block">
                      {suggestedReason}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedOfferName(suggestedOffer.name);
                  setSelectedSaleType(suggestedOffer.saleType);
                }}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shrink-0 cursor-pointer"
              >
                Choisir
              </button>
            </div>
          )}

          {/* Liste des offres existantes ou formulaire création */}
          {!isCreatingNew ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Choisir parmi les offres configurées ({offers.length}) :
                </label>
                <button
                  type="button"
                  onClick={() => setIsCreatingNew(true)}
                  className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} />
                  <span>Créer une offre</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto p-1">
                {offers.map((offer) => {
                  const isSelected = selectedOfferName.toLowerCase() === offer.name.toLowerCase();
                  return (
                    <button
                      key={offer.id}
                      type="button"
                      onClick={() => {
                        setSelectedOfferName(offer.name);
                        setSelectedSaleType(offer.saleType);
                      }}
                      className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 shadow-xs"
                          : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                            {offer.name}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-700">
                            {offer.saleType}
                          </span>
                        </div>
                        {offer.subCategory && (
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate block">
                            {offer.subCategory}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {offer.defaultPrice !== undefined && (
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                            {fmtE(offer.defaultPrice)}
                          </span>
                        )}
                        {isSelected && <Check size={16} className="text-emerald-600" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Paramètres de la vente : Type & Quantité */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Type de vente :
                  </label>
                  <select
                    value={selectedSaleType}
                    onChange={(e) => setSelectedSaleType(e.target.value as SaleType)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-white"
                  >
                    <option value="abonnement">Abonnement</option>
                    <option value="ponctuelle">Ponctuelle</option>
                    <option value="recurrente">Récurrente</option>
                    <option value="renouvellement">Renouvellement</option>
                    <option value="remboursement">Remboursement</option>
                    <option value="avoir">Avoir</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Quantité / Unités :
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Formulaire création rapide d'une nouvelle offre */
            <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  Nouvelle offre ou formule
                </span>
                <button
                  type="button"
                  onClick={() => setIsCreatingNew(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Annuler
                </button>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Nom de l'offre / produit * :
                </label>
                <input
                  type="text"
                  value={newOfferName}
                  onChange={(e) => setNewOfferName(e.target.value)}
                  placeholder="Ex: Pass 10 Séances, Pack Coaching, Formule VIP..."
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Sous-catégorie :
                  </label>
                  <select
                    value={newOfferSubCategory}
                    onChange={(e) => setNewOfferSubCategory(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="Abonnements & SaaS">Abonnements & SaaS</option>
                    <option value="Vente de services">Vente de services</option>
                    <option value="Prestations ponctuelles & forfaits">Prestations ponctuelles & forfaits</option>
                    <option value="Formations & coaching">Formations & coaching</option>
                    <option value="Droits d'adhésion & cotisations membres">Droits d'adhésion & cotisations</option>
                    <option value="Vente de produits ou marchandises">Vente de produits</option>
                    <option value="Billetterie & événements">Billetterie & événements</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Type de vente :
                  </label>
                  <select
                    value={newOfferSaleType}
                    onChange={(e) => setNewOfferSaleType(e.target.value as SaleType)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="abonnement">Abonnement</option>
                    <option value="ponctuelle">Ponctuelle</option>
                    <option value="recurrente">Récurrente</option>
                    <option value="renouvellement">Renouvellement</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Prix par défaut (€) :
                </label>
                <input
                  type="number"
                  value={newOfferPrice}
                  onChange={(e) => setNewOfferPrice(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold tabular-nums"
                />
              </div>

              <button
                type="button"
                onClick={handleCreateAndSelect}
                disabled={!newOfferName.trim()}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                Créer et rattacher
              </button>
            </div>
          )}

          {/* Mémoriser la règle automatique */}
          <label className="flex items-start gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 cursor-pointer text-xs select-none">
            <input
              type="checkbox"
              checked={rememberRule}
              onChange={(e) => setRememberRule(e.target.checked)}
              className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
            />
            <div>
              <span className="font-bold text-slate-900 dark:text-white">
                Mémoriser la règle pour les prochaines opérations similaires
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Classer automatiquement les prochaines recettes ayant le même libellé ou tiers dans cette offre.
              </p>
            </div>
          </label>
        </div>

        {/* Boutons d'action */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850/80 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (onSkip) onSkip();
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-800 hover:bg-slate-200/50 rounded-xl cursor-pointer"
          >
            Laisser vide
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold rounded-xl shadow-md transition-all cursor-pointer"
          >
            <Check size={16} />
            <span>Valider le rattachement</span>
          </button>
        </div>
      </div>
    </div>
  );
}
