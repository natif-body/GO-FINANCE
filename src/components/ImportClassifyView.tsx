import React, { useState, useRef, useMemo } from "react";
import { useAppContext } from "../context/AppContext";
import {
  parseCSV,
  parseExcel,
  parsePdfToText,
  parsePdfStatementText,
  isLikelyBankStatement,
  isLikelyBalanceSheet,
  detectDocumentTypeDetailed,
  extractIncomeStatementFromText,
  parseFecContent,
  readTextFileSmart,
} from "../parsers";
import {
  analyzeTabularFile,
  buildTransactionsFromAnalysis,
  categorizeBatchFast,
  TabularFileAnalysis,
  ColumnMapping,
  CategorizedImportResult,
} from "../bankParserEngine";
import {
  fmtE,
  fmtDate,
  extractSupplier,
  uid,
  getAISuggestion,
  findSimilarTransactions,
  detectBestRulePattern,
  cleanTxLabelForMatching,
  buildTxDedupKey,
} from "../utils";
import {
  Upload,
  FileText,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  ArrowRight,
  BookmarkPlus,
  RefreshCw,
  FolderArchive,
  Layers,
  History,
  Check,
  Trash2,
  ChevronRight,
  ChevronDown,
  Grid,
  ShieldCheck,
  CopyX,
  Files,
  Info,
  Undo2,
  MessageSquareText,
  Send,
  AlertTriangle,
  Filter,
  BookOpen,
  Eye,
  FileCode,
  Tag,
  X,
} from "lucide-react";
import { CATEGORY_SUBCATEGORIES_CONFIG } from "../data";
import {
  Category,
  Transaction,
  BalanceSheetData,
  DocumentKind,
  AISuggestion,
  BankStatement,
  FinancialDocumentType,
  DetectedDocumentInfo,
  IncomeStatementData,
  CombinedFinancialData,
  BankStatementReconciliation,
  FecDocumentData,
  FecEntry,
} from "../types";
import {
  extractBankStatementMetadata,
  extractPdfStatementTransactions,
  reconcileBankStatement,
} from "../pdfStatementEngine";
import CategoryPickerModal from "./CategoryPickerModal";
import SimilarTransactionsModal from "./SimilarTransactionsModal";
import BalanceSheetValidationModal from "./BalanceSheetValidationModal";
import ImportProgressBarModal, { ImportProgressState } from "./ImportProgressBarModal";
import BankImportMappingModal from "./BankImportMappingModal";
import PostImportSummaryModal from "./PostImportSummaryModal";
import DocumentTypeDetectionModal from "./DocumentTypeDetectionModal";
import BankStatementPreviewModal from "./BankStatementPreviewModal";
import IncomeStatementValidationModal from "./IncomeStatementValidationModal";
import CombinedFinancialValidationModal from "./CombinedFinancialValidationModal";

export default function ImportClassifyView() {
  const {
    txs,
    addTxs,
    updateTxs,
    categories,
    classifyTx,
    batchClassifyTxs,
    rules,
    addRule,
    metrics,
    setActiveView,
    toast,
    removeDemoTransactions,
    hasDemoData,
    hasRealData,
    realTxsCount,
    demoTxsCount,
    canUndo,
    undoLastAction,
    lastActionDesc,
    activeBalanceSheet,
    saveBalanceSheet,
    bankStatements,
    saveBankStatement,
    deleteBankStatement,
    saveIncomeStatement,
    saveCombinedDocument,
    fecDocuments,
    activeFecDocument,
    saveFecDocument,
    deleteFecDocument,
    classifyFecEntry,
    unresolvedFecEntries,
    unresolvedFecModalOpen,
    setUnresolvedFecModalOpen,
    activeUnresolvedFecEntry,
    setActiveUnresolvedFecEntry,
  } = useAppContext();

  const [activeTab, setActiveTab] = useState<"monthly" | "history">("monthly");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMsg, setProcessingMsg] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  // FEC Source Inspector Modal & Classification State
  const [viewingFecDoc, setViewingFecDoc] = useState<FecDocumentData | null>(null);
  const [fecSearchTerm, setFecSearchTerm] = useState<string>("");
  const [selectedFecCategory, setSelectedFecCategory] = useState<string>("");
  const [selectedFecSubCategory, setSelectedFecSubCategory] = useState<string>("");
  const [rememberFecRule, setRememberFecRule] = useState<boolean>(true);

  // Real-time visual progress bar state for imports
  const [importProgress, setImportProgress] = useState<ImportProgressState>({
    isOpen: false,
    fileName: "",
    fileIndex: 0,
    totalFiles: 1,
    percent: 0,
    currentStepIndex: 0,
    currentStepLabel: "Initialisation",
    detailMessage: "Préparation des documents...",
    logs: [],
    isCompleted: false,
    hasWarning: false,
  });

  function addProgressLog(
    text: string,
    type: "info" | "success" | "warning" | "error" = "info",
    updates?: Partial<ImportProgressState>
  ) {
    const timeStr = new Date().toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setImportProgress((prev) => ({
      ...prev,
      ...updates,
      logs: [...prev.logs, { time: timeStr, text, type }],
    }));
  }

  // Document detection confirmation banner
  const [detectedDocBanner, setDetectedDocBanner] = useState<{
    message: string;
    type: "bank_statement" | "balance_sheet" | "income_statement" | "combined_bilan_cr" | "unknown";
    fileName: string;
  } | null>(null);

  // Balance sheet pre-integration validation modal state
  const [pendingBalanceSheetData, setPendingBalanceSheetData] = useState<BalanceSheetData | null>(null);

  // Step 1: Automatic Document Type Detection & User Validation Modal state
  const [detectedDocForValidation, setDetectedDocForValidation] = useState<DetectedDocumentInfo | null>(null);

  // Step 2 & 3: PDF Statement preview before final commit
  const [pendingStatementPreview, setPendingStatementPreview] = useState<{
    reconciliation: BankStatementReconciliation;
    fileName: string;
  } | null>(null);

  // Step 2 & 3: Income statement preview
  const [pendingIncomeStatementData, setPendingIncomeStatementData] = useState<IncomeStatementData | null>(null);

  // Step 2 & 3: Combined document preview
  const [pendingCombinedData, setPendingCombinedData] = useState<CombinedFinancialData | null>(null);

  // Uncertain document confirmation modal state (asks user 1 single confirmation)
  const [uncertainDocPrompt, setUncertainDocPrompt] = useState<{
    file: File;
    text: string;
    fileName: string;
    analysisResult?: any;
  } | null>(null);

  // Mini-chat precision inputs & refined AI suggestions
  const [miniChatInputs, setMiniChatInputs] = useState<Record<string, string>>({});
  const [refinedSuggestions, setRefinedSuggestions] = useState<Record<string, AISuggestion>>({});
  const [refinedHints, setRefinedHints] = useState<Record<string, string>>({});
  const [isRefiningId, setIsRefiningId] = useState<string | null>(null);

  // Detailed multi-file triage report state
  const [importReport, setImportReport] = useState<{
    filesCount: number;
    totalParsed: number;
    addedCount: number;
    duplicatesCount: number;
    filesSummary: {
      name: string;
      size: number;
      total: number;
      added: number;
      duplicates: number;
    }[];
    duplicateTxs: Transaction[];
  } | null>(null);

  const [showDuplicatesList, setShowDuplicatesList] = useState(false);
  const [showFilesBreakdown, setShowFilesBreakdown] = useState(false);

  // Per-transaction classification state for the "À classer" queue
  const [selectedTxCats, setSelectedTxCats] = useState<Record<string, string>>({});
  const [selectedTxSubCats, setSelectedTxSubCats] = useState<Record<string, string>>({});
  const [rememberRules, setRememberRules] = useState<Record<string, boolean>>({});
  const [customKeywords, setCustomKeywords] = useState<Record<string, string>>({});

  // Category picker modal state
  const [pickerModalTx, setPickerModalTx] = useState<Transaction | null>(null);

  // Bank Tabular import preview & column verification modal state
  const [pendingMappingAnalysis, setPendingMappingAnalysis] = useState<TabularFileAnalysis | null>(null);

  // Post import summary and bulk action modal state
  const [postImportSummary, setPostImportSummary] = useState<{
    result: CategorizedImportResult;
    fileName: string;
  } | null>(null);

  // Filter unclassified by confidence level
  const [reviewConfidenceFilter, setReviewConfidenceFilter] = useState<"all" | "high" | "to_review">("all");

  // Similar transactions prompt modal state
  const [similarPrompt, setSimilarPrompt] = useState<{
    triggerTx: Transaction;
    targetCategory: string;
    targetSubCategory?: string;
    similarTxs: Transaction[];
    pattern: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const historyInputRef = useRef<HTMLInputElement>(null);

  const unclassified = metrics.unclassifiedTxs;

  // Multi-sélection manuelle des opérations à classer pour groupement manuel
  const [selectedUnclassifiedIds, setSelectedUnclassifiedIds] = useState<Set<string>>(new Set());
  const [isBulkClassifyModalOpen, setIsBulkClassifyModalOpen] = useState(false);
  const [bulkCategory, setBulkCategory] = useState<string>("");
  const [bulkSubCategory, setBulkSubCategory] = useState<string>("");
  const [bulkRememberRule, setBulkRememberRule] = useState<boolean>(true);

  function toggleSelectUnclassified(id: string) {
    setSelectedUnclassifiedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAllUnclassified() {
    if (selectedUnclassifiedIds.size === unclassified.length && unclassified.length > 0) {
      setSelectedUnclassifiedIds(new Set());
    } else {
      setSelectedUnclassifiedIds(new Set(unclassified.map((t) => t.id)));
    }
  }

  const selectedUnclassifiedList = useMemo(() => {
    return unclassified.filter((t) => selectedUnclassifiedIds.has(t.id));
  }, [unclassified, selectedUnclassifiedIds]);

  const selectedUnclassifiedTotal = useMemo(() => {
    return selectedUnclassifiedList.reduce((sum, t) => sum + t.amount, 0);
  }, [selectedUnclassifiedList]);

  async function handleBulkClassifySubmit() {
    if (!bulkCategory || selectedUnclassifiedIds.size === 0) return;
    const ids = Array.from(selectedUnclassifiedIds);
    await batchClassifyTxs(ids, bulkCategory, bulkSubCategory || undefined, bulkRememberRule);
    toast(`${ids.length} opération(s) groupée(s) et classée(s) dans "${bulkCategory}" !`);
    setIsBulkClassifyModalOpen(false);
    setSelectedUnclassifiedIds(new Set());
    setBulkCategory("");
    setBulkSubCategory("");
  }

  async function handleBulkDeleteUnclassified() {
    if (selectedUnclassifiedIds.size === 0) return;
    const ids = Array.from(selectedUnclassifiedIds);
    const updated = txs.filter((t) => !selectedUnclassifiedIds.has(t.id));
    await updateTxs(updated);
    toast(`${ids.length} opération(s) supprimée(s) !`);
    setSelectedUnclassifiedIds(new Set());
  }

  // Handle AI suggestion refinement via the inline mini-chat
  async function handleRefineSuggestion(tx: Transaction) {
    const hint = miniChatInputs[tx.id]?.trim();
    if (!hint) return;

    setIsRefiningId(tx.id);
    try {
      const catsList = categories.map((c) => `- ${c.name} (${c.type === "expense" ? "Dépense" : "Recette"})`).join("\n");
      const res = await fetch("/api/suggest-single", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: tx.label,
          amount: tx.amount,
          supplier: tx.supplier,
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
          setRefinedSuggestions((prev) => ({ ...prev, [tx.id]: newSug }));
          setRefinedHints((prev) => ({ ...prev, [tx.id]: hint }));
          setSelectedTxCats((prev) => ({ ...prev, [tx.id]: data.category }));
          if (data.ruleKeyword) {
            setCustomKeywords((prev) => ({ ...prev, [tx.id]: data.ruleKeyword }));
          }
          toast(`Suggestion IA affinée : « ${data.category} »`);
        }
      }
    } catch (e) {
      console.error(e);
      toast("Erreur lors de l'affinement IA");
    } finally {
      setIsRefiningId(null);
    }
  }

  // Handle uncertain document confirmation from single user prompt
  async function handleConfirmUncertainDoc(asType: "bank" | "balance") {
    if (!uncertainDocPrompt) return;
    const { file, text, fileName, analysisResult } = uncertainDocPrompt;
    setUncertainDocPrompt(null);

    if (asType === "balance") {
      const confirmation = `Document confirmé : bilan comptable ${analysisResult?.exercice || ""}. Les données annuelles vont compléter votre vision financière.`;
      setDetectedDocBanner({
        message: confirmation,
        type: "balance_sheet",
        fileName,
      });

      const parsedSheet: BalanceSheetData = {
        id: uid(),
        documentName: fileName,
        documentType: analysisResult?.documentType || "balance_sheet",
        documentTitle: analysisResult?.documentTitle || `Bilan comptable ${analysisResult?.exercice || ""}`,
        exercice: analysisResult?.exercice || new Date().getFullYear().toString(),
        detectedDate: new Date().toISOString().substring(0, 10),
        tresorerieCloture: Number(analysisResult?.tresorerieCloture || 0),
        creances: Number(analysisResult?.creances || 0),
        dettes: Number(analysisResult?.dettes || 0),
        dettesDetail: analysisResult?.dettesDetail,
        fondsPropres: Number(analysisResult?.fondsPropres || 0),
        resultatExercice: Number(analysisResult?.resultatExercice || 0),
        produitsAnnuels: Number(analysisResult?.produitsAnnuels || 0),
        chargesAnnuelles: Number(analysisResult?.chargesAnnuelles || 0),
        immobilisationsNettes: Number(analysisResult?.immobilisationsNettes || 0),
        amortissements: Number(analysisResult?.amortissements || 0),
        metricsList: analysisResult?.metricsList || [
          { key: "tresorerieCloture", label: "Trésorerie de clôture", amount: analysisResult?.tresorerieCloture || 0, status: "recognized" },
          { key: "creances", label: "Créances à recevoir", amount: analysisResult?.creances || 0, status: "recognized" },
          { key: "dettes", label: "Dettes à régler", amount: analysisResult?.dettes || 0, status: "recognized" },
        ],
        tresorerieNetteEstimee:
          Number(analysisResult?.tresorerieCloture || 0) +
          Number(analysisResult?.creances || 0) -
          Number(analysisResult?.dettes || 0),
        risquesFinanciers: analysisResult?.risquesFinanciers || [],
        pointsForts: analysisResult?.pointsForts || [],
        valide: false,
      };

      setPendingBalanceSheetData(parsedSheet);
      toast(confirmation);
    } else {
      // Process as bank statement
      setIsProcessing(true);
      setProcessingMsg(`Extraction des mouvements bancaires de "${fileName}"...`);
      setImportProgress({
        isOpen: true,
        fileName,
        fileIndex: 0,
        totalFiles: 1,
        percent: 20,
        currentStepIndex: 1,
        currentStepLabel: "2/5 Relevé bancaire confirmé",
        detailMessage: `Extraction des opérations bancaires de "${fileName}"...`,
        logs: [
          {
            time: new Date().toLocaleTimeString("fr-FR"),
            text: `Confirmation utilisateur : Traitement de "${fileName}" en tant que relevé bancaire.`,
            type: "info",
          },
        ],
        isCompleted: false,
        hasWarning: false,
        rawExtractedPreview: text,
      });

      try {
        addProgressLog(`Extraction des informations du compte et des écritures depuis "${fileName}"...`, "info", {
          currentStepIndex: 2,
          currentStepLabel: "3/5 Extraction des opérations & soldes",
          percent: 50,
        });

        const meta = extractBankStatementMetadata(text, fileName);
        let fileExtracted = extractPdfStatementTransactions(text, fileName);
        if (fileExtracted.length === 0) {
          fileExtracted = parsePdfStatementText(text);
        }

        if (fileExtracted.length === 0 && text.length > 50) {
          addProgressLog(`Analyse approfondie IA des colonnes et montants...`, "info", {
            percent: 70,
            detailMessage: "Reconnaissance intelligente des opérations...",
          });
          const res = await fetch("/api/parse-statement", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.transactions && Array.isArray(data.transactions)) {
              fileExtracted = data.transactions.map((t: any) => ({
                id: uid(),
                date: t.date,
                label: t.label,
                amount: t.amount,
                supplier: t.supplier || extractSupplier(t.label),
                auto: false,
              }));
              addProgressLog(`${fileExtracted.length} opération(s) extraite(s) avec succès par le moteur IA.`, "success");
            }
          }
        }

        const rec = reconcileBankStatement(meta, fileExtracted, txs, rules, fileName);

        if (rec.caseType === "matched_existing") {
          // Cas 1: Les opérations existent déjà
          await saveBankStatement(rec.statement, undefined, rec.mergedTxs);
          setImportReport({
            filesCount: 1,
            totalParsed: rec.existingTxsFound,
            addedCount: 0,
            duplicatesCount: rec.existingTxsFound,
            filesSummary: [
              {
                name: fileName,
                size: file ? file.size : 0,
                total: rec.existingTxsFound,
                added: 0,
                duplicates: rec.existingTxsFound,
              },
            ],
            duplicateTxs: [],
          });
          addProgressLog(
            rec.userMessage,
            rec.isReconciled ? "success" : "warning",
            {
              percent: 100,
              isCompleted: true,
              hasWarning: !rec.isReconciled,
              warningMessage: !rec.isReconciled ? `Écart détecté : ${fmtE(rec.discrepancy)}` : undefined,
              onConfirmAsBank: undefined,
              onConfirmAsBalance: undefined,
              detailMessage: rec.userMessage,
            }
          );
          toast(rec.userMessage);
        } else if (fileExtracted.length > 0) {
          // Cas 2: Nouveaux mouvements importés du relevé PDF
          const triage = await addTxs(rec.mergedTxs);
          await saveBankStatement(rec.statement);
          setImportReport({
            filesCount: 1,
            totalParsed: fileExtracted.length,
            addedCount: triage.added,
            duplicatesCount: triage.duplicates,
            filesSummary: [
              {
                name: fileName,
                size: file ? file.size : 0,
                total: fileExtracted.length,
                added: triage.added,
                duplicates: triage.duplicates,
              },
            ],
            duplicateTxs: [],
          });
          addProgressLog(
            `Succès : ${triage.added} opération(s) bancaire(s) ajoutée(s). Solde certifié : ${fmtE(rec.statement.closingBalance)}.`,
            "success",
            {
              percent: 100,
              isCompleted: true,
              hasWarning: false,
              warningMessage: undefined,
              onConfirmAsBank: undefined,
              onConfirmAsBalance: undefined,
              detailMessage: `${triage.added} opération(s) bancaire(s) ajoutée(s) avec succès.`,
            }
          );
          toast(`${triage.added} opérations bancaires ajoutées à votre suivi mensuel !`);
        } else {
          addProgressLog(
            `Aucune opération bancaire lisible trouvée dans ce texte.`,
            "warning",
            {
              percent: 100,
              isCompleted: true,
              hasWarning: true,
              warningMessage:
                "Aucune ligne d'opération (date + libellé + montant) n'a pu être extraite de ce fichier.",
              detailMessage: "Fin du traitement sans données importées.",
            }
          );
          toast("Aucune opération bancaire lisible dans ce fichier.");
        }
      } catch (err: any) {
        addProgressLog(`Erreur lors de l'extraction : ${err.message}`, "error", {
          hasWarning: true,
          warningMessage: err.message,
        });
        toast("Erreur d'extraction : " + err.message);
      } finally {
        setIsProcessing(false);
      }
    }
  }

  // Handle confirmed tabular bank file import from guided mapping modal
  async function handleConfirmTabularImport(analysis: TabularFileAnalysis, mapping: ColumnMapping) {
    setPendingMappingAnalysis(null);
    setIsProcessing(true);
    setProcessingMsg(`Importation et analyse de ${analysis.fileName}...`);

    try {
      // 1. Build and classify transactions using high-performance engine
      const result = buildTransactionsFromAnalysis(analysis, mapping, txs, rules);

      if (result.transactions.length === 0) {
        toast("Aucune transaction exploitable trouvée avec ce paramétrage.");
        return;
      }

      // 2. Add to central application state with deduplication
      const triage = await addTxs(result.transactions);

      // 3. Create detailed import triage report
      setImportReport({
        filesCount: 1,
        totalParsed: result.totalParsed,
        addedCount: triage.added,
        duplicatesCount: triage.duplicates,
        filesSummary: [
          {
            name: analysis.fileName,
            size: analysis.fileSize,
            total: result.totalParsed,
            added: triage.added,
            duplicates: triage.duplicates,
          },
        ],
        duplicateTxs: triage.duplicateTxs || [],
      });

      // 4. Show post-import summary modal with stats and 1-click bulk validation
      setPostImportSummary({
        result,
        fileName: analysis.fileName,
      });

      toast(`Succès : ${triage.added} opérations bancaires importées et analysées !`);
    } catch (err: any) {
      console.error(err);
      toast(`Erreur lors de l'importation : ${err.message}`);
    } finally {
      setIsProcessing(false);
      setProcessingMsg("");
    }
  }

  // Bulk validate all high-confidence transactions from post-import
  async function handleValidateAllHighConfidence() {
    if (!postImportSummary) return;
    const { result } = postImportSummary;
    const highConfTxs = result.transactions.filter((t) => t.category && t.auto);

    if (highConfTxs.length > 0) {
      const catMap = new Map<string, string[]>();
      for (const t of highConfTxs) {
        const list = catMap.get(t.category!) || [];
        list.push(t.id);
        catMap.set(t.category!, list);
      }

      for (const [cat, ids] of catMap.entries()) {
        await batchClassifyTxs(ids, cat, false);
      }
      toast(`${highConfTxs.length} opérations de confiance élevée validées !`);
    }

    setPostImportSummary(null);
  }

  // Bulk validate a recurring group and learn the rule
  async function handleApplyRecurringGroupRule(group: {
    pattern: string;
    suggestedCategory: string;
    txIds: string[];
  }) {
    await batchClassifyTxs(group.txIds, group.suggestedCategory, true, group.pattern);
  }

  // Confirm bank statement import from preview modal (Step 3: final safety confirmation)
  async function handleConfirmStatementFromPreview(reconciliation: BankStatementReconciliation) {
    setPendingStatementPreview(null);
    setIsProcessing(true);
    setProcessingMsg("Enregistrement du relevé bancaire et certification du solde...");

    try {
      if (reconciliation.caseType === "matched_existing") {
        // Cas 1: Les opérations existent déjà -> Ne pas importer une 2ème fois, certifier le solde de clôture
        await saveBankStatement(reconciliation.statement, undefined, reconciliation.mergedTxs);
        toast(
          `Relevé détecté : ${reconciliation.statement.periodLabel}. Les transactions existent déjà. Le relevé a été utilisé pour valider le solde de clôture : ${fmtE(
            reconciliation.statement.closingBalance
          )}.`
        );
      } else {
        // Cas 2: Nouveaux mouvements importés depuis le relevé PDF
        await saveBankStatement(reconciliation.statement, reconciliation.mergedTxs);
        toast(
          `Relevé certifié : ${reconciliation.newTxsExtracted} opération(s) bancaire(s) importée(s). Solde officiel : ${fmtE(
            reconciliation.statement.closingBalance
          )}.`
        );
      }
    } catch (err: any) {
      console.error(err);
      toast(`Erreur lors de l'enregistrement du relevé : ${err.message}`);
    } finally {
      setIsProcessing(false);
      setProcessingMsg("");
    }
  }

  // Confirm income statement from validation modal
  async function handleConfirmIncomeStatement(validatedData: IncomeStatementData) {
    setPendingIncomeStatementData(null);
    await saveIncomeStatement(validatedData);
  }

  // Confirm combined financial document from validation modal
  async function handleConfirmCombinedData(validatedData: CombinedFinancialData) {
    setPendingCombinedData(null);
    await saveCombinedDocument(validatedData);
  }

  // Handle validated document type from DocumentTypeDetectionModal (Step 1 -> Step 2)
  async function handleProceedWithValidatedType(
    validatedType: FinancialDocumentType,
    docInfo: DetectedDocumentInfo
  ) {
    setDetectedDocForValidation(null);
    const { file, fileName } = docInfo;
    let text = docInfo.extractedText || "";

    setIsProcessing(true);

    try {
      if (validatedType === "bank_statement_pdf") {
        setProcessingMsg(`Extraction des opérations et soldes certifiés de "${fileName}"...`);
        if (!text && file) {
          text = await parsePdfToText(file);
        }

        const meta = extractBankStatementMetadata(text, fileName);
        let fileExtracted = extractPdfStatementTransactions(text, fileName, meta.periodStart.slice(0, 4));
        if (fileExtracted.length === 0) {
          fileExtracted = parsePdfStatementText(text);
        }

        if (fileExtracted.length === 0 && text.length > 50) {
          try {
            const res = await fetch("/api/parse-statement", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text }),
            });
            if (res.ok) {
              const data = await res.json();
              if (data.transactions && Array.isArray(data.transactions)) {
                fileExtracted = data.transactions.map((t: any) => ({
                  id: uid(),
                  date: t.date,
                  label: t.label,
                  amount: t.amount,
                  supplier: t.supplier || extractSupplier(t.label),
                  auto: false,
                }));
              }
            }
          } catch {
            // Local extractor already populated or fallback applied
          }
        }

        const rec = reconcileBankStatement(meta, fileExtracted, txs, rules, fileName);
        setIsProcessing(false);
        setProcessingMsg("");

        // Open Step 2 & 3: BankStatementPreviewModal before committing
        setPendingStatementPreview({
          reconciliation: rec,
          fileName,
        });
        return;
      }

      if (validatedType === "bank_transactions_tabular") {
        setProcessingMsg(`Analyse intelligente des colonnes de "${fileName}"...`);
        const analysis = await analyzeTabularFile(file);
        setIsProcessing(false);
        setProcessingMsg("");
        setPendingMappingAnalysis(analysis);
        return;
      }

      if (validatedType === "balance_sheet") {
        setProcessingMsg(`Extraction des données patrimoniales du bilan "${fileName}"...`);
        if (!text && file) {
          text = file.name.endsWith(".pdf") ? await parsePdfToText(file) : await file.text();
        }

        let docAnalysis: any = null;
        try {
          const res = await fetch("/api/analyze-document", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, fileName }),
          });
          if (res.ok) {
            docAnalysis = await res.json();
          }
        } catch (e) {
          console.warn("AI analysis error", e);
        }

        const parsedSheet: BalanceSheetData = {
          id: uid(),
          documentName: fileName,
          documentType: "balance_sheet",
          documentTitle: docAnalysis?.documentTitle || `Bilan comptable ${docAnalysis?.exercice || new Date().getFullYear()}`,
          exercice: docAnalysis?.exercice || new Date().getFullYear().toString(),
          detectedDate: new Date().toISOString().substring(0, 10),
          tresorerieCloture: Number(docAnalysis?.tresorerieCloture || 0),
          creances: Number(docAnalysis?.creances || 0),
          dettes: Number(docAnalysis?.dettes || 0),
          dettesDetail: docAnalysis?.dettesDetail,
          fondsPropres: Number(docAnalysis?.fondsPropres || 0),
          resultatExercice: Number(docAnalysis?.resultatExercice || 0),
          produitsAnnuels: Number(docAnalysis?.produitsAnnuels || 0),
          chargesAnnuelles: Number(docAnalysis?.chargesAnnuelles || 0),
          immobilisationsNettes: Number(docAnalysis?.immobilisationsNettes || 0),
          amortissements: Number(docAnalysis?.amortissements || 0),
          metricsList: docAnalysis?.metricsList || [
            { key: "tresorerieCloture", label: "Trésorerie de clôture", amount: docAnalysis?.tresorerieCloture || 0, status: "recognized" },
            { key: "creances", label: "Créances", amount: docAnalysis?.creances || 0, status: "recognized" },
            { key: "dettes", label: "Dettes", amount: docAnalysis?.dettes || 0, status: "recognized" },
            { key: "fondsPropres", label: "Fonds propres", amount: docAnalysis?.fondsPropres || 0, status: "recognized" },
          ],
          tresorerieNetteEstimee:
            Number(docAnalysis?.tresorerieCloture || 0) +
            Number(docAnalysis?.creances || 0) -
            Number(docAnalysis?.dettes || 0),
          risquesFinanciers: docAnalysis?.risquesFinanciers || [],
          pointsForts: docAnalysis?.pointsForts || [],
          valide: false,
        };

        setIsProcessing(false);
        setProcessingMsg("");
        setPendingBalanceSheetData(parsedSheet);
        return;
      }

      if (validatedType === "income_statement") {
        setProcessingMsg(`Extraction du compte de résultat "${fileName}"...`);
        if (!text && file) {
          text = file.name.endsWith(".pdf") ? await parsePdfToText(file) : await file.text();
        }

        const incomeData = extractIncomeStatementFromText(text, fileName);
        setIsProcessing(false);
        setProcessingMsg("");
        setPendingIncomeStatementData(incomeData);
        return;
      }

      if (validatedType === "combined_balance_and_pnl") {
        setProcessingMsg(`Extraction combinée du bilan et du compte de résultat "${fileName}"...`);
        if (!text && file) {
          text = file.name.endsWith(".pdf") ? await parsePdfToText(file) : await file.text();
        }

        const incomeData = extractIncomeStatementFromText(text, fileName);
        const parsedSheet: BalanceSheetData = {
          id: uid(),
          documentName: fileName,
          documentType: "combined_bilan_cr",
          documentTitle: `Bilan comptable ${incomeData.exercice}`,
          exercice: incomeData.exercice,
          detectedDate: new Date().toISOString().substring(0, 10),
          tresorerieCloture: 0,
          creances: 0,
          dettes: 0,
          fondsPropres: 0,
          resultatExercice: incomeData.resultatNet,
          produitsAnnuels: incomeData.totalProduits,
          chargesAnnuelles: incomeData.totalCharges,
          metricsList: [
            { key: "tresorerieCloture", label: "Trésorerie de clôture", amount: 0, status: "recognized" },
            { key: "creances", label: "Créances", amount: 0, status: "recognized" },
            { key: "dettes", label: "Dettes", amount: 0, status: "recognized" },
          ],
          tresorerieNetteEstimee: 0,
          risquesFinanciers: [],
          pointsForts: incomeData.pointsForts,
          valide: false,
        };

        const combined: CombinedFinancialData = {
          id: uid(),
          documentName: fileName,
          documentTitle: `Bilan & Compte de résultat ${incomeData.exercice}`,
          exercice: incomeData.exercice,
          detectedDate: new Date().toISOString().substring(0, 10),
          balanceSheet: parsedSheet,
          incomeStatement: incomeData,
          valide: false,
        };

        setIsProcessing(false);
        setProcessingMsg("");
        setPendingCombinedData(combined);
        return;
      }

      if (validatedType === "fec_accounting") {
        setProcessingMsg(`Lecture et catégorisation comptable du FEC "${fileName}"...`);
        const fullText = file ? await readTextFileSmart(file) : text;
        if (!fullText || !fullText.trim()) {
          throw new Error("Le fichier FEC semble vide ou illisible.");
        }

        const fecData = parseFecContent(fullText, fileName, categories, rules);
        await saveFecDocument(fecData);

        setIsProcessing(false);
        setProcessingMsg("");

        const firstUnresolved = fecData.entries.find((e) => e.isUnresolved);
        if (firstUnresolved) {
          setActiveUnresolvedFecEntry(firstUnresolved);
          setSelectedFecCategory(firstUnresolved.suggestedCategories?.[0] || "Achats et fonctionnement");
          setSelectedFecSubCategory("");
          setUnresolvedFecModalOpen(true);
        } else {
          toast(`Fichier FEC "${fileName}" (${fecData.totalEntries} écritures) intégré et catégorisé !`);
        }
        return;
      }

      // other_financial
      setIsProcessing(false);
      setProcessingMsg("");
      toast(`Document "${fileName}" analysé. Aucun mouvement bancaire créé pour ce type.`);
    } catch (err: any) {
      setIsProcessing(false);
      setProcessingMsg("");
      toast(`Erreur de traitement : ${err?.message || "Erreur inconnue"}`);
    }
  }

  // Process uploaded files (accepts single or multiple files: statements, balance sheets, CSV, Excel, PDF)
  async function handleFilesUpload(filesList: FileList | File[]) {
    const files = Array.from(filesList);
    if (files.length === 0) return;

    // Step 1: Automatic document type detection & User validation modal
    const firstFile = files[0];
    const firstExt = firstFile?.name.split(".").pop()?.toLowerCase();
    const isTabular = firstExt === "csv" || firstExt === "tsv" || firstExt === "xlsx" || firstExt === "xls";

    try {
      setIsProcessing(true);
      setProcessingMsg(`Analyse préliminaire du document "${firstFile.name}"...`);

      let sampleText = "";
      if (firstExt === "pdf") {
        try {
          sampleText = await parsePdfToText(firstFile);
        } catch (pdfErr) {
          console.warn("PDF sample extraction:", pdfErr);
        }
      } else if (firstExt === "csv" || firstExt === "tsv" || firstExt === "txt") {
        try {
          const raw = await readTextFileSmart(firstFile);
          sampleText = raw.substring(0, 15000);
        } catch (txtErr) {
          console.warn("Text/CSV sample extraction:", txtErr);
        }
      }

      const det = detectDocumentTypeDetailed(firstFile.name, sampleText, isTabular);

      setIsProcessing(false);
      setProcessingMsg("");
      setDetectedDocForValidation({
        id: uid(),
        file: firstFile,
        fileName: firstFile.name,
        fileSize: firstFile.size,
        detectedType: det.type,
        typeTitle: det.title,
        confirmationHeading: det.heading,
        badgeLabel: det.badgeLabel,
        confidence: det.confidence,
        reasons: det.reasons,
        extractedText: sampleText,
      });
      return;
    } catch (err: any) {
      setIsProcessing(false);
      setProcessingMsg("");
      toast(`Erreur d'analyse du document : ${err?.message || "Format illisible"}`);
      return;
    }

    setIsProcessing(true);
    setShowDuplicatesList(false);

    const initialTime = new Date().toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    setImportProgress({
      isOpen: true,
      fileName: files.length === 1 ? files[0].name : `${files.length} fichiers déposés`,
      fileIndex: 0,
      totalFiles: files.length,
      percent: 5,
      currentStepIndex: 0,
      currentStepLabel: "1/5 Lecture des fichiers",
      detailMessage: `Démarrage de l'analyse de ${files.length} document(s)...`,
      logs: [
        {
          time: initialTime,
          text: `Démarrage du traitement de ${files.length} document(s).`,
          type: "info",
        },
      ],
      isCompleted: false,
      hasWarning: false,
      rawExtractedPreview: "",
    });

    // Track existing real transactions for deduplication triage
    const existingRealTxs = txs.filter((t) => !t.id?.startsWith("seed_"));
    const existingKeySet = new Set<string>(existingRealTxs.map((t) => buildTxDedupKey(t)));
    const batchSeenSet = new Set<string>(Array.from(existingKeySet));

    const allNewTxs: Transaction[] = [];
    const allDuplicates: Transaction[] = [];
    const filesSummary: {
      name: string;
      size: number;
      total: number;
      added: number;
      duplicates: number;
    }[] = [];

    let balanceSheetDetectedCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileBasePct = (i / files.length) * 100;
        const fileChunk = 100 / files.length;

        addProgressLog(
          `Chargement du fichier ${i + 1}/${files.length} : "${file.name}" (${(file.size / 1024).toFixed(1)} Ko)...`,
          "info",
          {
            fileName: file.name,
            fileIndex: i,
            percent: Math.min(95, fileBasePct + fileChunk * 0.05),
            currentStepIndex: 0,
            currentStepLabel: "1/5 Lecture du document",
            detailMessage: `Lecture du fichier "${file.name}"...`,
          }
        );

        let fileExtracted: Transaction[] = [];
        const extension = file.name.split(".").pop()?.toLowerCase();

        if (extension === "csv") {
          addProgressLog(`Décodage des colonnes du fichier CSV "${file.name}"...`, "info");
          const text = await file.text();
          fileExtracted = parseCSV(text);
          addProgressLog(`${fileExtracted.length} ligne(s) d'opération(s) extraite(s) du CSV.`, "success", {
            rawExtractedPreview: text.substring(0, 2000),
            percent: Math.min(95, fileBasePct + fileChunk * 0.5),
          });
          setDetectedDocBanner({
            message: `Document détecté : relevé bancaire ${file.name}. Les transactions vont être ajoutées à votre suivi mensuel.`,
            type: "bank_statement",
            fileName: file.name,
          });
        } else if (extension === "xlsx" || extension === "xls") {
          addProgressLog(`Décodage des feuilles Excel de "${file.name}"...`, "info");
          const buf = await file.arrayBuffer();
          fileExtracted = await parseExcel(buf);
          addProgressLog(`${fileExtracted.length} ligne(s) d'opération(s) extraite(s) du classeur Excel.`, "success", {
            percent: Math.min(95, fileBasePct + fileChunk * 0.5),
          });
          setDetectedDocBanner({
            message: `Document détecté : export bancaire ${file.name}. Les transactions vont être ajoutées à votre suivi mensuel.`,
            type: "bank_statement",
            fileName: file.name,
          });
        } else if (extension === "pdf" || extension === "txt") {
          let docText = "";
          if (extension === "pdf") {
            addProgressLog(`Initialisation du moteur de lecture PDF pour "${file.name}"...`, "info");
            try {
              docText = await parsePdfToText(file, (current, total) => {
                const subPct = fileBasePct + fileChunk * (0.05 + (current / total) * 0.35);
                addProgressLog(
                  `Page ${current}/${total} lue avec succès.`,
                  "info",
                  {
                    percent: Math.min(95, subPct),
                    detailMessage: `Lecture PDF : page ${current}/${total}...`,
                  }
                );
              });
            } catch (pdfErr: any) {
              addProgressLog(`Avertissement lecture PDF : ${pdfErr?.message || "Erreur"}`, "warning");
            }
          } else {
            docText = await file.text();
          }

          if (!docText || docText.trim().length < 20) {
            addProgressLog(
              `Attention : Aucun texte numérique détecté dans "${file.name}". Ce document est probablement un scan ou une image sans OCR.`,
              "warning",
              {
                hasWarning: true,
                warningMessage: `Le document "${file.name}" ne contient pas de texte lisible directement (document scanné ou image sans OCR).`,
                rawExtractedPreview: "(Aucun texte détecté dans le flux de lecture vectoriel)",
              }
            );
          } else {
            addProgressLog(
              `Extraction du texte terminée : ${docText.length} caractères extraits.`,
              "success",
              {
                rawExtractedPreview: docText,
                percent: Math.min(95, fileBasePct + fileChunk * 0.45),
              }
            );
          }

          // Step 2: Identification du format
          addProgressLog(
            `Identification automatique du type de document pour "${file.name}"...`,
            "info",
            {
              currentStepIndex: 1,
              currentStepLabel: "2/5 Identification du format",
              detailMessage: `Vérification du format (relevé bancaire ou bilan comptable)...`,
              percent: Math.min(95, fileBasePct + fileChunk * 0.55),
            }
          );

          const isSureBank = isLikelyBankStatement(file.name, docText) && !isLikelyBalanceSheet(file.name, docText);
          const isSureBalance = isLikelyBalanceSheet(file.name, docText) && !isLikelyBankStatement(file.name, docText);

          let docAnalysis: any = null;

          if (isSureBank) {
            // Unambiguously a bank statement (e.g. tiime-statement, releve, IBAN)
            docAnalysis = {
              documentType: "bank_statement",
              isUncertain: false,
              confirmationMessage: `Document détecté : relevé bancaire ${file.name}. Les transactions vont être ajoutées à votre suivi mensuel.`,
            };
            addProgressLog(
              `Relevé bancaire identifié avec certitude (${file.name}).`,
              "success"
            );
          } else {
            // Consult AI analyzer for balance sheets or complex financial docs
            try {
              const res = await fetch("/api/analyze-document", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: docText, fileName: file.name }),
              });
              if (res.ok) {
                docAnalysis = await res.json();
              }
            } catch (analysisErr) {
              console.warn("Analysis API error:", analysisErr);
            }

            // Fallback if AI analysis is uncertain but heuristics match
            if (!docAnalysis || docAnalysis.isUncertain) {
              if (isLikelyBankStatement(file.name, docText)) {
                docAnalysis = {
                  documentType: "bank_statement",
                  isUncertain: false,
                  confirmationMessage: `Document détecté : relevé bancaire ${file.name}. Les transactions vont être ajoutées à votre suivi mensuel.`,
                };
                addProgressLog(`Format relevé bancaire validé d'après la structure du compte (${file.name}).`, "success");
              } else if (isLikelyBalanceSheet(file.name, docText)) {
                docAnalysis = {
                  documentType: "balance_sheet",
                  isUncertain: false,
                  confirmationMessage: `Document détecté : bilan comptable ${file.name}. Les données annuelles vont compléter votre vision financière.`,
                };
              }
            }
          }

          // Case A: Truly uncertain document type -> Request a single user confirmation before processing
          if (docAnalysis && docAnalysis.isUncertain) {
            addProgressLog(
              `Nature du document incertaine : demande de confirmation requise pour "${file.name}".`,
              "warning",
              {
                hasWarning: true,
                warningMessage: `GO Finance a un doute sur la nature exacte du document "${file.name}". Merci d'indiquer s'il s'agit d'un relevé bancaire ou d'un bilan comptable.`,
                onConfirmAsBank: () => handleConfirmUncertainDoc("bank"),
                onConfirmAsBalance: () => handleConfirmUncertainDoc("balance"),
              }
            );
            setUncertainDocPrompt({
              file,
              text: docText,
              fileName: file.name,
              analysisResult: docAnalysis,
            });
            setIsProcessing(false);
            return;
          }

          // Case B: Balance sheet / Income statement / Combined -> DO NOT convert to transactions!
          if (
            docAnalysis &&
            (docAnalysis.documentType === "balance_sheet" ||
              docAnalysis.documentType === "income_statement" ||
              docAnalysis.documentType === "combined_bilan_cr")
          ) {
            balanceSheetDetectedCount++;
            const confirmationMsg =
              docAnalysis.confirmationMessage ||
              `Document détecté : bilan comptable ${docAnalysis.exercice || ""}. Les données annuelles vont compléter votre vision financière.`;

            addProgressLog(
              `Bilan comptable détecté avec succès (${docAnalysis.exercice || "annuel"}). Ne crée aucun mouvement mensuel.`,
              "success",
              {
                currentStepIndex: 4,
                currentStepLabel: "5/5 Finalisation",
                percent: Math.min(100, fileBasePct + fileChunk),
                detailMessage: "Bilan comptable prêt pour la vue de validation.",
              }
            );

            setDetectedDocBanner({
              message: confirmationMsg,
              type: docAnalysis.documentType,
              fileName: file.name,
            });

            const parsedSheet: BalanceSheetData = {
              id: uid(),
              documentName: file.name,
              documentType: docAnalysis.documentType,
              documentTitle: docAnalysis.documentTitle || `Bilan comptable ${docAnalysis.exercice || ""}`,
              exercice: docAnalysis.exercice || new Date().getFullYear().toString(),
              detectedDate: new Date().toISOString().substring(0, 10),
              tresorerieCloture: Number(docAnalysis.tresorerieCloture || 0),
              creances: Number(docAnalysis.creances || 0),
              dettes: Number(docAnalysis.dettes || 0),
              dettesDetail: docAnalysis.dettesDetail,
              fondsPropres: Number(docAnalysis.fondsPropres || 0),
              resultatExercice: Number(docAnalysis.resultatExercice || 0),
              produitsAnnuels: Number(docAnalysis.produitsAnnuels || 0),
              chargesAnnuelles: Number(docAnalysis.chargesAnnuelles || 0),
              immobilisationsNettes: Number(docAnalysis.immobilisationsNettes || 0),
              amortissements: Number(docAnalysis.amortissements || 0),
              metricsList: docAnalysis.metricsList || [],
              tresorerieNetteEstimee:
                Number(docAnalysis.tresorerieCloture || 0) +
                Number(docAnalysis.creances || 0) -
                Number(docAnalysis.dettes || 0),
              risquesFinanciers: docAnalysis.risquesFinanciers || [],
              pointsForts: docAnalysis.pointsForts || [],
              valide: false,
            };

            setPendingBalanceSheetData(parsedSheet);
            toast(confirmationMsg);
            continue;
          }

          // Case C: Bank statement
          const confirmationMsg =
            docAnalysis?.confirmationMessage ||
            `Document détecté : relevé bancaire ${file.name}. Les transactions et soldes vont être vérifiés.`;
          setDetectedDocBanner({
            message: confirmationMsg,
            type: "bank_statement",
            fileName: file.name,
          });

          // Step 3: Extraction des opérations et soldes
          addProgressLog(
            `Extraction des informations du compte et des écritures depuis "${file.name}"...`,
            "info",
            {
              currentStepIndex: 2,
              currentStepLabel: "3/5 Extraction des opérations & soldes",
              detailMessage: `Recherche des écritures bancaires et soldes dans "${file.name}"...`,
              percent: Math.min(95, fileBasePct + fileChunk * 0.7),
            }
          );

          const meta = extractBankStatementMetadata(docText, file.name);
          let rawExtractedTxs = extractPdfStatementTransactions(docText, file.name);
          if (rawExtractedTxs.length === 0) {
            rawExtractedTxs = parsePdfStatementText(docText);
          }

          if (rawExtractedTxs.length === 0 && docText.length > 50) {
            addProgressLog(
              `Analyse approfondie IA des colonnes et montants...`,
              "info",
              {
                percent: Math.min(95, fileBasePct + fileChunk * 0.8),
                detailMessage: "Reconnaissance intelligente des opérations...",
              }
            );
            try {
              const res = await fetch("/api/parse-statement", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: docText }),
              });
              if (res.ok) {
                const data = await res.json();
                if (data.transactions && Array.isArray(data.transactions)) {
                  rawExtractedTxs = data.transactions.map((t: any) => ({
                    id: uid(),
                    date: t.date,
                    label: t.label,
                    amount: t.amount,
                    supplier: t.supplier || extractSupplier(t.label),
                    auto: false,
                  }));
                  addProgressLog(
                    `${rawExtractedTxs.length} opération(s) extraite(s) avec succès via le moteur IA.`,
                    "success"
                  );
                }
              }
            } catch {
              addProgressLog("Extraction des opérations finalisée avec le moteur local sécurisé.", "info");
            }
          }

          // Réconciliation bancaire (Cas 1 vs Cas 2)
          const rec = reconcileBankStatement(meta, rawExtractedTxs, txs, rules, file.name);

          if (rec.caseType === "matched_existing") {
            // CAS 1 : Les transactions existent déjà (ex: import Excel/CSV préalable)
            // Ne pas les importer une 2ème fois ! (0 doublon créé)
            // Utiliser le PDF pour valider le solde de clôture et enrichir les libellés.
            await saveBankStatement(rec.statement, undefined, rec.mergedTxs);

            addProgressLog(
              rec.userMessage,
              rec.isReconciled ? "success" : "warning",
              {
                percent: Math.min(95, fileBasePct + fileChunk * 0.95),
                currentStepIndex: 4,
                currentStepLabel: "5/5 Solde certifié sans doublon",
                detailMessage: rec.userMessage,
              }
            );

            setDetectedDocBanner({
              message: rec.userMessage,
              type: "bank_statement",
              fileName: file.name,
            });

            toast(rec.userMessage);

            filesSummary.push({
              name: file.name,
              size: file.size,
              total: rec.existingTxsFound,
              added: 0,
              duplicates: rec.existingTxsFound,
            });

            continue;
          } else {
            // CAS 2 : Seuls des relevés PDF sont fournis
            fileExtracted = rec.mergedTxs;
            await saveBankStatement(rec.statement);

            addProgressLog(
              `Relevé ${rec.statement.periodLabel} : ${fileExtracted.length} opération(s) extraite(s). Solde certifié : ${fmtE(rec.statement.closingBalance)}.`,
              "success"
            );
          }
        }

        // Tag origin source file
        fileExtracted = fileExtracted.map((t) => ({ ...t, sourceFile: file.name }));

        // Step 4: Anti-doublon
        addProgressLog(
          `Contrôle d'intégrité et anti-doublon pour "${file.name}"...`,
          "info",
          {
            currentStepIndex: 3,
            currentStepLabel: "4/5 Contrôle anti-doublon",
            detailMessage: `Filtrage des doublons avec les données existantes...`,
            percent: Math.min(95, fileBasePct + fileChunk * 0.9),
          }
        );

        let fileAdded = 0;
        let fileDups = 0;

        for (const tx of fileExtracted) {
          const key = buildTxDedupKey(tx);
          if (batchSeenSet.has(key)) {
            fileDups++;
            allDuplicates.push(tx);
          } else {
            batchSeenSet.add(key);
            fileAdded++;
            allNewTxs.push(tx);
          }
        }

        addProgressLog(
          `Bilan pour "${file.name}" : ${fileAdded} nouvelle(s) opération(s), ${fileDups} doublon(s) écarté(s).`,
          fileAdded > 0 ? "success" : "info"
        );

        filesSummary.push({
          name: file.name,
          size: file.size,
          total: fileExtracted.length,
          added: fileAdded,
          duplicates: fileDups,
        });
      }

      const totalParsedAcrossFiles = filesSummary.reduce((acc, f) => acc + f.total, 0);

      // Step 5: Finalisation
      addProgressLog(
        `Finalisation de l'import et application des règles de catégorisation...`,
        "info",
        {
          currentStepIndex: 4,
          currentStepLabel: "5/5 Finalisation",
          percent: 96,
          detailMessage: "Enregistrement en cours...",
        }
      );

      if (totalParsedAcrossFiles === 0 && balanceSheetDetectedCount === 0) {
        addProgressLog(
          `Aucun mouvement bancaire ni bilan exploitable détecté dans les documents déposés.`,
          "warning",
          {
            percent: 100,
            isCompleted: true,
            hasWarning: true,
            warningMessage: `Aucune écriture bancaire n'a pu être lue dans le(s) fichier(s). S'il s'agit d'un scan ou d'une photo de relevé sans texte numérique, veuillez exporter votre relevé bancaire directement au format PDF ou CSV depuis votre espace bancaire en ligne.`,
            detailMessage: "Traitement terminé sans données importées.",
          }
        );
        toast("Aucun mouvement bancaire ni bilan exploitable détecté dans les documents déposés.");
        setIsProcessing(false);
        return;
      }

      if (allNewTxs.length > 0) {
        const triageReport = await addTxs(allNewTxs);
        setImportReport({
          filesCount: files.length,
          totalParsed: totalParsedAcrossFiles,
          addedCount: triageReport.added,
          duplicatesCount: allDuplicates.length,
          filesSummary,
          duplicateTxs: allDuplicates,
        });

        addProgressLog(
          `Importation réussie : ${triageReport.added} opération(s) ajoutée(s) à votre suivi mensuel (${allDuplicates.length} doublon(s) filtré(s)).`,
          "success",
          {
            percent: 100,
            isCompleted: true,
            detailMessage: `${triageReport.added} opération(s) ajoutée(s) à votre suivi mensuel.`,
          }
        );

        if (triageReport.added > 0) {
          toast(
            `${triageReport.added} nouvelle${triageReport.added > 1 ? "s" : ""} opération${
              triageReport.added > 1 ? "s" : ""
            } ajoutée${triageReport.added > 1 ? "s" : ""}${
              allDuplicates.length > 0 ? ` (${allDuplicates.length} doublons écartés)` : ""
            } !`
          );
        } else {
          toast("Toutes les opérations étaient déjà présentes dans GO Finance : aucun doublon créé.");
        }
      } else if (filesSummary.length > 0) {
        addProgressLog(
          `Relevé bancaire certifié avec succès. Les soldes ont été vérifiés et aucun doublon n'a été créé.`,
          "success",
          {
            percent: 100,
            isCompleted: true,
            detailMessage: "Soldes de clôture certifiés et réconciliation effectuée.",
          }
        );
        setImportReport({
          filesCount: files.length,
          totalParsed: totalParsedAcrossFiles,
          addedCount: 0,
          duplicatesCount: allDuplicates.length || totalParsedAcrossFiles,
          filesSummary,
          duplicateTxs: allDuplicates,
        });
      } else if (balanceSheetDetectedCount > 0) {
        addProgressLog(
          `Bilan comptable importé avec succès. Les données annuelles vont compléter votre vision financière.`,
          "success",
          {
            percent: 100,
            isCompleted: true,
            detailMessage: "Bilan comptable intégré pour la vue annuelle.",
          }
        );
      }
    } catch (e: any) {
      console.error(e);
      addProgressLog(`Erreur lors de l'import : ${e.message || "Erreur inconnue"}`, "error", {
        hasWarning: true,
        warningMessage: `Une erreur est survenue lors de l'analyse : ${e.message || "format invalide"}.`,
        detailMessage: "Erreur d'importation.",
      });
      toast("Erreur lors de la lecture : " + (e.message || "format invalide"));
    } finally {
      setIsProcessing(false);
      setProcessingMsg("");
    }
  }

  // High-performance batch auto-classification for all unclassified transactions (supports 3,000+ operations)
  async function handleAIBatchCategorize() {
    if (unclassified.length === 0) return;
    setIsProcessing(true);
    setProcessingMsg(`Catégorisation automatique de ${unclassified.length} opérations...`);

    try {
      const result = categorizeBatchFast(unclassified, rules, txs);
      let count = 0;
      for (const item of result.transactions) {
        if (item.category) {
          await classifyTx(item.id, item.category, item.subCategory, false);
          count++;
        }
      }
      toast(`${count} opération${count > 1 ? "s" : ""} catégorisée${count > 1 ? "s" : ""} avec succès !`);
    } catch (err: any) {
      console.error(err);
      toast("Erreur lors de la catégorisation automatique.");
    } finally {
      setIsProcessing(false);
      setProcessingMsg("");
    }
  }

  // Handle validating a single or batch transaction with automatic similarity check
  async function handleValidateTx(tx: Transaction, explicitCat?: string, explicitPattern?: string, explicitSubCat?: string) {
    const aiSug = refinedSuggestions[tx.id] || getAISuggestion(tx, rules);
    const chosenCat =
      explicitCat ||
      selectedTxCats[tx.id] ||
      aiSug.category ||
      (tx.amount < 0 ? "Achats et fonctionnement" : "Ventes et prestations");

    const chosenSubCat = explicitSubCat !== undefined ? explicitSubCat : (selectedTxSubCats[tx.id] || aiSug.subCategory);
    const remember = rememberRules[tx.id] !== undefined ? rememberRules[tx.id] : true;
    
    // Pattern must match the actual bank transaction label (e.g. Stichting Mollie Payments, GoCardless)
    let pattern =
      explicitPattern ||
      customKeywords[tx.id] ||
      detectBestRulePattern(tx.label, tx.supplier);
    const txLabelLower = (tx.label || "").toLowerCase();
    if (
      !pattern ||
      (!txLabelLower.includes(pattern.toLowerCase()) &&
        !cleanTxLabelForMatching(tx.label).includes(cleanTxLabelForMatching(pattern)))
    ) {
      pattern = detectBestRulePattern(tx.label, tx.supplier);
    }

    // 1. Immediately classify the target transaction so it never remains unclassified
    await classifyTx(tx.id, chosenCat, chosenSubCat, remember, pattern);

    // 2. Look for all other similar transactions in the dataset
    const similar = findSimilarTransactions(tx, txs, chosenCat, chosenSubCat || undefined);

    if (similar.length > 0) {
      // Prompt user to batch-classify other similar transactions as well
      setSimilarPrompt({
        triggerTx: { ...tx, category: chosenCat, subCategory: chosenSubCat },
        targetCategory: chosenCat,
        targetSubCategory: chosenSubCat,
        similarTxs: similar,
        pattern,
      });
    }
  }

  // Handle batch confirmation from modal
  async function handleConfirmBatchSimilar(ids: string[], category: string, subCategory: string | undefined, remember: boolean, pattern: string) {
    await batchClassifyTxs(ids, category, subCategory, remember, pattern);
    setSimilarPrompt(null);
  }

  // Handle keeping only single from modal
  async function handleKeepSingleOnly() {
    setSimilarPrompt(null);
  }

  // Expense and income category options
  const expenseCats = categories.filter((c) => c.type === "expense");
  const incomeCats = categories.filter((c) => c.type === "income");

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header and Mode Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Import & Catégorisation
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Déposez vos relevés bancaires ou bilans. GO Finance trie et écarte automatiquement les doublons.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl self-start sm:self-auto">
          <button
            onClick={() => setActiveTab("monthly")}
            className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              activeTab === "monthly"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Upload size={13} />
            <span>Relevé du mois & À classer</span>
            {unclassified.length > 0 && (
              <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                {unclassified.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              activeTab === "history"
                ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <History size={13} />
            <span>Historique</span>
          </button>
        </div>
      </div>

      {/* Demo Data Management Notification Banner */}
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
                Pour ne conserver que vos données bancaires, retirez les données d'exemple en un clic.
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

      {/* TAB 1: PARCOURS DE DÉPÔT ET DE TRI INTELLIGENT */}
      {activeTab === "monthly" && (
        <div className="space-y-6">
          {/* 1. Zone de dépôt principale */}
          <div
            className={`bg-white dark:bg-slate-900 rounded-2xl border-2 border-dashed transition-all p-8 text-center cursor-pointer shadow-xs group ${
              isDragging
                ? "border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/20 ring-4 ring-indigo-100 dark:ring-indigo-950"
                : "border-slate-200/90 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-slate-50/50 dark:hover:bg-slate-850"
            }`}
            onClick={() => !isProcessing && fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                handleFilesUpload(e.dataTransfer.files);
              }
            }}
          >
            <input
              type="file"
              ref={fileInputRef}
              multiple
              accept=".pdf,.csv,.xlsx,.xls,.txt"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  handleFilesUpload(e.target.files);
                }
              }}
            />

            <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-3 transition-transform group-hover:scale-105 shadow-xs">
              <Upload size={22} />
            </div>

            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Import intelligent de relevés & fichiers bancaires
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-lg mx-auto">
              Glissez votre fichier ici ou cliquez pour parcourir vos dossiers. Prévisualisation et vérification guidée des colonnes avant import (Excel .xlsx / .xls, CSV, PDF).
            </p>

            <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 size={12} /> Fichiers +3 000 transactions
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                <Sparkles size={12} /> Détection automatique des colonnes
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                <FileSpreadsheet size={12} /> Multi-feuilles supporté
              </span>
            </div>

            {isProcessing && (
              <div className="mt-4 inline-flex items-center gap-2 bg-indigo-600 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-xs animate-pulse">
                <RefreshCw size={13} className="animate-spin" />
                <span>{processingMsg}</span>
              </div>
            )}
          </div>

          {/* Simple Document Detection Confirmation Banner */}
          {detectedDocBanner && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-300 flex items-center justify-between gap-3 shadow-xs animate-in fade-in">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  {detectedDocBanner.type === "bank_statement" ? (
                    <FileText size={20} />
                  ) : (
                    <FileSpreadsheet size={20} />
                  )}
                </div>
                <div>
                  <div className="text-[11px] font-black uppercase tracking-wider text-emerald-800">
                    Détection automatique intelligente
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5">
                    « {detectedDocBanner.message} »
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDetectedDocBanner(null)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg text-xs cursor-pointer"
                title="Fermer"
              >
                ✕
              </button>
            </div>
          )}

          {/* 2. Rapport de tri et d'intégration anti-doublon (Triage Summary Report) */}
          {importReport && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <span>Tri & intégration terminés</span>
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                        Protection anti-doublon active
                      </span>
                    </h4>
                    <p className="text-xs text-slate-500">
                      Les mouvements ont été analysés et filtrés avec précision contre l'historique existant.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveView("dash")}
                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <span>Voir tableau de bord</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>

              {/* 4 Metric Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Fichiers traités
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 mt-1">
                    {importReport.filesCount} <span className="text-xs font-normal text-slate-500">fichier{importReport.filesCount > 1 ? "s" : ""}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Analysés avec succès
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                  <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Total mouvements
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 mt-1">
                    {importReport.totalParsed}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Lignes brutes détectées
                  </div>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                  <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                    <CheckCircle2 size={12} />
                    <span>Nouvelles ajoutées</span>
                  </div>
                  <div className="text-xl font-black text-emerald-700 mt-1">
                    +{importReport.addedCount}
                  </div>
                  <div className="text-[10px] text-emerald-600 font-medium mt-0.5">
                    Intégrées dans GO Finance
                  </div>
                </div>

                <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-3">
                  <div className="text-[11px] font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1">
                    <CopyX size={12} />
                    <span>Doublons écartés</span>
                  </div>
                  <div className="text-xl font-black text-blue-800 mt-1">
                    {importReport.duplicatesCount}
                  </div>
                  <div className="text-[10px] text-blue-600 font-medium mt-0.5">
                    Aucun doublon créé
                  </div>
                </div>
              </div>

              {/* Toggles for File Breakdown and Skipped Duplicates */}
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                {importReport.filesSummary.length > 1 && (
                  <button
                    onClick={() => setShowFilesBreakdown(!showFilesBreakdown)}
                    className="inline-flex items-center gap-1.5 font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <Files size={13} />
                    <span>Détail par fichier ({importReport.filesSummary.length})</span>
                    <ChevronDown size={13} className={`transform transition-transform ${showFilesBreakdown ? "rotate-180" : ""}`} />
                  </button>
                )}

                {importReport.duplicatesCount > 0 && (
                  <button
                    onClick={() => setShowDuplicatesList(!showDuplicatesList)}
                    className="inline-flex items-center gap-1.5 font-bold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <CopyX size={13} />
                    <span>Examiner les {importReport.duplicatesCount} doublons écartés</span>
                    <ChevronDown size={13} className={`transform transition-transform ${showDuplicatesList ? "rotate-180" : ""}`} />
                  </button>
                )}

                {unclassified.length > 0 && (
                  <button
                    onClick={() => {
                      const el = document.getElementById("section-a-classer");
                      el?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="inline-flex items-center gap-1.5 font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ml-auto"
                  >
                    <span>Classer les {unclassified.length} opérations en attente</span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>

              {/* Collapsible File breakdown table */}
              {showFilesBreakdown && (
                <div className="border border-slate-200 rounded-xl overflow-hidden mt-2 text-xs">
                  <div className="bg-slate-100 px-3 py-2 font-bold text-slate-700 flex justify-between">
                    <span>Fichier</span>
                    <span className="flex gap-6">
                      <span>Total</span>
                      <span className="text-emerald-700">Nouvelles</span>
                      <span className="text-blue-700">Doublons</span>
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {importReport.filesSummary.map((f, idx) => (
                      <div key={idx} className="px-3 py-2 flex items-center justify-between hover:bg-slate-50">
                        <span className="font-semibold text-slate-800 truncate max-w-xs">{f.name}</span>
                        <div className="flex gap-8 text-right font-mono text-[11px]">
                          <span className="text-slate-600">{f.total}</span>
                          <span className="font-bold text-emerald-700">+{f.added}</span>
                          <span className="text-blue-700">{f.duplicates}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Collapsible Duplicates list table */}
              {showDuplicatesList && importReport.duplicateTxs.length > 0 && (
                <div className="border border-blue-200 bg-blue-50/30 rounded-xl p-3 mt-2 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-blue-900">
                    <span>Opérations reconnues comme déjà enregistrées (non réimportées) :</span>
                    <span className="text-[11px] text-blue-700 font-normal">
                      Clé unique : Date + Libellé + Montant
                    </span>
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1 pr-1 text-xs">
                    {importReport.duplicateTxs.map((dup, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between bg-white border border-blue-100 rounded-lg px-2.5 py-1.5 text-slate-700"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="text-[10px] text-slate-400 font-mono">{fmtDate(dup.date)}</span>
                          <span className="font-semibold text-slate-800 truncate text-[11px]">{dup.label}</span>
                          {dup.sourceFile && (
                            <span className="text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded font-mono">
                              {dup.sourceFile}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`font-bold font-mono text-[11px] ${dup.amount < 0 ? "text-slate-800" : "text-emerald-700"}`}>
                            {fmtE(dup.amount)}
                          </span>
                          <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.2 rounded font-bold">
                            Déjà présent
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Relevés bancaires certifiés & Réconciliation des soldes */}
          {bankStatements && bankStatements.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs transition-colors space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Relevés bancaires certifiés & Soldes de clôture
                      </h3>
                      <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-extrabold px-2 py-0.5 rounded-full">
                        {bankStatements.length} relevé{bankStatements.length > 1 ? "s" : ""}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Contrôle automatique de cohérence : Solde début + Mouvements = Solde de clôture
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {bankStatements.map((stmt) => (
                  <div
                    key={stmt.id}
                    className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                              {stmt.bankName || "Banque"}
                            </span>
                            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md">
                              {stmt.periodLabel}
                            </span>
                          </div>
                          {stmt.accountIban && (
                            <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 block mt-0.5">
                              {stmt.accountIban}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {stmt.reconciled ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-lg">
                              <CheckCircle2 size={13} />
                              <span>Conforme</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2.5 py-1 rounded-lg">
                              <AlertTriangle size={13} />
                              <span>Écart : {fmtE(stmt.discrepancy)}</span>
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => deleteBankStatement(stmt.id)}
                            title="Supprimer ce relevé"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 my-3 p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/60 dark:border-slate-800 text-xs">
                        <div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Début
                          </div>
                          <div className="font-extrabold text-slate-700 dark:text-slate-300 tabular-nums text-xs mt-0.5">
                            {fmtE(stmt.openingBalance)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Mouvements
                          </div>
                          <div
                            className={`font-extrabold tabular-nums text-xs mt-0.5 ${
                              stmt.transactionsSum >= 0 ? "text-emerald-600" : "text-rose-600"
                            }`}
                          >
                            {stmt.transactionsSum >= 0 ? "+" : ""}
                            {fmtE(stmt.transactionsSum)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Clôture certifié
                          </div>
                          <div className="font-black text-slate-900 dark:text-white tabular-nums text-xs mt-0.5">
                            {fmtE(stmt.closingBalance)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="italic truncate pr-2">
                          {stmt.summaryMessage ||
                            (stmt.status === "matched_existing"
                              ? "Opérations existantes validées sans doublon."
                              : "Mouvements extraits directement du relevé.")}
                        </span>
                        <span className="shrink-0 font-medium text-slate-400">
                          {stmt.transactionsCount} écriture{stmt.transactionsCount > 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fichiers FEC (Fichier des Écritures Comptables) - Rubrique dédiée directement sous les Relevés bancaires certifiés */}
          {fecDocuments && fecDocuments.length > 0 && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs transition-colors space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <BookOpen size={18} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Fichiers des Écritures Comptables (FEC) & Grand Livre
                      </h3>
                      <span className="text-[10px] bg-violet-100 dark:bg-violet-900/60 text-violet-800 dark:text-violet-300 font-extrabold px-2 py-0.5 rounded-full">
                        {fecDocuments.length} FEC importé{fecDocuments.length > 1 ? "s" : ""}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Données comptables officielles (classes 1 à 7) • Base de référence pour la rentabilité HT et la TVA
                    </p>
                  </div>
                </div>

                {unresolvedFecEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const first = unresolvedFecEntries[0];
                      setActiveUnresolvedFecEntry(first);
                      setSelectedFecCategory(first.suggestedCategories?.[0] || "Achats et fonctionnement");
                      setSelectedFecSubCategory("");
                      setUnresolvedFecModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700/60 text-amber-800 dark:text-amber-300 text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer"
                  >
                    <AlertTriangle size={14} />
                    <span>{unresolvedFecEntries.length} écriture{unresolvedFecEntries.length > 1 ? "s" : ""} à catégoriser</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {fecDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900 dark:text-white truncate max-w-[200px]" title={doc.fileName}>
                              {doc.fileName}
                            </span>
                            <span className="text-xs font-bold text-violet-700 dark:text-violet-300 bg-violet-100 dark:bg-violet-950/60 px-2 py-0.5 rounded-md">
                              Exercice {doc.exercice}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                            Période couverte : <strong className="text-slate-700 dark:text-slate-300">{doc.periodCovered}</strong>
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-lg">
                            <CheckCircle2 size={13} />
                            <span>{doc.readStatus === "valide" ? "Lecture conforme" : "En cours"}</span>
                          </span>

                          <button
                            type="button"
                            onClick={() => deleteFecDocument(doc.id)}
                            title="Supprimer ce fichier FEC"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 my-3 p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/60 dark:border-slate-800 text-xs">
                        <div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Écritures
                          </div>
                          <div className="font-extrabold text-slate-700 dark:text-slate-300 tabular-nums text-xs mt-0.5">
                            {doc.totalEntries} lignes
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            CA HT (Cl. 7)
                          </div>
                          <div className="font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums text-xs mt-0.5">
                            {fmtE(doc.totalProduitsHT)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Charges HT (Cl. 6)
                          </div>
                          <div className="font-extrabold text-rose-600 dark:text-rose-400 tabular-nums text-xs mt-0.5">
                            {fmtE(doc.totalChargesHT)}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <span>
                          Importé le {fmtDate(doc.importedAt)}
                        </span>
                        <div className="flex items-center gap-2">
                          {doc.unresolvedEntriesCount > 0 ? (
                            <span className="text-amber-600 dark:text-amber-400 font-bold">
                              {doc.unresolvedEntriesCount} à ventiler
                            </span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                              <Check size={12} /> Catégories synchronisées
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewingFecDoc(doc)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-violet-600 dark:text-violet-400 hover:text-violet-700 bg-violet-50 dark:bg-violet-950/50 hover:bg-violet-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                          >
                            <Eye size={12} />
                            <span>Consulter le document source</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Section "À classer" */}
          <div id="section-a-classer" className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Opérations à classer ({unclassified.length})
                  </h3>
                  {unclassified.length > 0 && (
                    <span className="text-[10px] bg-amber-500 text-white px-2 py-0.5 rounded-full font-bold">
                      À valider
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Validez la suggestion IA ou choisissez la catégorie de votre choix.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {canUndo && (
                  <button
                    type="button"
                    onClick={undoLastAction}
                    title={`Annuler la dernière action : ${lastActionDesc || ""} (Ctrl+Z)`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 rounded-xl text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                  >
                    <Undo2 size={13} className="text-amber-600 dark:text-amber-400" />
                    <span>Annuler</span>
                  </button>
                )}

                {unclassified.length > 0 && (
                  <button
                    type="button"
                    onClick={handleAIBatchCategorize}
                    disabled={isProcessing}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
                  >
                    <Sparkles size={13} />
                    <span>Classer tout par IA ({unclassified.length})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filter pills & bulk validation buttons */}
            {unclassified.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {/* Select all checkbox button */}
                  <button
                    type="button"
                    onClick={toggleSelectAllUnclassified}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors cursor-pointer mr-1"
                  >
                    <input
                      type="checkbox"
                      checked={selectedUnclassifiedIds.size === unclassified.length && unclassified.length > 0}
                      onChange={() => {}}
                      className="w-3.5 h-3.5 rounded text-indigo-600 pointer-events-none"
                    />
                    <span>{selectedUnclassifiedIds.size === unclassified.length && unclassified.length > 0 ? "Tout désélectionner" : "Tout sélectionner"}</span>
                  </button>

                  <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1 mr-1">
                    <Filter size={12} /> Filtrer :
                  </span>
                  <button
                    type="button"
                    onClick={() => setReviewConfidenceFilter("all")}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      reviewConfidenceFilter === "all"
                        ? "bg-white text-slate-900 shadow-2xs font-bold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Toutes ({unclassified.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewConfidenceFilter("high")}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      reviewConfidenceFilter === "high"
                        ? "bg-emerald-100 text-emerald-900 font-bold"
                        : "text-emerald-700 hover:bg-emerald-50"
                    }`}
                  >
                    Confiance élevée
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewConfidenceFilter("to_review")}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      reviewConfidenceFilter === "to_review"
                        ? "bg-amber-100 text-amber-900 font-bold"
                        : "text-amber-700 hover:bg-amber-50"
                    }`}
                  >
                    À vérifier
                  </button>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const highConfidenceItems = unclassified.filter((t) => {
                      const sug = refinedSuggestions[t.id] || getAISuggestion(t, rules);
                      return sug.confidence >= 90;
                    });
                    for (const t of highConfidenceItems) {
                      const sug = refinedSuggestions[t.id] || getAISuggestion(t, rules);
                      await classifyTx(t.id, sug.category, sug.subCategory, false);
                    }
                    toast(`${highConfidenceItems.length} opérations de confiance élevée validées !`);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-2xs transition-colors cursor-pointer"
                >
                  <CheckCircle2 size={12} />
                  <span>Valider les opérations certaines</span>
                </button>
              </div>
            )}

            {/* Bulk Selection Bar */}
            {selectedUnclassifiedIds.size > 0 && (
              <div className="mb-4 bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white p-3.5 sm:p-4 rounded-xl border border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in slide-in-from-top-2 duration-200">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/30 text-indigo-300 flex items-center justify-center font-black text-xs shrink-0 border border-indigo-400/30">
                    {selectedUnclassifiedIds.size}
                  </div>
                  <div>
                    <span className="font-extrabold text-xs sm:text-sm text-white block">
                      {selectedUnclassifiedIds.size} opération{selectedUnclassifiedIds.size > 1 ? "s" : ""} sélectionnée{selectedUnclassifiedIds.size > 1 ? "s" : ""}
                    </span>
                    <span className="text-[11px] text-indigo-200">
                      Montant total sélectionné : <strong className="text-white">{fmtE(selectedUnclassifiedTotal)}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setBulkCategory(categories[0]?.name || "Achats et fonctionnement");
                      setBulkSubCategory("");
                      setIsBulkClassifyModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs"
                  >
                    <Tag size={13} />
                    <span>Grouper & Catégoriser ({selectedUnclassifiedIds.size})</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBulkDeleteUnclassified}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 size={13} />
                    <span>Supprimer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedUnclassifiedIds(new Set())}
                    className="px-3 py-2 text-xs text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
                  >
                    Désélectionner tout
                  </button>
                </div>
              </div>
            )}

            {unclassified.length === 0 ? (
              <div className="text-center py-10">
                <div className="w-10 h-10 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Check size={20} />
                </div>
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">Toutes vos opérations sont classées</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  Votre tableau de bord et votre prévisionnel sont à jour avec l'ensemble des données.
                </p>
                <div className="flex items-center justify-center gap-3 mt-4">
                  <button
                    onClick={() => setActiveView("dash")}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    Accéder au tableau de bord
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {unclassified
                  .filter((tx) => {
                    if (reviewConfidenceFilter === "all") return true;
                    const sug = refinedSuggestions[tx.id] || getAISuggestion(tx, rules);
                    if (reviewConfidenceFilter === "high") return sug.confidence >= 90;
                    if (reviewConfidenceFilter === "to_review") return sug.confidence < 90;
                    return true;
                  })
                  .map((tx) => {
                  const isExp = tx.amount < 0;
                  const isSelected = selectedUnclassifiedIds.has(tx.id);
                  const relevantCats = isExp ? expenseCats : incomeCats;
                  const baseSug = getAISuggestion(tx, rules);
                  const aiSug = refinedSuggestions[tx.id] || baseSug;
                  const activeHint = refinedHints[tx.id];
                  const currentSelected =
                    selectedTxCats[tx.id] ||
                    aiSug.category ||
                    (isExp ? "Fonctionnement et achats" : "Revenus");
                  const remember =
                    rememberRules[tx.id] !== undefined ? rememberRules[tx.id] : true;
                  const suggestedKeyword =
                    customKeywords[tx.id] || aiSug.ruleKeyword || extractSupplier(tx.label);

                  return (
                    <div
                      key={tx.id}
                      className={`p-4 sm:p-5 rounded-2xl border transition-all shadow-xs ${
                        isSelected
                          ? "border-indigo-400 dark:border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30"
                          : "border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      {/* Top: Transaction Info */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectUnclassified(tx.id)}
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700 cursor-pointer shrink-0"
                            title="Sélectionner pour groupement manuel"
                          />
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              isExp ? "bg-rose-500" : "bg-emerald-500"
                            }`}
                          />
                          <div>
                            <span className="text-xs text-slate-400 dark:text-slate-500 font-medium tabular-nums">
                              {fmtDate(tx.date)}
                            </span>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white">{tx.label}</h4>
                          </div>
                        </div>

                        <div className="text-right tabular-nums">
                          <span
                            className={`text-base font-extrabold ${
                              isExp ? "text-slate-900 dark:text-white" : "text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {isExp ? "" : "+"}
                            {fmtE(tx.amount)}
                          </span>
                        </div>
                      </div>

                      {/* 1. SMART AI SUGGESTION BANNER */}
                      <div className="mb-3.5 p-3.5 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/90 dark:border-emerald-900/50 rounded-xl space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                              <Sparkles size={14} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                                  Suggestion IA
                                </span>
                                <span className="text-xs font-bold text-slate-900 dark:text-white bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 shadow-2xs">
                                  {aiSug.category}
                                  {aiSug.subCategory && (
                                    <span className="text-emerald-700 dark:text-emerald-400 font-medium ml-1">
                                      › {aiSug.subCategory}
                                    </span>
                                  )}
                                </span>
                                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.2 rounded-full">
                                  {aiSug.confidence}% confiance
                                </span>
                                {activeHint && (
                                  <span className="text-[10px] font-bold text-teal-800 dark:text-teal-300 bg-teal-100/90 dark:bg-teal-950 px-2 py-0.2 rounded-full flex items-center gap-1">
                                    <MessageSquareText size={10} />
                                    <span>Précision : « {activeHint} »</span>
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-emerald-900 dark:text-emerald-300/90 font-medium mt-1">
                                {aiSug.reason}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleValidateTx(tx, aiSug.category, aiSug.ruleKeyword, aiSug.subCategory)}
                            className="self-end sm:self-auto flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
                          >
                            <span>Valider</span>
                            <Check size={13} />
                          </button>
                        </div>

                        {/* Assistance de précision IA */}
                        <div className="pt-2.5 border-t border-emerald-200/60 dark:border-emerald-900/40 flex flex-col sm:flex-row sm:items-center gap-2">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 dark:text-emerald-300 shrink-0">
                            <MessageSquareText size={12} className="text-teal-600 dark:text-teal-400" />
                            <span>Préciser le contexte :</span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-1">
                            <input
                              type="text"
                              value={miniChatInputs[tx.id] || ""}
                              onChange={(e) => setMiniChatInputs({ ...miniChatInputs, [tx.id]: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleRefineSuggestion(tx);
                                }
                              }}
                              placeholder="Ex. : Prof de boxe indépendant, entretien locaux, matériel sportif..."
                              className="w-full text-xs px-3 py-1.5 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 rounded-xl focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-200 placeholder-slate-400"
                            />
                            <button
                              type="button"
                              disabled={isRefiningId === tx.id || !miniChatInputs[tx.id]?.trim()}
                              onClick={() => handleRefineSuggestion(tx)}
                              className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white text-xs font-bold rounded-xl shadow-xs transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer"
                            >
                              {isRefiningId === tx.id ? (
                                <RefreshCw size={12} className="animate-spin" />
                              ) : (
                                <Send size={12} />
                              )}
                              <span>Affiner</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Question simple & Category Choice */}
                      <div className="bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5 flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <HelpCircle size={14} className="text-indigo-600 dark:text-indigo-400" />
                            <span>
                              {isExp ? "Ou choisissez une autre catégorie :" : "Ou choisissez une autre recette :"}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setPickerModalTx(tx)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                          >
                            <Grid size={12} />
                            <span>Toutes les catégories</span>
                          </button>
                        </div>

                        {/* Quick Category chips */}
                        <div className="flex flex-wrap items-center gap-1.5 mb-3">
                          {relevantCats.slice(0, 7).map((cat) => {
                            const isPicked = currentSelected === cat.name;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() =>
                                  setSelectedTxCats((prev) => ({ ...prev, [tx.id]: cat.name }))
                                }
                                className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-all cursor-pointer ${
                                  isPicked
                                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white font-bold shadow-xs"
                                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-slate-300"
                                }`}
                              >
                                {cat.name}
                              </button>
                            );
                          })}

                          {/* Dropdown for other categories */}
                          <select
                            value={currentSelected}
                            onChange={(e) => {
                              const newCat = e.target.value;
                              setSelectedTxCats((prev) => ({ ...prev, [tx.id]: newCat }));
                              setSelectedTxSubCats((prev) => ({ ...prev, [tx.id]: "" }));
                            }}
                            className="text-xs bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-700 dark:text-slate-300 font-medium cursor-pointer"
                          >
                            <option value="" className="dark:bg-slate-900">Autres...</option>
                            {relevantCats.map((cat) => (
                              <option key={cat.id} value={cat.name} className="dark:bg-slate-900">
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Inline subcategory selector (showing standard + custom subcategories) */}
                        {(() => {
                          const catObj = categories.find((c) => c.name === currentSelected);
                          const subList = catObj?.subCategories || [];
                          if (subList.length === 0) return null;
                          const currentSub = selectedTxSubCats[tx.id] !== undefined
                            ? selectedTxSubCats[tx.id]
                            : (aiSug.category === currentSelected ? aiSug.subCategory || "" : "");
                          return (
                            <div className="flex items-center gap-2 mb-3 bg-white/70 dark:bg-slate-900/60 p-2 rounded-lg border border-slate-200/60 dark:border-slate-800">
                              <span className="text-[11px] font-bold text-slate-500 shrink-0">Sous-catégorie :</span>
                              <select
                                value={currentSub}
                                onChange={(e) => setSelectedTxSubCats((prev) => ({ ...prev, [tx.id]: e.target.value }))}
                                className="text-xs bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-700 dark:text-slate-300 font-medium cursor-pointer flex-1 max-w-xs"
                              >
                                <option value="">(Facultatif) Sans sous-catégorie</option>
                                {subList.map((sc) => (
                                  <option key={sc} value={sc}>
                                    {sc}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })()}

                        {/* Rule Memorization & Validate */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800">
                          <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 dark:text-slate-400 select-none">
                            <input
                              type="checkbox"
                              checked={remember}
                              onChange={(e) =>
                                setRememberRules((prev) => ({ ...prev, [tx.id]: e.target.checked }))
                              }
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span>
                              Mémoriser pour <strong className="text-slate-900 dark:text-white">« {suggestedKeyword} »</strong>
                            </span>
                          </label>

                          <button
                            type="button"
                            onClick={() => handleValidateTx(tx, currentSelected, suggestedKeyword, selectedTxSubCats[tx.id])}
                            className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                          >
                            <span>Valider</span>
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: IMPORT HISTORIQUE (Bilans, anciens relevés, exports comptables) */}
      {activeTab === "history" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <FolderArchive size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Importer mon historique pluriannuel
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Déposez ici les bilans ou comptes de résultat des années précédentes, vos anciens relevés bancaires ou les exports de votre ancien logiciel.
                  L'objectif est d'identifier automatiquement vos grandes catégories récurrentes, vos fournisseurs habituels et votre saisonnalité (pics de facturation, abonnements annuels, subventions, renouvellements).
                </p>
              </div>
            </div>

            {/* Dropzone for history */}
            <div
              className="border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/20 rounded-2xl p-8 text-center cursor-pointer transition-colors"
              onClick={() => !isProcessing && historyInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  handleFilesUpload(e.dataTransfer.files);
                }
              }}
            >
              <input
                type="file"
                ref={historyInputRef}
                multiple
                accept=".pdf,.csv,.xlsx,.xls,.txt"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) handleFilesUpload(e.target.files);
                }}
              />

              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
                <History size={26} />
              </div>

              <h4 className="text-sm font-bold text-slate-900">
                Sélectionnez vos bilans ou tous vos exports bancaires
              </h4>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Formats acceptés : PDF (Bilan, Compte de résultat, relevés), Excel (.xlsx), CSV. Vous pouvez choisir plusieurs fichiers en même temps.
              </p>

              {isProcessing && (
                <div className="mt-4 inline-flex items-center gap-2 bg-blue-100 text-blue-900 text-xs font-semibold px-4 py-2 rounded-full animate-pulse">
                  <RefreshCw size={14} className="animate-spin" />
                  <span>{processingMsg}</span>
                </div>
              )}
            </div>

            {/* What the system learns */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-6">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <h5 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <span>🔄</span> Saisonnalité des recettes
                </h5>
                <p className="text-[11px] text-slate-600 mt-1">
                  Détection des pics de facturation, abonnements réguliers et rentrées de subventions ou aides.
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <h5 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <span>🏢</span> Charges fixes et locaux
                </h5>
                <p className="text-[11px] text-slate-600 mt-1">
                  Identification des loyers de bureaux, salaires de l'équipe, abonnements logiciels et assurances.
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <h5 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <span>⚡</span> Règles automatiques
                </h5>
                <p className="text-[11px] text-slate-600 mt-1">
                  Génération immédiate des règles pour ne plus avoir à reclasser les mêmes fournisseurs chaque mois.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Category Picker Modal */}
      {pickerModalTx && (
        <CategoryPickerModal
          isOpen={true}
          onClose={() => setPickerModalTx(null)}
          isExpense={pickerModalTx.amount < 0}
          selectedCategory={selectedTxCats[pickerModalTx.id]}
          selectedSubCategory={selectedTxSubCats[pickerModalTx.id]}
          suggestedCategory={getAISuggestion(pickerModalTx, rules).category}
          suggestedSubCategory={getAISuggestion(pickerModalTx, rules).subCategory}
          suggestedReason={getAISuggestion(pickerModalTx, rules).reason}
          targetSupplier={pickerModalTx.supplier || extractSupplier(pickerModalTx.label)}
          categories={categories}
          onSelectCategory={(catName, subCatName) => {
            const target = pickerModalTx;
            setSelectedTxCats((prev) => ({ ...prev, [target.id]: catName }));
            if (subCatName) {
              setSelectedTxSubCats((prev) => ({ ...prev, [target.id]: subCatName }));
            }
            setPickerModalTx(null);
            handleValidateTx(target, catName, undefined, subCatName);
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
          onConfirmBatch={handleConfirmBatchSimilar}
          onKeepSingleOnly={handleKeepSingleOnly}
        />
      )}

      {/* Balance Sheet Pre-Integration Validation Modal */}
      {pendingBalanceSheetData && (
        <BalanceSheetValidationModal
          isOpen={true}
          data={pendingBalanceSheetData}
          onClose={() => setPendingBalanceSheetData(null)}
          onConfirm={async (validated) => {
            await saveBalanceSheet(validated);
            setPendingBalanceSheetData(null);
          }}
        />
      )}

      {/* Uncertain Document Type Single Confirmation Modal */}
      {uncertainDocPrompt && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4 shadow-2xs">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-base font-black text-slate-900">
              Confirmation du type de document
            </h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Nous hésitons sur la nature du fichier « <strong>{uncertainDocPrompt.fileName}</strong> ».
              Veuillez confirmer une seule fois son type pour que GO Finance le traite de la manière appropriée :
            </p>
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => handleConfirmUncertainDoc("balance")}
                className="w-full flex items-center justify-between p-3.5 bg-slate-50 hover:bg-emerald-50/80 border border-slate-200 hover:border-emerald-300 rounded-2xl text-left transition-colors cursor-pointer group"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-900 flex items-center gap-1.5">
                    <FileSpreadsheet size={15} className="text-emerald-600" />
                    <span>C'est un bilan comptable / compte de résultat</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Complète votre vue annuelle et santé financière (sans mouvements mensuels)
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-400 group-hover:text-emerald-700" />
              </button>

              <button
                type="button"
                onClick={() => handleConfirmUncertainDoc("bank")}
                className="w-full flex items-center justify-between p-3.5 bg-slate-50 hover:bg-blue-50/80 border border-slate-200 hover:border-blue-300 rounded-2xl text-left transition-colors cursor-pointer group"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 group-hover:text-blue-900 flex items-center gap-1.5">
                    <FileText size={15} className="text-blue-600" />
                    <span>C'est un relevé bancaire périodique</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Extrait les mouvements et les ajoute à votre suivi mensuel
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-400 group-hover:text-blue-700" />
              </button>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setUncertainDocPrompt(null)}
                className="px-3.5 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 rounded-xl cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bank Import Guided Mapping Modal */}
      {pendingMappingAnalysis && (
        <BankImportMappingModal
          isOpen={true}
          analysis={pendingMappingAnalysis}
          onClose={() => setPendingMappingAnalysis(null)}
          onConfirmImport={handleConfirmTabularImport}
        />
      )}

      {/* Post Import Summary & 1-Click Bulk Validation Modal */}
      {postImportSummary && (
        <PostImportSummaryModal
          isOpen={true}
          result={postImportSummary.result}
          fileName={postImportSummary.fileName}
          onClose={() => setPostImportSummary(null)}
          onValidateAllHighConfidence={handleValidateAllHighConfidence}
          onApplyRecurringGroupRule={handleApplyRecurringGroupRule}
          onGoToReviewQueue={() => {
            setPostImportSummary(null);
            const el = document.getElementById("section-a-classer");
            el?.scrollIntoView({ behavior: "smooth" });
          }}
        />
      )}

      {/* Step 1: Document Type Detection & User Validation Modal */}
      {detectedDocForValidation && (
        <DocumentTypeDetectionModal
          isOpen={true}
          docInfo={detectedDocForValidation}
          onClose={() => setDetectedDocForValidation(null)}
          onConfirmType={handleProceedWithValidatedType}
        />
      )}

      {/* Step 2 & 3: PDF Bank Statement Preview & Reference Balance Certification Modal */}
      {pendingStatementPreview && (
        <BankStatementPreviewModal
          isOpen={true}
          reconciliation={pendingStatementPreview.reconciliation}
          fileName={pendingStatementPreview.fileName}
          onClose={() => setPendingStatementPreview(null)}
          onConfirmImport={handleConfirmStatementFromPreview}
        />
      )}

      {/* Step 2 & 3: Income Statement (P&L) Preview & Validation Modal */}
      {pendingIncomeStatementData && (
        <IncomeStatementValidationModal
          isOpen={true}
          data={pendingIncomeStatementData}
          onClose={() => setPendingIncomeStatementData(null)}
          onConfirm={handleConfirmIncomeStatement}
        />
      )}

      {/* Step 2 & 3: Combined Financial Document (Bilan + CR) Dual Analysis Modal */}
      {pendingCombinedData && (
        <CombinedFinancialValidationModal
          isOpen={true}
          data={pendingCombinedData}
          onClose={() => setPendingCombinedData(null)}
          onConfirm={handleConfirmCombinedData}
        />
      )}

      {/* Real-time Import Progress Bar Modal */}
      <ImportProgressBarModal
        state={importProgress}
        onClose={() => setImportProgress((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Modal Consultation Document Source FEC (Grand Livre complet) */}
      {viewingFecDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-800/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                  <FileCode size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Document Source FEC : {viewingFecDoc.fileName}
                    </h3>
                    <span className="text-xs font-bold text-violet-700 dark:text-violet-300 bg-violet-100 dark:bg-violet-950 px-2.5 py-0.5 rounded-full">
                      Exercice {viewingFecDoc.exercice}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Période couverte : {viewingFecDoc.periodCovered} • {viewingFecDoc.totalEntries} écritures comptables
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setViewingFecDoc(null)}
                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Metrics summary */}
            <div className="px-6 py-3.5 bg-slate-100/60 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-4 flex-wrap">
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">Total Débits</span>
                  <span className="font-extrabold text-slate-800 dark:text-slate-200 tabular-nums">{fmtE(viewingFecDoc.totalDebit)}</span>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">Total Crédits</span>
                  <span className="font-extrabold text-slate-800 dark:text-slate-200 tabular-nums">{fmtE(viewingFecDoc.totalCredit)}</span>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">Équilibre comptable</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 size={13} /> {viewingFecDoc.isBalanced ? "Équilibré (D = C)" : "Écart constaté"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 uppercase text-[10px] font-bold block">TVA nette calculée</span>
                  <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">{fmtE(viewingFecDoc.tvaNette)}</span>
                </div>
              </div>

              {/* Search bar */}
              <div className="w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Filtrer compte, tiers, libellé..."
                  value={fecSearchTerm}
                  onChange={(e) => setFecSearchTerm(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            {/* Entries Table */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400 z-10">
                  <tr>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-2">Jrn</th>
                    <th className="py-2.5 px-2">Compte</th>
                    <th className="py-2.5 px-3">Libellé écriture</th>
                    <th className="py-2.5 px-3">Tiers</th>
                    <th className="py-2.5 px-3 text-right">Débit</th>
                    <th className="py-2.5 px-3 text-right">Crédit</th>
                    <th className="py-2.5 px-3">Catégorie assignée</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[11px]">
                  {(() => {
                    const filteredEntries = viewingFecDoc.entries.filter((e) => {
                      if (!fecSearchTerm) return true;
                      const q = fecSearchTerm.toLowerCase();
                      return (
                        e.compteNum.toLowerCase().includes(q) ||
                        (e.compteLib && e.compteLib.toLowerCase().includes(q)) ||
                        e.ecritureLib.toLowerCase().includes(q) ||
                        (e.compAuxLib && e.compAuxLib.toLowerCase().includes(q)) ||
                        (e.category && e.category.toLowerCase().includes(q))
                      );
                    });
                    const MAX_ROWS = 500;
                    const visibleEntries = filteredEntries.slice(0, MAX_ROWS);
                    return (
                      <>
                        {visibleEntries.map((entry) => (
                          <tr
                            key={entry.id}
                            className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                              entry.isUnresolved ? "bg-amber-50/50 dark:bg-amber-950/20" : ""
                            }`}
                          >
                            <td className="py-2 px-3 whitespace-nowrap text-slate-600 dark:text-slate-400">
                              {fmtDate(entry.ecritureDate)}
                            </td>
                            <td className="py-2 px-2 whitespace-nowrap font-sans font-bold text-slate-500">
                              {entry.journalCode}
                            </td>
                            <td className="py-2 px-2 whitespace-nowrap font-bold text-slate-900 dark:text-white">
                              {entry.compteNum}
                            </td>
                            <td className="py-2 px-3 font-sans text-slate-800 dark:text-slate-200 max-w-[240px] truncate" title={entry.ecritureLib}>
                              {entry.ecritureLib}
                            </td>
                            <td className="py-2 px-3 font-sans text-slate-500 dark:text-slate-400 max-w-[140px] truncate" title={entry.compAuxLib || entry.compAuxNum}>
                              {entry.compAuxLib || entry.compAuxNum || "—"}
                            </td>
                            <td className="py-2 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                              {entry.debit > 0 ? fmtE(entry.debit) : ""}
                            </td>
                            <td className="py-2 px-3 text-right tabular-nums text-slate-700 dark:text-slate-300">
                              {entry.credit > 0 ? fmtE(entry.credit) : ""}
                            </td>
                            <td className="py-2 px-3 font-sans">
                              {entry.isUnresolved ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveUnresolvedFecEntry(entry);
                                    setSelectedFecCategory(entry.suggestedCategories?.[0] || "Achats et fonctionnement");
                                    setSelectedFecSubCategory("");
                                    setUnresolvedFecModalOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded-md hover:bg-amber-200 transition-colors cursor-pointer"
                                >
                                  <AlertTriangle size={11} /> À catégoriser
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                                  <span className="truncate max-w-[160px]">{entry.category}</span>
                                  {entry.subCategory && (
                                    <span className="text-[10px] text-slate-400 truncate max-w-[120px]">
                                      › {entry.subCategory}
                                    </span>
                                  )}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                        {filteredEntries.length > MAX_ROWS && (
                          <tr>
                            <td colSpan={8} className="py-3 px-4 text-center font-sans text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40">
                              Affichage limité aux {MAX_ROWS} premières écritures sur {filteredEntries.length.toLocaleString("fr-FR")}. Utilisez la barre de recherche ci-dessus pour filtrer un compte, un tiers ou un libellé précis.
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })()}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/40">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Conforme à l'article A.47 A-1 du Livre des procédures fiscales (FEC standard).
              </span>
              <button
                type="button"
                onClick={() => setViewingFecDoc(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Fermer la consultation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Catégorisation pour écriture FEC ambiguë (« Nous ne savons pas encore... ») */}
      {unresolvedFecModalOpen && activeUnresolvedFecEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertCircle size={20} />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Nous ne savons pas encore dans quelle catégorie classer cette écriture.
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Afin de conserver vos catégories officielles sans en créer d'inutiles, veuillez choisir la correspondance parmi vos catégories existantes.
                </p>
              </div>
            </div>

            {/* Entry Details */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Libellé comptable :</span>
                <span className="font-bold text-slate-900 dark:text-white text-right max-w-[260px] truncate" title={activeUnresolvedFecEntry.ecritureLib}>
                  {activeUnresolvedFecEntry.ecritureLib}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Fournisseur ou client :</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {activeUnresolvedFecEntry.compAuxLib || activeUnresolvedFecEntry.compAuxNum || "Non spécifié"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Montant :</span>
                <span className="font-black text-slate-900 dark:text-white text-sm">
                  {fmtE(Math.abs(activeUnresolvedFecEntry.montant || activeUnresolvedFecEntry.debit || activeUnresolvedFecEntry.credit))}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Compte comptable :</span>
                <span className="font-mono font-bold text-violet-600 dark:text-violet-400">
                  {activeUnresolvedFecEntry.compteNum} {activeUnresolvedFecEntry.compteLib ? `(${activeUnresolvedFecEntry.compteLib})` : ""}
                </span>
              </div>
            </div>

            {/* Quick Suggestions */}
            {activeUnresolvedFecEntry.suggestedCategories && activeUnresolvedFecEntry.suggestedCategories.length > 0 && (
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                  Catégories existantes suggérées :
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {activeUnresolvedFecEntry.suggestedCategories.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => {
                        setSelectedFecCategory(sug);
                        setSelectedFecSubCategory("");
                      }}
                      className={`text-xs px-2.5 py-1 rounded-lg border font-semibold transition-colors cursor-pointer ${
                        selectedFecCategory === sug
                          ? "bg-violet-600 text-white border-violet-600 shadow-xs"
                          : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                      }`}
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Category Select */}
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catégorie principale existante
                </label>
                <select
                  value={selectedFecCategory}
                  onChange={(e) => {
                    setSelectedFecCategory(e.target.value);
                    setSelectedFecSubCategory("");
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-violet-500 font-medium"
                >
                  <option value="">Sélectionnez une catégorie...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedFecCategory && (
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Sous-catégorie existante (optionnel)
                  </label>
                  <select
                    value={selectedFecSubCategory}
                    onChange={(e) => setSelectedFecSubCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-violet-500 font-medium"
                  >
                    <option value="">(Aucune sous-catégorie spécifique)</option>
                    {(
                      categories.find((c) => c.name === selectedFecCategory)?.subCategories || []
                    ).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Remember Rule Checkbox */}
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={rememberFecRule}
                  onChange={(e) => setRememberFecRule(e.target.checked)}
                  className="rounded text-violet-600 focus:ring-violet-500 w-4 h-4 cursor-pointer"
                />
                <span>Mémoriser la règle pour les prochaines écritures similaires de ce compte</span>
              </label>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setUnresolvedFecModalOpen(false);
                  setActiveUnresolvedFecEntry(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                Passer cette écriture
              </button>
              <button
                type="button"
                disabled={!selectedFecCategory}
                onClick={() => {
                  if (selectedFecCategory && activeUnresolvedFecEntry) {
                    classifyFecEntry(
                      activeUnresolvedFecEntry.id,
                      selectedFecCategory,
                      selectedFecSubCategory || undefined,
                      rememberFecRule
                    );
                  }
                }}
                className="px-5 py-2 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Valider la catégorisation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Manuel de Catégorisation Groupée */}
      {isBulkClassifyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <Tag size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Grouper et catégoriser les dépenses sélectionnées
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedUnclassifiedIds.size} opération{selectedUnclassifiedIds.size > 1 ? "s" : ""} sélectionnée{selectedUnclassifiedIds.size > 1 ? "s" : ""} · Total : <strong>{fmtE(selectedUnclassifiedTotal)}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkClassifyModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {/* List preview of selected */}
            <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-xs">
              {selectedUnclassifiedList.map((st) => (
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
                  value={bulkCategory}
                  onChange={(e) => {
                    setBulkCategory(e.target.value);
                    setBulkSubCategory("");
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Sélectionner une catégorie existante --</option>
                  <optgroup label="Dépenses & Achats">
                    {expenseCats.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Recettes & Ventes">
                    {incomeCats.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {bulkCategory && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Sous-catégorie (facultatif) :
                  </label>
                  <select
                    value={bulkSubCategory}
                    onChange={(e) => setBulkSubCategory(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Aucune sous-catégorie</option>
                    {(() => {
                      const currentCatObj = categories.find((c) => c.name.toLowerCase() === bulkCategory.toLowerCase());
                      const subs = currentCatObj?.subCategories && currentCatObj.subCategories.length > 0
                        ? currentCatObj.subCategories
                        : (CATEGORY_SUBCATEGORIES_CONFIG[bulkCategory as keyof typeof CATEGORY_SUBCATEGORIES_CONFIG] || []);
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
                  checked={bulkRememberRule}
                  onChange={(e) => setBulkRememberRule(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 mt-0.5"
                />
                <span>Mémoriser automatiquement les règles pour les futurs relevés importés</span>
              </label>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsBulkClassifyModalOpen(false)}
                className="px-4 py-2 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={!bulkCategory}
                onClick={handleBulkClassifySubmit}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
              >
                <Check size={14} />
                <span>Valider pour les {selectedUnclassifiedIds.size} opérations</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
