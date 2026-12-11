import React, { useState, useMemo } from "react";
import {
  TabularFileAnalysis,
  ColumnMapping,
  autoDetectColumnMapping,
  detectHeaderRow,
} from "../bankParserEngine";
import {
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  X,
  Layers,
  Calendar,
  FileText,
  DollarSign,
  User,
  Hash,
  Scale,
  Sparkles,
} from "lucide-react";

interface BankImportMappingModalProps {
  isOpen: boolean;
  analysis: TabularFileAnalysis | null;
  onClose: () => void;
  onConfirmImport: (analysis: TabularFileAnalysis, mapping: ColumnMapping) => void;
}

export default function BankImportMappingModal({
  isOpen,
  analysis,
  onClose,
  onConfirmImport,
}: BankImportMappingModalProps) {
  if (!isOpen || !analysis) return null;

  const [currentSheetIdx, setCurrentSheetIdx] = useState(analysis.selectedSheetIndex);
  const currentSheet = analysis.sheets[currentSheetIdx] || analysis.sheets[0];

  // Re-detect or maintain headers and mapping if sheet changes
  const { headerRowIndex, headers } = useMemo(() => {
    return detectHeaderRow(currentSheet.matrix);
  }, [currentSheet]);

  const sampleRows = useMemo(() => {
    return currentSheet.matrix.slice(headerRowIndex + 1, headerRowIndex + 21);
  }, [currentSheet, headerRowIndex]);

  const [mapping, setMapping] = useState<ColumnMapping>(() => ({
    ...analysis.mapping,
  }));

  // Estimated transaction count based on non-empty rows after header
  const estimatedTxCount = Math.max(0, currentSheet.matrix.length - headerRowIndex - 1);

  // Check validity
  const isDateValid = mapping.dateCol !== null && mapping.dateCol >= 0;
  const isLabelValid = mapping.labelCol !== null && mapping.labelCol >= 0;
  const isAmountValid =
    mapping.amountMode === "single"
      ? mapping.amountCol !== null && mapping.amountCol >= 0
      : mapping.debitCol !== null &&
        mapping.creditCol !== null &&
        mapping.debitCol >= 0 &&
        mapping.creditCol >= 0;

  const canImport = isDateValid && isLabelValid && isAmountValid;

  function handleSheetChange(newIdx: number) {
    setCurrentSheetIdx(newIdx);
    const newSheet = analysis!.sheets[newIdx];
    const { headers: newHeaders } = detectHeaderRow(newSheet.matrix);
    const newSamples = newSheet.matrix.slice(headerRowIndex + 1, headerRowIndex + 21);
    const newMapping = autoDetectColumnMapping(newHeaders, newSamples);
    setMapping(newMapping);
  }

  function handleConfirm() {
    if (!canImport) return;
    const updatedAnalysis: TabularFileAnalysis = {
      ...analysis!,
      selectedSheetIndex: currentSheetIdx,
      headerRowIndex,
      headers,
      sampleRows,
      totalDataRows: estimatedTxCount,
      mapping,
    };
    onConfirmImport(updatedAnalysis, mapping);
  }

  // Column option helper
  const columnOptions = headers.map((h, i) => ({
    index: i,
    label: `${h} (Col. ${i + 1})`,
  }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 w-full max-w-5xl my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 bg-linear-to-r from-slate-50 via-white to-indigo-50/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">
                  Vérification des colonnes avant import
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Sparkles className="w-3 h-3" /> Détection IA
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Nous avons détecté <strong className="text-slate-800 font-semibold">{estimatedTxCount.toLocaleString("fr-FR")} transactions</strong> dans{" "}
                <span className="font-mono text-slate-700">{analysis.fileName}</span>. Vérifiez la structure ci-dessous.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            title="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Multi-sheet selector (if multiple sheets) */}
        {analysis.sheets.length > 1 && (
          <div className="px-6 py-2.5 bg-amber-50/70 border-b border-amber-200/60 flex items-center justify-between text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-amber-900 font-medium">
              <Layers className="w-4 h-4 text-amber-700" />
              <span>Plusieurs feuilles détectées dans ce classeur :</span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={currentSheetIdx}
                onChange={(e) => handleSheetChange(Number(e.target.value))}
                className="bg-white border border-amber-300 rounded-lg px-3 py-1 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              >
                {analysis.sheets.map((s, idx) => (
                  <option key={idx} value={idx}>
                    {s.name} ({s.rowCount} lignes)
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Content body with column mapping controllers */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Mapping Controls Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Correspondance des colonnes essentielles
              </h4>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Format des montants :</span>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setMapping((m) => ({ ...m, amountMode: "single" }))}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      mapping.amountMode === "single"
                        ? "bg-white text-slate-900 shadow-xs font-semibold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    1 colonne (Montant signé)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapping((m) => ({ ...m, amountMode: "debit_credit" }))}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      mapping.amountMode === "debit_credit"
                        ? "bg-white text-slate-900 shadow-xs font-semibold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    2 colonnes (Débit / Crédit)
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* Date Column */}
              <div
                className={`p-3.5 rounded-xl border transition-all ${
                  isDateValid
                    ? "bg-blue-50/40 border-blue-200"
                    : "bg-rose-50/40 border-rose-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    Date de l'opération *
                  </label>
                  {isDateValid ? (
                    <span className="text-[10px] font-semibold text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded-md">
                      Détectée
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-rose-700 bg-rose-100/70 px-1.5 py-0.5 rounded-md">
                      Requis
                    </span>
                  )}
                </div>
                <select
                  value={mapping.dateCol !== null ? mapping.dateCol : ""}
                  onChange={(e) =>
                    setMapping((m) => ({
                      ...m,
                      dateCol: e.target.value === "" ? null : Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  <option value="">-- Choisir la colonne date --</option>
                  {columnOptions.map((opt) => (
                    <option key={opt.index} value={opt.index}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Libellé Column */}
              <div
                className={`p-3.5 rounded-xl border transition-all ${
                  isLabelValid
                    ? "bg-purple-50/40 border-purple-200"
                    : "bg-rose-50/40 border-rose-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-purple-600" />
                    Libellé bancaire *
                  </label>
                  {isLabelValid ? (
                    <span className="text-[10px] font-semibold text-purple-700 bg-purple-100/70 px-1.5 py-0.5 rounded-md">
                      Détecté
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-rose-700 bg-rose-100/70 px-1.5 py-0.5 rounded-md">
                      Requis
                    </span>
                  )}
                </div>
                <select
                  value={mapping.labelCol !== null ? mapping.labelCol : ""}
                  onChange={(e) =>
                    setMapping((m) => ({
                      ...m,
                      labelCol: e.target.value === "" ? null : Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                >
                  <option value="">-- Choisir la colonne libellé --</option>
                  {columnOptions.map((opt) => (
                    <option key={opt.index} value={opt.index}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Amount Mode Single */}
              {mapping.amountMode === "single" ? (
                <div
                  className={`p-3.5 rounded-xl border transition-all ${
                    isAmountValid
                      ? "bg-emerald-50/40 border-emerald-200"
                      : "bg-rose-50/40 border-rose-300"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                      Montant (+ / -) *
                    </label>
                    {isAmountValid ? (
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/70 px-1.5 py-0.5 rounded-md">
                        Détecté
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-rose-700 bg-rose-100/70 px-1.5 py-0.5 rounded-md">
                        Requis
                      </span>
                    )}
                  </div>
                  <select
                    value={mapping.amountCol !== null ? mapping.amountCol : ""}
                    onChange={(e) =>
                      setMapping((m) => ({
                        ...m,
                        amountCol: e.target.value === "" ? null : Number(e.target.value),
                      }))
                    }
                    className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  >
                    <option value="">-- Choisir la colonne montant --</option>
                    {columnOptions.map((opt) => (
                      <option key={opt.index} value={opt.index}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  {/* Débit Column */}
                  <div
                    className={`p-3.5 rounded-xl border transition-all ${
                      mapping.debitCol !== null
                        ? "bg-rose-50/40 border-rose-200"
                        : "bg-rose-50/40 border-rose-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-rose-600" />
                        Débit (Dépenses) *
                      </label>
                      {mapping.debitCol !== null && (
                        <span className="text-[10px] font-semibold text-rose-700 bg-rose-100/70 px-1.5 py-0.5 rounded-md">
                          Détecté
                        </span>
                      )}
                    </div>
                    <select
                      value={mapping.debitCol !== null ? mapping.debitCol : ""}
                      onChange={(e) =>
                        setMapping((m) => ({
                          ...m,
                          debitCol: e.target.value === "" ? null : Number(e.target.value),
                        }))
                      }
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                    >
                      <option value="">-- Colonne Débit --</option>
                      {columnOptions.map((opt) => (
                        <option key={opt.index} value={opt.index}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Crédit Column */}
                  <div
                    className={`p-3.5 rounded-xl border transition-all ${
                      mapping.creditCol !== null
                        ? "bg-emerald-50/40 border-emerald-200"
                        : "bg-rose-50/40 border-rose-300"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                        Crédit (Recettes) *
                      </label>
                      {mapping.creditCol !== null && (
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/70 px-1.5 py-0.5 rounded-md">
                          Détecté
                        </span>
                      )}
                    </div>
                    <select
                      value={mapping.creditCol !== null ? mapping.creditCol : ""}
                      onChange={(e) =>
                        setMapping((m) => ({
                          ...m,
                          creditCol: e.target.value === "" ? null : Number(e.target.value),
                        }))
                      }
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    >
                      <option value="">-- Colonne Crédit --</option>
                      {columnOptions.map((opt) => (
                        <option key={opt.index} value={opt.index}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {/* Beneficiary / Emitter (Optional) */}
              <div className="p-3.5 rounded-xl border bg-slate-50/60 border-slate-200">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    Bénéficiaire / Émetteur
                  </label>
                  <span className="text-[10px] font-medium text-slate-500">Optionnel</span>
                </div>
                <select
                  value={mapping.beneficiaryCol !== null ? mapping.beneficiaryCol : ""}
                  onChange={(e) =>
                    setMapping((m) => ({
                      ...m,
                      beneficiaryCol: e.target.value === "" ? null : Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="">-- Aucun / Inclus dans libellé --</option>
                  {columnOptions.map((opt) => (
                    <option key={opt.index} value={opt.index}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Reference / ID (Optional) */}
              <div className="p-3.5 rounded-xl border bg-slate-50/60 border-slate-200">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5 text-slate-500" />
                    Référence / No opération
                  </label>
                  <span className="text-[10px] font-medium text-slate-500">Optionnel</span>
                </div>
                <select
                  value={mapping.refCol !== null ? mapping.refCol : ""}
                  onChange={(e) =>
                    setMapping((m) => ({
                      ...m,
                      refCol: e.target.value === "" ? null : Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="">-- Aucune référence --</option>
                  {columnOptions.map((opt) => (
                    <option key={opt.index} value={opt.index}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Solde (Optional) */}
              <div className="p-3.5 rounded-xl border bg-slate-50/60 border-slate-200">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-slate-500" />
                    Solde du compte
                  </label>
                  <span className="text-[10px] font-medium text-slate-500">Optionnel</span>
                </div>
                <select
                  value={mapping.balanceCol !== null ? mapping.balanceCol : ""}
                  onChange={(e) =>
                    setMapping((m) => ({
                      ...m,
                      balanceCol: e.target.value === "" ? null : Number(e.target.value),
                    }))
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  <option value="">-- Aucun --</option>
                  {columnOptions.map((opt) => (
                    <option key={opt.index} value={opt.index}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Preview Table of 10-20 Rows with Dynamic Visual Highlighting */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Aperçu des 20 premières lignes du fichier
              </span>
              <span className="text-xs text-slate-400">
                En-tête détecté à la ligne {headerRowIndex + 1}
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs bg-white">
              <div className="overflow-x-auto max-h-[320px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 z-10">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold text-slate-400 text-[11px] w-12 text-center border-r border-slate-200">
                        #
                      </th>
                      {headers.map((h, i) => {
                        const isDate = i === mapping.dateCol;
                        const isLabel = i === mapping.labelCol;
                        const isAmount = i === mapping.amountCol;
                        const isDebit = i === mapping.debitCol;
                        const isCredit = i === mapping.creditCol;
                        const isBenef = i === mapping.beneficiaryCol;

                        let badgeColor = "bg-slate-100 text-slate-600 border-slate-200";
                        let badgeLabel = "";

                        if (isDate) {
                          badgeColor = "bg-blue-100 text-blue-800 border-blue-200";
                          badgeLabel = "Date";
                        } else if (isLabel) {
                          badgeColor = "bg-purple-100 text-purple-800 border-purple-200";
                          badgeLabel = "Libellé";
                        } else if (isAmount) {
                          badgeColor = "bg-emerald-100 text-emerald-800 border-emerald-200";
                          badgeLabel = "Montant";
                        } else if (isDebit) {
                          badgeColor = "bg-rose-100 text-rose-800 border-rose-200";
                          badgeLabel = "Débit";
                        } else if (isCredit) {
                          badgeColor = "bg-emerald-100 text-emerald-800 border-emerald-200";
                          badgeLabel = "Crédit";
                        } else if (isBenef) {
                          badgeColor = "bg-amber-100 text-amber-800 border-amber-200";
                          badgeLabel = "Tiers";
                        }

                        return (
                          <th
                            key={i}
                            className={`py-2.5 px-3 font-semibold whitespace-nowrap transition-colors border-r border-slate-100 ${
                              isDate
                                ? "bg-blue-50/80 text-blue-900 font-bold"
                                : isLabel
                                ? "bg-purple-50/80 text-purple-900 font-bold"
                                : isAmount
                                ? "bg-emerald-50/80 text-emerald-900 font-bold"
                                : isDebit
                                ? "bg-rose-50/80 text-rose-900 font-bold"
                                : isCredit
                                ? "bg-emerald-50/80 text-emerald-900 font-bold"
                                : "text-slate-700"
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <span>{h}</span>
                              {badgeLabel && (
                                <span
                                  className={`text-[9px] px-1.5 py-0.2 rounded-sm border uppercase font-bold tracking-wider ${badgeColor}`}
                                >
                                  {badgeLabel}
                                </span>
                              )}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {sampleRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={headers.length + 1}
                          className="py-6 text-center text-slate-400 italic font-sans"
                        >
                          Aucune ligne de transaction visible après l'en-tête
                        </td>
                      </tr>
                    ) : (
                      sampleRows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2 px-3 text-slate-400 text-[11px] text-center bg-slate-50/50 border-r border-slate-100">
                            {rIdx + 1}
                          </td>
                          {headers.map((_, cIdx) => {
                            const val = row[cIdx] || "";
                            const isDate = cIdx === mapping.dateCol;
                            const isLabel = cIdx === mapping.labelCol;
                            const isAmount = cIdx === mapping.amountCol;
                            const isDebit = cIdx === mapping.debitCol;
                            const isCredit = cIdx === mapping.creditCol;

                            return (
                              <td
                                key={cIdx}
                                className={`py-2 px-3 max-w-[240px] truncate border-r border-slate-100 text-xs ${
                                  isDate
                                    ? "bg-blue-50/30 text-blue-950 font-semibold"
                                    : isLabel
                                    ? "bg-purple-50/30 text-purple-950 font-medium font-sans"
                                    : isAmount
                                    ? "bg-emerald-50/30 text-emerald-950 font-bold"
                                    : isDebit
                                    ? "bg-rose-50/30 text-rose-950 font-bold"
                                    : isCredit
                                    ? "bg-emerald-50/30 text-emerald-950 font-bold"
                                    : "text-slate-600"
                                }`}
                                title={val}
                              >
                                {val}
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Footer with validation status and submit button */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            {canImport ? (
              <div className="flex items-center gap-1.5 text-emerald-700 font-medium bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  Colonnes validées : {estimatedTxCount.toLocaleString("fr-FR")} opérations prêtes à être analysées et classées
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-rose-700 font-medium bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>
                  Veuillez spécifier obligatoirement : Date, Libellé et Montant (ou Débit/Crédit) avant d'importer.
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors shadow-xs"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={!canImport}
              onClick={handleConfirm}
              className={`inline-flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-xl shadow-xs transition-all ${
                canImport
                  ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200 cursor-pointer"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300"
              }`}
            >
              <span>Importer {estimatedTxCount.toLocaleString("fr-FR")} transactions</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
