import React from "react";
import { BankAccountSummary, BankStatement } from "../types";
import { fmtE, fmtDate, fmtDateFull } from "../utils";
import {
  X,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Building2,
  Calendar,
  FileText,
  Calculator,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  CreditCard,
  HelpCircle,
} from "lucide-react";

interface BankReconciliationModalProps {
  isOpen: boolean;
  onClose: () => void;
  bankAccounts: BankAccountSummary[];
  officialTreasury: number;
  officialDateLabel: string;
  totalDiscrepancy: number;
  hasOfficialStatement: boolean;
  bankStatements: BankStatement[];
  onGoToImport?: () => void;
}

export default function BankReconciliationModal({
  isOpen,
  onClose,
  bankAccounts,
  officialTreasury,
  officialDateLabel,
  totalDiscrepancy,
  hasOfficialStatement,
  bankStatements,
  onGoToImport,
}: BankReconciliationModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-850">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-200/50 dark:border-indigo-800/50">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                Rapprochement bancaire certifié
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Vérité des relevés bancaires & contrôle des écritures
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {/* Main Consolidated Truth Banner */}
          <div className="bg-gradient-to-br from-indigo-50 via-white to-slate-50 dark:from-slate-850 dark:via-slate-900 dark:to-slate-850 p-5 rounded-2xl border border-indigo-100 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
                  Solde bancaire officiel consolidé
                </span>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1 tabular-nums">
                  {fmtE(officialTreasury)}
                </div>
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                  <Calendar size={13} className="text-indigo-500 shrink-0" />
                  <span>Solde au {officialDateLabel}</span>
                </div>
              </div>

              {totalDiscrepancy !== 0 && Math.abs(totalDiscrepancy) > 0.05 ? (
                <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 p-3 rounded-xl max-w-xs self-start sm:self-auto">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-400">
                    <AlertTriangle size={15} className="shrink-0" />
                    <span>Écart constaté : {fmtE(Math.abs(totalDiscrepancy))}</span>
                  </div>
                  <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 mt-1 leading-snug">
                    Le solde inscrit sur vos relevés est scrupuleusement conservé comme référence absolue.
                  </p>
                </div>
              ) : (
                <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 p-3 rounded-xl self-start sm:self-auto flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 size={16} className="shrink-0" />
                  <span>Rapprochement parfait (100 % aligné)</span>
                </div>
              )}
            </div>
          </div>

          {/* Individual Bank Accounts Breakdown */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Détail par compte bancaire ({bankAccounts.length})
              </h4>
              <span className="text-[11px] text-slate-400">
                Vérité basée sur les relevés
              </span>
            </div>

            {bankAccounts.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6">
                <Building2 size={28} className="mx-auto text-slate-400 mb-2" />
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Aucun relevé bancaire PDF importé pour le moment
                </p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                  Déposez un relevé bancaire PDF pour certifier vos soldes d'ouverture et de clôture officiels.
                </p>
                {onGoToImport && (
                  <button
                    onClick={() => {
                      onClose();
                      onGoToImport();
                    }}
                    className="mt-3.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                  >
                    <span>Importer un relevé bancaire</span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>
            ) : (
              bankAccounts.map((acc, idx) => {
                const isAccReconciled = acc.reconciled;
                const hasPostTxs = acc.postStatementTxsCount > 0;

                return (
                  <div
                    key={acc.id || idx}
                    className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4"
                  >
                    {/* Account Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-xs shrink-0">
                          <CreditCard size={15} />
                        </div>
                        <div>
                          <h5 className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {acc.accountName}
                          </h5>
                          <span className="text-[11px] text-slate-400">
                            {acc.accountIban || acc.accountNumber || "Compte certifié"} · Fichier source : {acc.latestStatementFileName}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-lg font-black text-slate-900 dark:text-white tabular-nums block">
                          {fmtE(acc.latestClosingBalance)}
                        </span>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block">
                          Solde au {acc.latestClosingDateLabel}
                        </span>
                      </div>
                    </div>

                    {/* Mathematical Reconciliation Formula */}
                    <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-xl space-y-2 border border-slate-100 dark:border-slate-800">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Calculator size={13} />
                        <span>Formule de rapprochement bancaire</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                        <div>
                          <span className="text-[10px] text-slate-400 block">1. Solde d'ouverture</span>
                          <span className="font-extrabold text-slate-800 dark:text-slate-200 tabular-nums">
                            {fmtE(acc.openingBalance)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block">+ Encaissements</span>
                          <span className="font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            +{fmtE(acc.totalCredits || Math.max(0, acc.transactionsSum))}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-600 dark:text-slate-400 block">- Décaissements</span>
                          <span className="font-extrabold text-slate-700 dark:text-slate-300 tabular-nums">
                            -{fmtE(acc.totalDebits || Math.abs(Math.min(0, acc.transactionsSum)))}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 block">= Solde calculé</span>
                          <span className="font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                            {fmtE(acc.calculatedBalance)}
                          </span>
                        </div>
                      </div>

                      {/* Reconciliation result pill */}
                      <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-600 dark:text-slate-400">
                          Solde officiel inscrit sur le relevé :
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-slate-900 dark:text-white tabular-nums">
                            {fmtE(acc.latestClosingBalance)}
                          </span>
                          {isAccReconciled ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                              <CheckCircle2 size={11} />
                              <span>Conforme</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                              <AlertTriangle size={11} />
                              <span>Écart : {fmtE(acc.discrepancy)}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Post-statement transactions note if applicable */}
                    {hasPostTxs && (
                      <div className="text-[11px] bg-indigo-50/50 dark:bg-indigo-950/30 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/40 text-slate-600 dark:text-slate-400 flex items-center justify-between">
                        <span>
                          <strong>{acc.postStatementTxsCount} opération(s)</strong> passée(s) après le {acc.latestClosingDateLabel} ({fmtE(acc.postStatementTxsSum)})
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          Solde estimé actuel : {fmtE(acc.currentEstimatedBalance)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Diagnostic & Accounting explanations */}
          <div className="bg-slate-50 dark:bg-slate-850/50 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
            <h5 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <HelpCircle size={14} className="text-indigo-600 dark:text-indigo-400" />
              <span>Principes de conformité bancaire appliqués :</span>
            </h5>
            <ul className="list-disc list-inside space-y-1 text-[11px] leading-relaxed">
              <li>Le solde de clôture certifié sur le dernier relevé officiel prévaut toujours sur les écritures comptables.</li>
              <li>Aucun relevé ni écriture n'est comptabilisé en double lors des réimports successifs.</li>
              <li>En cas d'écart, l'application conserve la réalité du relevé bancaire et isole l'écart pour faciliter l'audit comptable.</li>
            </ul>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/50 dark:bg-slate-850">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
