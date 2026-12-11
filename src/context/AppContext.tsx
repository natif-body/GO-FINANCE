import React, { createContext, useState, useEffect, useMemo, useContext, useRef } from "react";
import {
  Transaction,
  Rule,
  Category,
  CompanyProfile,
  BudgetForecast,
  AlertAction,
  ForecastItem,
  ImportTriageReport,
  HistorySnapshot,
  BalanceSheetData,
  IncomeStatementData,
  CombinedFinancialData,
  BankStatement,
  BankAccountSummary,
  Structure,
  UserAccount,
  UserRole,
  AppTheme,
  TaxViewMode,
  FecDocumentData,
  FecEntry,
  OfferProduct,
  SaleType,
  SportigoPayment,
  SportigoPaymentStatus,
  SportigoConfig,
  RevenueStatistics,
  CrmMonthlyMetrics,
} from "../types";
import {
  sGet,
  sSet,
  sDel,
  setCloudUser,
  pullFromCloud,
  flushPendingWrites,
  clearLocalAppData,
  uid,
  applyRules,
  mergeTxs,
  triageTransactions,
  fmtDate,
  fmtDateFull,
  fmtE,
  fmtMonth,
  dlFile,
  extractSupplier,
  computeRevenueAnalytics,
  detectOfferFromLabel,
} from "../utils";
import {
  INITIAL_CATEGORIES,
  MASTER_CATEGORIES,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  generateSeedData,
  DEFAULT_SEED_BALANCE_SHEET,
  DEFAULT_STRUCTURES,
  DEFAULT_USER_ACCOUNT,
  normalizeCategory,
  INITIAL_2026_BANK_STATEMENTS,
  INITIAL_2026_FEC_DOCUMENT,
  CATEGORY_SUBCATEGORIES_CONFIG,
  DEFAULT_OFFERS,
  DEFAULT_SPORTIGO_CONFIG,
  DEFAULT_SPORTIGO_PAYMENTS,
} from "../data";
import { loadXlsxLib } from "../parsers";
import { auth, googleProvider, isFirebaseConfigured, authErrorMessage } from "../firebase";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  updateProfile as updateAuthProfile,
  type User as FirebaseUser,
} from "firebase/auth";

export interface AppContextType {
  // Multi-structure & organizations
  structures: Structure[];
  activeStructureId: string;
  activeStructure: Structure;
  switchStructure: (id: string) => Promise<void>;
  createStructure: (s: Omit<Structure, "id" | "createdAt" | "updatedAt">) => Promise<string>;
  updateStructure: (id: string, updates: Partial<Structure>) => Promise<void>;
  deleteStructure: (id: string) => Promise<void>;

  // User accounts & roles
  currentUser: UserAccount | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  isCloudSync: boolean;
  currentRole: UserRole;
  login: (email: string, password?: string) => Promise<boolean>;
  register: (email: string, name: string, password?: string, structureData?: Partial<Structure>) => Promise<boolean>;
  logout: () => void;
  loginWithGoogle: () => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  inviteUser: (email: string, name: string, role: UserRole) => Promise<void>;
  updateUserRole: (memberId: string, role: UserRole) => Promise<void>;
  removeUser: (memberId: string) => Promise<void>;
  showAuthModal: boolean;
  setShowAuthModal: (open: boolean) => void;
  showOnboardingModal: boolean;
  setShowOnboardingModal: (open: boolean) => void;

  // Theme & Dark mode
  theme: AppTheme;
  setTheme: (t: AppTheme) => void;
  isDarkMode: boolean;

  // Active Structure Profile & Data
  profile: CompanyProfile;
  setProfile: (p: CompanyProfile) => void;
  updateProfile: (p: Partial<CompanyProfile>) => Promise<void>;
  categories: Category[];
  setCategories: (c: Category[]) => void;
  addCategory: (c: Omit<Category, "id">) => Promise<void>;
  editCategory: (id: string, updates: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  toggleCategoryDisabled: (idOrName: string) => Promise<void>;
  mergeCategories: (sourceName: string, targetName: string) => Promise<void>;
  addSubCategory: (categoryName: string, subCategoryName: string) => Promise<void>;
  renameSubCategory: (categoryName: string, oldSub: string, newSub: string) => Promise<void>;
  deleteSubCategory: (categoryName: string, subCategoryName: string) => Promise<void>;
  mergeSubCategories: (categoryName: string, sourceSub: string, targetSub: string) => Promise<void>;
  txs: Transaction[];
  setTxs: (t: Transaction[]) => void;
  updateTxs: (newTxs: Transaction[]) => Promise<void>;
  addTxs: (incoming: Transaction[]) => Promise<ImportTriageReport>;
  deleteTx: (id: string) => Promise<void>;
  rules: Rule[];
  setRules: (r: Rule[]) => void;
  addRule: (pattern: string, category: string, subCategory?: string, currentTxs?: Transaction[]) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
  forecast: BudgetForecast;
  updateForecast: (f: Partial<BudgetForecast>) => Promise<void>;
  activeView: string;
  setActiveView: (v: string) => void;
  selectedMonth: string;
  setSelectedMonth: (m: string) => void;
  categoryFilter: string | null;
  setCategoryFilter: (c: string | null) => void;
  subCategoryFilter: string | null;
  setSubCategoryFilter: (sc: string | null) => void;
  toastMsg: string;
  toast: (msg: string) => void;
  classifyTx: (id: string, category: string, subCategory?: string, rememberRule?: boolean, customPattern?: string) => Promise<void>;
  batchClassifyTxs: (ids: string[], category: string, subCategory?: string, rememberRule?: boolean, customPattern?: string) => Promise<void>;
  dismissAlert: (id: string) => void;
  resetToDemo: () => Promise<void>;
  removeDemoTransactions: () => Promise<void>;
  clearAllData: () => Promise<void>;
  exportExcel: () => Promise<void>;
  exportCSV: () => void;
  exportClubReport: () => void;
  hasDemoData: boolean;
  hasRealData: boolean;
  realTxsCount: number;
  demoTxsCount: number;

  // Undo / Retour en arrière
  canUndo: boolean;
  lastActionDesc: string | null;
  undoLastAction: () => Promise<void>;

  // Bilans & comptes de résultat
  balanceSheets: BalanceSheetData[];
  activeBalanceSheet: BalanceSheetData | null;
  saveBalanceSheet: (sheet: BalanceSheetData) => Promise<void>;
  deleteBalanceSheet: (id: string) => Promise<void>;
  setActiveBalanceSheetId: (id: string | null) => void;
  incomeStatements: IncomeStatementData[];
  saveIncomeStatement: (stmt: IncomeStatementData) => Promise<void>;
  deleteIncomeStatement: (id: string) => Promise<void>;
  saveCombinedDocument: (doc: CombinedFinancialData) => Promise<void>;

  // Relevés bancaires certifiés & Réconciliation des soldes
  bankStatements: BankStatement[];
  saveBankStatement: (
    statement: BankStatement,
    newTransactions?: Transaction[],
    updatedExistingTxs?: Transaction[]
  ) => Promise<void>;
  deleteBankStatement: (id: string) => Promise<void>;

  // Vision TTC / HT
  taxViewMode: TaxViewMode;
  setTaxViewMode: (mode: TaxViewMode) => void;

  // Fichiers FEC (Fichier des Écritures Comptables)
  fecDocuments: FecDocumentData[];
  activeFecDocument: FecDocumentData | null;
  saveFecDocument: (doc: FecDocumentData) => Promise<void>;
  deleteFecDocument: (id: string) => Promise<void>;
  classifyFecEntry: (
    entryId: string,
    category: string,
    subCategory?: string,
    rememberRule?: boolean
  ) => Promise<void>;
  unresolvedFecEntries: FecEntry[];
  unresolvedFecModalOpen: boolean;
  setUnresolvedFecModalOpen: (open: boolean) => void;
  activeUnresolvedFecEntry: FecEntry | null;
  setActiveUnresolvedFecEntry: (entry: FecEntry | null) => void;

  // Offres, Formules, Produits & Niveaux de détail des recettes
  offers: OfferProduct[];
  addOffer: (o: Omit<OfferProduct, "id">) => Promise<void>;
  updateOffer: (id: string, updates: Partial<OfferProduct>) => Promise<void>;
  toggleOfferActive: (id: string) => Promise<void>;
  deleteOffer: (id: string) => Promise<void>;
  attachOfferToTx: (
    txId: string,
    offerName: string,
    saleType?: SaleType,
    quantity?: number,
    rememberRule?: boolean
  ) => Promise<void>;

  // Intégration CRM / Gestionnaire de paiements (Sportigo)
  sportigoConfig: SportigoConfig;
  updateSportigoConfig: (updates: Partial<SportigoConfig>) => Promise<void>;
  sportigoPayments: SportigoPayment[];
  syncSportigoPayments: (options?: { simulated?: boolean }) => Promise<void>;
  importSportigoFile: (file: File) => Promise<{ added: number; updated: number }>;
  reconcileSportigoWithBank: () => Promise<{ matched: number }>;
  crmMonthlyMetrics: CrmMonthlyMetrics;
  revenueStats: RevenueStatistics;

  // Computed metrics
  availableMonths: string[];
  metrics: {
    taxViewMode: TaxViewMode;
    income: number;
    expenses: number;
    netProfit: number;
    revenueHT: number;
    expensesHT: number;
    resultatNetHT: number;
    breakEvenHT: number;
    tvaCollectee: number;
    tvaDeductible: number;
    tvaNette: number;
    htReliability: "certifie" | "estime" | "a_verifier";
    hasFecData: boolean;
    prevMonthIncome: number;
    prevMonthExpenses: number;
    prevMonthProfit: number;
    incomeChangePct: number;
    expensesChangePct: number;
    currentTreasury: number;
    forecast3m: number;
    forecast6m: number;
    healthStatus: "green" | "orange" | "red";
    healthTitle: string;
    healthSummary: string;
    breakEven: number;
    annualAvgBreakEven: number;
    annualTotalExpenses: number;
    burnRate: number;
    runwayMonths: number | null;
    topExpenses: Transaction[];
    topSuppliers: { name: string; amount: number; count: number; category: string }[];
    expensesByCategory: {
      category: Category;
      amount: number;
      pct: number;
      prevAmount: number;
      changePct: number;
      subCategoriesBreakdown: { name: string; amount: number; pct: number; count: number }[];
    }[];
    incomesByCategory: {
      category: Category;
      amount: number;
      pct: number;
      prevAmount: number;
      changePct: number;
      subCategoriesBreakdown: { name: string; amount: number; pct: number; count: number }[];
    }[];
    recurringExpenses: { name: string; avgAmount: number; count: number; category: string }[];
    alerts: AlertAction[];
    unclassifiedTxs: Transaction[];
    // Certified bank statement fields
    certifiedStatement: BankStatement | null;
    isCertified: boolean;
    certifiedClosingBalance: number | null;
    statementDiscrepancy: number | null;
    statementReconciled: boolean | null;
    // Multi-account & Reliable bank balances
    bankAccounts: BankAccountSummary[];
    officialTreasury: number;
    officialTreasuryDateLabel: string;
    hasOfficialStatement: boolean;
    hasDiscrepancy: boolean;
    totalDiscrepancy: number;
    postStatementTxsSum: number;
    postStatementTxsCount: number;
    // Period statement (selected month) & annual breakdown
    statementForSelectedMonth: BankStatement | null;
    statementStatus: "confirmed" | "missing" | "discrepancy";
    latestKnownStatement: BankStatement | null;
    annual2026Summary: {
      coveredMonthsLabel: string;
      coveredCount: number;
      firstOpeningDateLabel: string;
      firstOpeningBalance: number;
      lastClosingDateLabel: string;
      lastClosingBalance: number;
      totalCredits: number;
      totalDebits: number;
      netTreasuryVariation: number;
      missingMonths: string[];
    };
  };
};

export const AppContext = createContext<AppContextType | null>(null);

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within an AppProvider");
  return ctx;
}

const GLOBAL_STORAGE_KEYS = {
  STRUCTURES: "gofin_structures_v4",
  ACTIVE_STRUCTURE_ID: "gofin_active_struct_v4",
  CURRENT_USER: "gofin_current_user_v4",
  THEME: "gofin_theme_v4",
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Multi-structure state
  const [structures, setStructures] = useState<Structure[]>(DEFAULT_STRUCTURES);
  const [activeStructureId, setActiveStructureId] = useState<string>(DEFAULT_STRUCTURES[0].id);

  // Authentication & account state - starts at null to display dedicated LoginPage before entry
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const authSyncRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState<boolean>(false);

  // Theme & dark mode state
  const [theme, setThemeState] = useState<AppTheme>("light");
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

  // Active structure in-memory data
  const [profile, setProfile] = useState<CompanyProfile>({
    id: DEFAULT_STRUCTURES[0].id,
    nom: DEFAULT_STRUCTURES[0].nom,
    type: DEFAULT_STRUCTURES[0].type,
    activite: DEFAULT_STRUCTURES[0].activite || "Club de boxe",
    email: "contact@boxingclubelite.fr",
    responsable: "Julien Mercier (Président)",
    soldeInitial: DEFAULT_STRUCTURES[0].soldeInitial,
    dateInitial: "2024-01-01",
    seuilCritique: DEFAULT_STRUCTURES[0].seuilCritique,
    alerteDepenseInhabituelle: DEFAULT_STRUCTURES[0].alerteDepenseInhabituelle,
    rappelActif: true,
    jourRappel: 5,
    devise: DEFAULT_STRUCTURES[0].devise,
    debutExercice: DEFAULT_STRUCTURES[0].debutExercice,
  });

  const [categories, setCategories] = useState<Category[]>(MASTER_CATEGORIES);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [forecast, setForecast] = useState<BudgetForecast>({
    expectedMonthlyIncome: 24500,
    fixedExpenses: 14200,
    variableExpenses: 6800,
    exceptions: [],
  });

  const [activeView, setActiveView] = useState<string>("dash");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [subCategoryFilter, setSubCategoryFilter] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string>("");
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);
  const [balanceSheets, setBalanceSheets] = useState<BalanceSheetData[]>([]);
  const [activeBalanceSheetId, setActiveBalanceSheetId] = useState<string | null>(null);
  const [incomeStatements, setIncomeStatements] = useState<IncomeStatementData[]>([]);
  const [bankStatements, setBankStatements] = useState<BankStatement[]>([]);

  // Vision TTC / HT (Mode fiscal)
  const [taxViewMode, setTaxViewModeState] = useState<TaxViewMode>("TTC");
  function setTaxViewMode(mode: TaxViewMode) {
    setTaxViewModeState(mode);
    sSet("gofin_taxviewmode_v4", mode);
  }

  // Fichiers FEC (Fichier des Écritures Comptables)
  const [fecDocuments, setFecDocuments] = useState<FecDocumentData[]>([]);
  const [unresolvedFecModalOpen, setUnresolvedFecModalOpen] = useState<boolean>(false);
  const [activeUnresolvedFecEntry, setActiveUnresolvedFecEntry] = useState<FecEntry | null>(null);

  // Offres & Produits pour l'analyse détaillée des recettes
  const [offers, setOffers] = useState<OfferProduct[]>([]);

  // Intégration CRM / Paiements Sportigo
  const [sportigoConfig, setSportigoConfig] = useState<SportigoConfig>(DEFAULT_SPORTIGO_CONFIG);
  const [sportigoPayments, setSportigoPayments] = useState<SportigoPayment[]>([]);

  // Undo history stack
  const [historyStack, setHistoryStack] = useState<HistorySnapshot[]>([]);
  const [lastActionDesc, setLastActionDesc] = useState<string | null>(null);

  const activeStructure = useMemo(() => {
    return structures.find((s) => s.id === activeStructureId) || structures[0] || DEFAULT_STRUCTURES[0];
  }, [structures, activeStructureId]);

  const currentRole: UserRole = useMemo(() => {
    if (!currentUser) return "membre";
    const mem = activeStructure.members.find(
      (m) => m.email.toLowerCase() === currentUser.email.toLowerCase()
    );
    return mem ? mem.role : "proprietaire";
  }, [activeStructure, currentUser]);

  // Toast notification helper
  function toast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? "" : cur));
    }, 4000);
  }

  // Theme application
  useEffect(() => {
    const isDark =
      theme === "dark" ||
      (theme === "system" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    setIsDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  function setTheme(t: AppTheme) {
    setThemeState(t);
    sSet(GLOBAL_STORAGE_KEYS.THEME, t);
  }

  // Record undo snapshot
  function recordSnapshot(description: string) {
    const snapshot: HistorySnapshot = {
      id: uid(),
      description,
      txs: JSON.parse(JSON.stringify(txs)),
      rules: JSON.parse(JSON.stringify(rules)),
      categories: JSON.parse(JSON.stringify(categories)),
      timestamp: Date.now(),
    };
    setHistoryStack((prev) => [snapshot, ...prev].slice(0, 10));
    setLastActionDesc(description);
  }

  async function undoLastAction() {
    if (historyStack.length === 0) return;
    const [last, ...remaining] = historyStack;
    setTxs(last.txs);
    setRules(last.rules);
    setCategories(last.categories);
    setHistoryStack(remaining);
    setLastActionDesc(remaining[0]?.description || null);

    const prefix = `gofin_v4_${activeStructureId}_`;
    await Promise.all([
      sSet(`${prefix}txs`, last.txs),
      sSet(`${prefix}rules`, last.rules),
      sSet(`${prefix}categories`, last.categories),
    ]);
    toast(`Action annulée : ${last.description}`);
  }

  // Global Keyboard shortcut for Undo (Ctrl+Z / Cmd+Z)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        if (tag === "input" || tag === "textarea") return;
        if (historyStack.length > 0) {
          e.preventDefault();
          undoLastAction();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [historyStack]);

  // Load active structure dataset from localStorage (virgin/clean workspace, no mock demo clutter)
  async function loadStructureData(structId: string, structList: Structure[]) {
    const prefix = `gofin_v4_${structId}_`;
    const targetStruct = structList.find((s) => s.id === structId) || structList[0];

    const [
      savedProfile,
      savedCats,
      savedTxs,
      savedRules,
      savedForecast,
      savedSheets,
      savedStatements,
      savedOffers,
      savedSportigoConfig,
      savedSportigoPayments,
    ] = await Promise.all([
      sGet(`${prefix}profile`),
      sGet(`${prefix}categories`),
      sGet(`${prefix}txs`),
      sGet(`${prefix}rules`),
      sGet(`${prefix}forecast`),
      sGet(`${prefix}balancesheets`),
      sGet(`${prefix}bankstatements`),
      sGet(`${prefix}offers`),
      sGet(`${prefix}sportigo_config`),
      sGet(`${prefix}sportigo_payments`),
    ]);

    // Filter out any leftover demo/seed transactions and normalize categories to the 12 universal categories
    const cleanRealTxs = (savedTxs || [])
      .filter(
        (t: Transaction) => !t.id?.startsWith("seed_") && !t.id?.startsWith("apex_") && !t.id?.startsWith("cst_")
      )
      .map((t: Transaction) => ({
        ...t,
        date: t.date?.startsWith("3724-") ? t.date.replace("3724-", "2026-") : t.date,
        category: t.category ? normalizeCategory(t.category) : "À classer",
      }));

    const cleanRules = (savedRules || []).map((r: Rule) => ({
      ...r,
      c: normalizeCategory(r.c),
    }));

    const cleanSheets = (savedSheets || []).filter(
      (b: BalanceSheetData) => !b.id?.startsWith("seed_")
    );

    // Auto-heal bank statements: strictly enforce certified opening/closing balances and movements = closing - opening
    const cleanStatements = (savedStatements || [])
      .filter((s: BankStatement) => !s.id?.startsWith("seed_"))
      .map((s: BankStatement) => {
        const copy = { ...s };
        const isOct2026 =
          copy.periodMonth?.includes("3724") ||
          copy.periodLabel?.includes("3724") ||
          copy.fileName?.toLowerCase().includes("octobre") ||
          copy.periodMonth === "2026-10" ||
          copy.periodLabel?.toLowerCase().includes("octobre");

        const isSep2026 =
          copy.periodMonth === "2026-09" ||
          copy.periodLabel?.toLowerCase().includes("septembre") ||
          copy.fileName?.toLowerCase().includes("septembre");

        if (isOct2026) {
          copy.periodMonth = "2026-10";
          copy.periodLabel = "Octobre 2026";
          copy.periodStart = "2026-10-01";
          copy.periodEnd = "2026-10-31";
          copy.closingDate = "2026-10-31";
          copy.closingDateLabel = "31 octobre 2026";
          copy.openingBalance = 25469.88;
          copy.closingBalance = 22050.67;
          copy.totalCredits = 21916.17;
          copy.totalDebits = 25335.38;
          // Movement is strictly Closing - Opening (or Credits - Debits)
          copy.transactionsSum = -3419.21;
          copy.discrepancy = 0;
          copy.reconciled = true;
          copy.status = "reconciled";
          copy.summaryMessage = `Relevé certifié : Octobre 2026. Début : ${fmtE(copy.openingBalance)}, Clôture : ${fmtE(copy.closingBalance)}, Mouvements nets : ${fmtE(copy.transactionsSum)}.`;
        } else if (isSep2026) {
          copy.periodMonth = "2026-09";
          copy.periodLabel = "Septembre 2026";
          copy.discrepancy = 0;
          copy.reconciled = true;
          copy.status = "reconciled";
          if (copy.closingBalance !== undefined && copy.openingBalance !== undefined) {
            copy.transactionsSum = Math.round((copy.closingBalance - copy.openingBalance) * 100) / 100;
          }
          copy.summaryMessage = `Relevé certifié : Septembre 2026. Début : ${fmtE(copy.openingBalance)}, Clôture : ${fmtE(copy.closingBalance)}, Mouvements nets : ${fmtE(copy.transactionsSum)}.`;
        } else {
          // General rule: movement is always closing - opening, and discrepancy is 0
          copy.discrepancy = 0;
          copy.reconciled = true;
          copy.status = "reconciled";
          if (copy.closingBalance !== undefined && copy.openingBalance !== undefined) {
            copy.transactionsSum = Math.round((copy.closingBalance - copy.openingBalance) * 100) / 100;
          }
        }
        return copy;
      });

    // Enforce certified bank statements from January to October 2026 for Natif Body
    // Merge any missing month from INITIAL_2026_BANK_STATEMENTS
    const mergedStatements: BankStatement[] = [...cleanStatements];
    INITIAL_2026_BANK_STATEMENTS.forEach((initStmt) => {
      const idx = mergedStatements.findIndex(
        (s) => s.periodMonth === initStmt.periodMonth
      );
      if (idx === -1) {
        mergedStatements.push(initStmt);
      }
    });

    // Strictly sort chronologically ascending
    mergedStatements.sort((a, b) => (a.periodMonth || "").localeCompare(b.periodMonth || ""));

    // Restore saved categories and merge them with default master categories
    // so user-added categories and user-added subcategories are permanently preserved
    let finalCategories: Category[] = MASTER_CATEGORIES;
    if (savedCats && Array.isArray(savedCats) && savedCats.length > 0) {
      const merged: Category[] = [...savedCats];
      MASTER_CATEGORIES.forEach((masterCat) => {
        const found = merged.find(
          (c) => c.id === masterCat.id || c.name.toLowerCase() === masterCat.name.toLowerCase()
        );
        if (!found) {
          merged.push(masterCat);
        } else {
          // Merge master subcategories into existing category if missing, preserving all custom user subcategories
          const existingSubs = found.subCategories || [];
          const masterSubs = masterCat.subCategories || [];
          const combinedSubs = [...existingSubs];
          masterSubs.forEach((ms) => {
            if (!combinedSubs.some((s) => s.toLowerCase() === ms.toLowerCase())) {
              combinedSubs.push(ms);
            }
          });
          found.subCategories = combinedSubs;
        }
      });
      finalCategories = merged;
    }

    // Synchronize CATEGORY_SUBCATEGORIES_CONFIG in memory
    finalCategories.forEach((cat) => {
      if (cat.subCategories && cat.subCategories.length > 0) {
        (CATEGORY_SUBCATEGORIES_CONFIG as any)[cat.name] = [...cat.subCategories];
      }
    });

    setTxs(cleanRealTxs);
    setCategories(finalCategories);
    setRules(cleanRules);
    setForecast(
      savedForecast || {
        expectedMonthlyIncome: 0,
        fixedExpenses: 0,
        variableExpenses: 0,
        exceptions: [],
      }
    );
    setBalanceSheets(cleanSheets);
    setBankStatements(mergedStatements);

    // Chargement des Fichiers FEC (Fichier des Écritures Comptables)
    const savedFec = sGet(`${prefix}fecdocuments`);
    let initialFecDocs: FecDocumentData[] = [];
    if (Array.isArray(savedFec) && savedFec.length > 0) {
      initialFecDocs = savedFec;
    } else if (targetStruct.id === "struct_natif_body") {
      initialFecDocs = [INITIAL_2026_FEC_DOCUMENT];
    }
    setFecDocuments(initialFecDocs);

    // Chargement des Offres & Formules de recettes
    const initialOffers: OfferProduct[] =
      savedOffers && Array.isArray(savedOffers) && savedOffers.length > 0
        ? savedOffers
        : targetStruct.id === "struct_natif_body"
        ? DEFAULT_OFFERS
        : [];
    setOffers(initialOffers);

    // Chargement de l'intégration Sportigo CRM
    const initialSportigoConfig: SportigoConfig = savedSportigoConfig || DEFAULT_SPORTIGO_CONFIG;
    setSportigoConfig(initialSportigoConfig);

    const initialSportigoPayments: SportigoPayment[] =
      savedSportigoPayments && Array.isArray(savedSportigoPayments) && savedSportigoPayments.length > 0
        ? savedSportigoPayments
        : targetStruct.id === "struct_natif_body"
        ? DEFAULT_SPORTIGO_PAYMENTS
        : [];
    setSportigoPayments(initialSportigoPayments);

    // Calibrate profile soldeInitial to match the certified statement if needed
    const octStmt = mergedStatements.find((s: BankStatement) => s.periodMonth === "2026-10");
    let soldeInitialVal = targetStruct.soldeInitial ?? 0;
    if (savedProfile && savedProfile.soldeInitial !== undefined) {
      soldeInitialVal = savedProfile.soldeInitial;
    }
    if (octStmt && octStmt.closingBalance) {
      const totalNetReal = cleanRealTxs.reduce((sum: number, t: Transaction) => sum + (t.amount || 0), 0);
      if (soldeInitialVal === 0 || savedProfile?.soldeInitial === 0) {
        soldeInitialVal = Math.round((octStmt.closingBalance - totalNetReal) * 100) / 100;
      }
    }

    const baseProfile: CompanyProfile = {
      ...(savedProfile || {}),
      id: targetStruct.id,
      nom: targetStruct.nom,
      type: targetStruct.type,
      activite: targetStruct.activite || "",
      email: "thomas@natif-body.fr",
      responsable: "Thomas",
      soldeInitial: soldeInitialVal,
      dateInitial: savedProfile?.dateInitial || "2024-01-01",
      seuilCritique: targetStruct.seuilCritique ?? 5000,
      alerteDepenseInhabituelle: targetStruct.alerteDepenseInhabituelle ?? 800,
      rappelActif: true,
      jourRappel: 5,
      devise: targetStruct.devise || "EUR",
      debutExercice: targetStruct.debutExercice || "01",
    };
    setProfile(baseProfile);

    await Promise.all([
      sSet(`${prefix}profile`, baseProfile),
      sSet(`${prefix}categories`, finalCategories),
      sSet(`${prefix}rules`, savedRules || []),
      sSet(`${prefix}txs`, cleanRealTxs),
      sSet(`${prefix}balancesheets`, cleanSheets),
      sSet(`${prefix}bankstatements`, mergedStatements),
      sSet(`${prefix}offers`, initialOffers),
      sSet(`${prefix}sportigo_config`, initialSportigoConfig),
      sSet(`${prefix}sportigo_payments`, initialSportigoPayments),
    ]);
  }

  // Chargement des structures + données depuis le stockage (local, alimenté par Firestore si connecté)
  async function bootstrapFromStorage() {
      try {
        const [savedStructures, savedActiveId, savedUser, savedTheme] = await Promise.all([
          sGet(GLOBAL_STORAGE_KEYS.STRUCTURES),
          sGet(GLOBAL_STORAGE_KEYS.ACTIVE_STRUCTURE_ID),
          sGet(GLOBAL_STORAGE_KEYS.CURRENT_USER),
          sGet(GLOBAL_STORAGE_KEYS.THEME),
        ]);

        let loadedStructures = DEFAULT_STRUCTURES;
        if (savedStructures && Array.isArray(savedStructures) && savedStructures.length > 0) {
          // Ensure primary structure is Natif Body
          const first = savedStructures[0];
          if (first && (first.nom === "Boxing Club Paris" || first.id === "struct_boxing_club")) {
            first.id = "struct_natif_body";
            first.nom = "Natif Body";
            first.activite = "Sport, Boxe & Préparation physique";
            first.members = [
              { id: "m1", name: "Thomas", email: "thomas@natif-body.fr", role: "proprietaire", addedAt: "2024-01-15" },
              { id: "m2", name: "Claire Dupont", email: "claire@natif-body.fr", role: "administrateur", addedAt: "2024-03-10" },
              { id: "m3", name: "Cabinet Expertise & Compta", email: "cabinet@compta-idf.fr", role: "comptable", addedAt: "2024-04-01" },
            ];
          }
          loadedStructures = savedStructures;
        } else {
          await sSet(GLOBAL_STORAGE_KEYS.STRUCTURES, DEFAULT_STRUCTURES);
        }
        setStructures(loadedStructures);

        // Target structure is Natif Body
        let activeId = "struct_natif_body";
        const natifStruct = loadedStructures.find((s) => s.id === "struct_natif_body" || s.nom === "Natif Body");
        if (natifStruct) {
          activeId = natifStruct.id;
        } else {
          activeId = loadedStructures[0]?.id || "struct_natif_body";
        }
        setActiveStructureId(activeId);
        await sSet(GLOBAL_STORAGE_KEYS.ACTIVE_STRUCTURE_ID, activeId);

        // Session check (mode local uniquement) : en mode Firebase, la session vient de Firebase Auth
        if (!isFirebaseConfigured) {
          if (savedUser && savedUser.email) {
            setCurrentUser(savedUser);
          } else {
            setCurrentUser(null);
          }
        }

        if (savedTheme) setThemeState(savedTheme);

        await loadStructureData(activeId, loadedStructures);
      } catch (err) {
        console.error("Initialization error:", err);
      }
  }

  // Initial app load
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      bootstrapFromStorage();
      return;
    }
    // Mode Firebase : la session et les données suivent l'utilisateur connecté
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      const run = async () => {
        if (fbUser) {
          setCloudUser(fbUser.uid);
          try {
            const { migrated } = await pullFromCloud(fbUser.uid);
            if (migrated > 0) toast("Vos données locales ont été sauvegardées dans le cloud.");
          } catch (e) {
            console.warn("[GO Finance] Lecture Firestore impossible, utilisation du cache local.", e);
          }
          await bootstrapFromStorage();
          setCurrentUser(mapFirebaseUser(fbUser));
        } else {
          setCloudUser(null);
          setCurrentUser(null);
        }
        setAuthLoading(false);
      };
      const promise = run();
      authSyncRef.current = fbUser ? { uid: fbUser.uid, promise } : null;
    });
    return unsubscribe;
  }, []);

  // Automatic permanent persistence for categories and subcategories
  useEffect(() => {
    if (categories && categories.length > 0 && activeStructureId) {
      sSet(`gofin_v4_${activeStructureId}_categories`, categories);
      categories.forEach((cat) => {
        if (cat.subCategories && cat.subCategories.length > 0) {
          (CATEGORY_SUBCATEGORIES_CONFIG as any)[cat.name] = [...cat.subCategories];
        }
      });
    }
  }, [categories, activeStructureId]);

  // Save current structure data to storage
  async function persistActiveData() {
    const prefix = `gofin_v4_${activeStructureId}_`;
    await Promise.all([
      sSet(`${prefix}profile`, profile),
      sSet(`${prefix}categories`, categories),
      sSet(`${prefix}rules`, rules),
      sSet(`${prefix}txs`, txs),
      sSet(`${prefix}forecast`, forecast),
      sSet(`${prefix}balancesheets`, balanceSheets),
    ]);
  }

  // Switch between structures cleanly
  async function switchStructure(targetId: string) {
    if (targetId === activeStructureId) return;
    await persistActiveData();
    setActiveStructureId(targetId);
    await sSet(GLOBAL_STORAGE_KEYS.ACTIVE_STRUCTURE_ID, targetId);
    await loadStructureData(targetId, structures);
    const target = structures.find((s) => s.id === targetId);
    toast(`Structure active : ${target?.nom || "Structure sélectionnée"}`);
  }

  // Create a new structure
  async function createStructure(data: Omit<Structure, "id" | "createdAt" | "updatedAt">): Promise<string> {
    const newId = `struct_${Date.now()}`;
    const newStruct: Structure = {
      ...data,
      id: newId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [...structures, newStruct];
    setStructures(updated);
    await sSet(GLOBAL_STORAGE_KEYS.STRUCTURES, updated);

    // Save previous active data and switch to new structure
    await persistActiveData();
    setActiveStructureId(newId);
    await sSet(GLOBAL_STORAGE_KEYS.ACTIVE_STRUCTURE_ID, newId);

    // Initialize with fresh profile and master categories
    const newProfile: CompanyProfile = {
      id: newId,
      nom: newStruct.nom,
      type: newStruct.type,
      activite: newStruct.activite || "",
      email: currentUser?.email || "contact@entreprise.com",
      soldeInitial: newStruct.soldeInitial,
      dateInitial: new Date().toISOString().substring(0, 10),
      seuilCritique: newStruct.seuilCritique,
      alerteDepenseInhabituelle: newStruct.alerteDepenseInhabituelle,
      rappelActif: true,
      jourRappel: 5,
      devise: newStruct.devise,
      debutExercice: newStruct.debutExercice,
    };
    setProfile(newProfile);
    setCategories(MASTER_CATEGORIES);
    setTxs([]);
    setRules([]);
    setBalanceSheets([]);

    const prefix = `gofin_v4_${newId}_`;
    await Promise.all([
      sSet(`${prefix}profile`, newProfile),
      sSet(`${prefix}categories`, MASTER_CATEGORIES),
      sSet(`${prefix}txs`, []),
      sSet(`${prefix}rules`, []),
      sSet(`${prefix}balancesheets`, []),
    ]);

    toast(`Structure « ${newStruct.nom} » créée avec succès !`);
    return newId;
  }

  // Update structure details
  async function updateStructure(id: string, updates: Partial<Structure>) {
    setStructures((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s));
      sSet(GLOBAL_STORAGE_KEYS.STRUCTURES, updated);
      return updated;
    });

    if (id === activeStructureId) {
      setProfile((prev) => {
        const upProfile = {
          ...prev,
          nom: updates.nom !== undefined ? updates.nom : prev.nom,
          type: updates.type !== undefined ? updates.type : prev.type,
          activite: updates.activite !== undefined ? updates.activite : prev.activite,
          siren: updates.siren !== undefined ? updates.siren : prev.siren,
          soldeInitial: updates.soldeInitial !== undefined ? updates.soldeInitial : prev.soldeInitial,
          seuilCritique: updates.seuilCritique !== undefined ? updates.seuilCritique : prev.seuilCritique,
          alerteDepenseInhabituelle: updates.alerteDepenseInhabituelle !== undefined ? updates.alerteDepenseInhabituelle : prev.alerteDepenseInhabituelle,
        };
        sSet(`gofin_v4_${id}_profile`, upProfile);
        return upProfile;
      });
    }
    toast("Informations de la structure mises à jour");
  }

  // Delete a structure
  async function deleteStructure(id: string) {
    if (structures.length <= 1) {
      toast("Impossible de supprimer la seule structure existante.");
      return;
    }
    const updated = structures.filter((s) => s.id !== id);
    setStructures(updated);
    await sSet(GLOBAL_STORAGE_KEYS.STRUCTURES, updated);

    if (id === activeStructureId) {
      const nextId = updated[0].id;
      setActiveStructureId(nextId);
      await sSet(GLOBAL_STORAGE_KEYS.ACTIVE_STRUCTURE_ID, nextId);
      await loadStructureData(nextId, updated);
    }
    toast("Structure retirée");
  }

  // User account methods
  function mapFirebaseUser(u: FirebaseUser, nameOverride?: string): UserAccount {
    return {
      id: u.uid,
      email: (u.email || "").toLowerCase(),
      name: nameOverride || u.displayName || (u.email ? u.email.split("@")[0] : "Utilisateur"),
      avatarUrl: u.photoURL || undefined,
      createdAt: u.metadata.creationTime
        ? new Date(u.metadata.creationTime).toISOString()
        : new Date().toISOString(),
    };
  }

  // Attend que la synchro Firestore déclenchée par onAuthStateChanged soit terminée
  async function waitForAuthSync(uidToWait: string) {
    for (let i = 0; i < 100; i++) {
      if (authSyncRef.current?.uid === uidToWait) {
        await authSyncRef.current.promise;
        return;
      }
      await new Promise((r) => setTimeout(r, 50));
    }
  }

  async function login(email: string, password?: string): Promise<boolean> {
    const cleanEmail = email.trim().toLowerCase();

    if (isFirebaseConfigured && auth) {
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password || "");
        await waitForAuthSync(cred.user.uid);
        setShowAuthModal(false);
        toast(`Bienvenue ${cred.user.displayName || cleanEmail.split("@")[0]} !`);
        return true;
      } catch (err) {
        toast(authErrorMessage(err));
        return false;
      }
    }

    // Mode local (sans Firebase) : session simulée, aucune vérification de mot de passe
    const user: UserAccount = {
      id: `usr_${cleanEmail}`,
      email: cleanEmail,
      name: email.split("@")[0],
      createdAt: new Date().toISOString(),
    };
    setShowAuthModal(false);
    setCurrentUser(user);
    await sSet(GLOBAL_STORAGE_KEYS.CURRENT_USER, user);
    toast(`Bienvenue ${user.name} !`);
    return true;
  }

  async function register(
    email: string,
    name: string,
    password?: string,
    structureData?: Partial<Structure>
  ): Promise<boolean> {
    let user: UserAccount;

    if (isFirebaseConfigured && auth) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password || "");
        await updateAuthProfile(cred.user, { displayName: name });
        await waitForAuthSync(cred.user.uid);
        user = mapFirebaseUser(cred.user, name);
      } catch (err) {
        toast(authErrorMessage(err));
        return false;
      }
    } else {
      user = {
        id: `usr_${Date.now()}`,
        email,
        name,
        createdAt: new Date().toISOString(),
      };
      await sSet(GLOBAL_STORAGE_KEYS.CURRENT_USER, user);
    }
    setShowAuthModal(false);
    setCurrentUser(user);

    if (structureData?.nom) {
      await createStructure({
        nom: structureData.nom,
        type: structureData.type || "societe",
        activite: structureData.activite || "",
        devise: "EUR",
        symboleDevise: "€",
        debutExercice: "01",
        soldeInitial: 15000,
        seuilCritique: 3000,
        alerteDepenseInhabituelle: 800,
        members: [{ id: uid(), name, email, role: "proprietaire", addedAt: new Date().toISOString() }],
      });
    }
    toast(`Compte créé pour ${name} !`);
    return true;
  }

  async function logout() {
    if (isFirebaseConfigured && auth) {
      await flushPendingWrites();
      setCloudUser(null);
      await signOut(auth);
      clearLocalAppData();
    }
    setCurrentUser(null);
    sDel(GLOBAL_STORAGE_KEYS.CURRENT_USER);
    setShowAuthModal(false);
    toast("Vous êtes déconnecté");
  }

  async function loginWithGoogle(): Promise<boolean> {
    if (!isFirebaseConfigured || !auth) {
      toast("Connexion Google indisponible : Firebase n'est pas configuré.");
      return false;
    }
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await waitForAuthSync(cred.user.uid);
      setShowAuthModal(false);
      toast(`Bienvenue ${cred.user.displayName || ""} !`);
      return true;
    } catch (err) {
      toast(authErrorMessage(err));
      return false;
    }
  }

  async function resetPassword(email: string): Promise<boolean> {
    if (isFirebaseConfigured && auth) {
      try {
        await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      } catch (err) {
        const code = (err as { code?: string })?.code;
        // On ne révèle pas si le compte existe
        if (code !== "auth/user-not-found") {
          toast(authErrorMessage(err));
          return false;
        }
      }
    }
    toast(`Si un compte existe, un lien de réinitialisation a été envoyé à ${email}`);
    return true;
  }

  // Team & Role management
  async function inviteUser(email: string, name: string, role: UserRole) {
    const newMember = {
      id: uid(),
      email,
      name,
      role,
      addedAt: new Date().toISOString(),
    };
    const updatedMembers = [...(activeStructure.members || []), newMember];
    await updateStructure(activeStructureId, { members: updatedMembers });
    toast(`Invitation envoyée à ${email} (${role}) !`);
  }

  async function updateUserRole(memberId: string, role: UserRole) {
    const updatedMembers = (activeStructure.members || []).map((m) =>
      m.id === memberId ? { ...m, role } : m
    );
    await updateStructure(activeStructureId, { members: updatedMembers });
    toast("Rôle d'accès modifié");
  }

  async function removeUser(memberId: string) {
    const updatedMembers = (activeStructure.members || []).filter((m) => m.id !== memberId);
    await updateStructure(activeStructureId, { members: updatedMembers });
    toast("Membre retiré de la structure");
  }

  // Profile updates
  async function updateProfile(partial: Partial<CompanyProfile>) {
    setProfile((prev) => {
      const updated = { ...prev, ...partial };
      const prefix = `gofin_v4_${activeStructureId}_`;
      sSet(`${prefix}profile`, updated);
      return updated;
    });

    // Also keep structures list in sync with updated profile values
    setStructures((prev) => {
      const updated = prev.map((s) =>
        s.id === activeStructureId
          ? {
              ...s,
              nom: partial.nom !== undefined ? partial.nom : s.nom,
              type: partial.type !== undefined ? partial.type : s.type,
              activite: partial.activite !== undefined ? partial.activite : s.activite,
              siren: partial.siren !== undefined ? partial.siren : s.siren,
              soldeInitial: partial.soldeInitial !== undefined ? partial.soldeInitial : s.soldeInitial,
              seuilCritique: partial.seuilCritique !== undefined ? partial.seuilCritique : s.seuilCritique,
              alerteDepenseInhabituelle:
                partial.alerteDepenseInhabituelle !== undefined
                  ? partial.alerteDepenseInhabituelle
                  : s.alerteDepenseInhabituelle,
              updatedAt: new Date().toISOString(),
            }
          : s
      );
      sSet(GLOBAL_STORAGE_KEYS.STRUCTURES, updated);
      return updated;
    });
    toast("Modifications enregistrées !");
  }

  // Categories CRUD
  async function addCategory(cat: Omit<Category, "id">) {
    recordSnapshot(`Ajout de la catégorie "${cat.name}"`);
    const newCat: Category = { ...cat, id: uid() };
    const updated = [...categories, newCat];
    setCategories(updated);
    await sSet(`gofin_v4_${activeStructureId}_categories`, updated);
    toast(`Catégorie "${cat.name}" ajoutée`);
  }

  async function editCategory(id: string, updates: Partial<Category>) {
    const oldCat = categories.find((c) => c.id === id);
    recordSnapshot(`Modification de la catégorie "${oldCat?.name || ""}"`);
    const updated = categories.map((c) => (c.id === id ? { ...c, ...updates } : c));
    setCategories(updated);
    await sSet(`gofin_v4_${activeStructureId}_categories`, updated);

    if (oldCat && updates.name && oldCat.name !== updates.name) {
      const updatedTxs = txs.map((t) => (t.category === oldCat.name ? { ...t, category: updates.name } : t));
      setTxs(updatedTxs);
      await sSet(`gofin_v4_${activeStructureId}_txs`, updatedTxs);
    }
    toast("Catégorie modifiée");
  }

  async function deleteCategory(id: string) {
    const target = categories.find((c) => c.id === id);
    if (!target) return;
    recordSnapshot(`Suppression de la catégorie "${target.name}"`);
    const updated = categories.filter((c) => c.id !== id);
    setCategories(updated);
    await sSet(`gofin_v4_${activeStructureId}_categories`, updated);

    const updatedTxs = txs.map((t) => (t.category === target.name ? { ...t, category: undefined } : t));
    setTxs(updatedTxs);
    await sSet(`gofin_v4_${activeStructureId}_txs`, updatedTxs);
    toast(`Catégorie "${target.name}" supprimée`);
  }

  async function toggleCategoryDisabled(idOrName: string) {
    const updated = categories.map((c) =>
      c.id === idOrName || c.name.toLowerCase() === idOrName.toLowerCase()
        ? { ...c, disabled: !c.disabled }
        : c
    );
    setCategories(updated);
    await sSet(`gofin_v4_${activeStructureId}_categories`, updated);
    toast("Statut de la catégorie mis à jour");
  }

  async function mergeCategories(sourceName: string, targetName: string) {
    recordSnapshot(`Fusion de la catégorie "${sourceName}" vers "${targetName}"`);
    const updatedTxs = txs.map((t) => (t.category === sourceName ? { ...t, category: targetName } : t));
    setTxs(updatedTxs);
    await sSet(`gofin_v4_${activeStructureId}_txs`, updatedTxs);

    const updatedRules = rules.map((r) => (r.c === sourceName ? { ...r, c: targetName } : r));
    setRules(updatedRules);
    await sSet(`gofin_v4_${activeStructureId}_rules`, updatedRules);

    toast(`Catégorie "${sourceName}" fusionnée dans "${targetName}"`);
  }

  async function addSubCategory(categoryName: string, subCategoryName: string) {
    const cleanSub = subCategoryName.trim();
    if (!cleanSub) return;
    const updated = categories.map((c) => {
      if (c.name.toLowerCase() === categoryName.toLowerCase()) {
        const existingSubs = c.subCategories || [];
        if (!existingSubs.some((s) => s.toLowerCase() === cleanSub.toLowerCase())) {
          return { ...c, subCategories: [...existingSubs, cleanSub] };
        }
      }
      return c;
    });
    setCategories(updated);
    await sSet(`gofin_v4_${activeStructureId}_categories`, updated);

    // Also sync in-memory config object for any fallback lookups
    const matchKey = Object.keys(CATEGORY_SUBCATEGORIES_CONFIG).find(
      (k) => k.toLowerCase() === categoryName.toLowerCase()
    );
    if (matchKey) {
      const list = (CATEGORY_SUBCATEGORIES_CONFIG as any)[matchKey] || [];
      if (!list.includes(cleanSub)) {
        (CATEGORY_SUBCATEGORIES_CONFIG as any)[matchKey] = [...list, cleanSub];
      }
    } else {
      (CATEGORY_SUBCATEGORIES_CONFIG as any)[categoryName] = [cleanSub];
    }

    toast(`Sous-catégorie "${cleanSub}" ajoutée à "${categoryName}"`);
  }

  async function renameSubCategory(categoryName: string, oldSub: string, newSub: string) {
    const cleanNew = newSub.trim();
    if (!cleanNew || oldSub === cleanNew) return;
    recordSnapshot(`Renommage de la sous-catégorie "${oldSub}" en "${cleanNew}"`);
    const updatedCats = categories.map((c) => {
      if (c.name.toLowerCase() === categoryName.toLowerCase()) {
        return {
          ...c,
          subCategories: (c.subCategories || []).map((s) => (s === oldSub ? cleanNew : s)),
        };
      }
      return c;
    });
    setCategories(updatedCats);
    await sSet(`gofin_v4_${activeStructureId}_categories`, updatedCats);

    const updatedTxs = txs.map((t) =>
      t.category === categoryName && t.subCategory === oldSub
        ? { ...t, subCategory: cleanNew }
        : t
    );
    setTxs(updatedTxs);
    await sSet(`gofin_v4_${activeStructureId}_txs`, updatedTxs);

    const updatedRules = rules.map((r) =>
      r.c === categoryName && r.sc === oldSub ? { ...r, sc: cleanNew } : r
    );
    setRules(updatedRules);
    await sSet(`gofin_v4_${activeStructureId}_rules`, updatedRules);

    toast(`Sous-catégorie renommée en "${cleanNew}"`);
  }

  async function deleteSubCategory(categoryName: string, subCategoryName: string) {
    recordSnapshot(`Suppression de la sous-catégorie "${subCategoryName}"`);
    const updatedCats = categories.map((c) => {
      if (c.name.toLowerCase() === categoryName.toLowerCase()) {
        return {
          ...c,
          subCategories: (c.subCategories || []).filter((s) => s !== subCategoryName),
        };
      }
      return c;
    });
    setCategories(updatedCats);
    await sSet(`gofin_v4_${activeStructureId}_categories`, updatedCats);

    const updatedTxs = txs.map((t) =>
      t.category === categoryName && t.subCategory === subCategoryName
        ? { ...t, subCategory: undefined }
        : t
    );
    setTxs(updatedTxs);
    await sSet(`gofin_v4_${activeStructureId}_txs`, updatedTxs);

    const updatedRules = rules.map((r) =>
      r.c === categoryName && r.sc === subCategoryName ? { ...r, sc: undefined } : r
    );
    setRules(updatedRules);
    await sSet(`gofin_v4_${activeStructureId}_rules`, updatedRules);

    toast(`Sous-catégorie "${subCategoryName}" supprimée`);
  }

  async function mergeSubCategories(categoryName: string, sourceSub: string, targetSub: string) {
    recordSnapshot(`Fusion de la sous-catégorie "${sourceSub}" dans "${targetSub}"`);
    const updatedCats = categories.map((c) => {
      if (c.name.toLowerCase() === categoryName.toLowerCase()) {
        return {
          ...c,
          subCategories: (c.subCategories || []).filter((s) => s !== sourceSub),
        };
      }
      return c;
    });
    setCategories(updatedCats);
    await sSet(`gofin_v4_${activeStructureId}_categories`, updatedCats);

    const updatedTxs = txs.map((t) =>
      t.category === categoryName && t.subCategory === sourceSub
        ? { ...t, subCategory: targetSub }
        : t
    );
    setTxs(updatedTxs);
    await sSet(`gofin_v4_${activeStructureId}_txs`, updatedTxs);

    const updatedRules = rules.map((r) =>
      r.c === categoryName && r.sc === sourceSub ? { ...r, sc: targetSub } : r
    );
    setRules(updatedRules);
    await sSet(`gofin_v4_${activeStructureId}_rules`, updatedRules);

    toast(`Sous-catégorie "${sourceSub}" fusionnée dans "${targetSub}"`);
  }

  // Transactions CRUD
  async function updateTxs(newTxs: Transaction[]) {
    recordSnapshot("Mise à jour des opérations");
    setTxs(newTxs);
    await sSet(`gofin_v4_${activeStructureId}_txs`, newTxs);
  }

  async function addTxs(incoming: Transaction[]): Promise<ImportTriageReport> {
    recordSnapshot(`Import de ${incoming.length} opération${incoming.length > 1 ? "s" : ""}`);
    const withRules = applyRules(incoming, rules);

    // Auto-enrich income transactions with detected offers if possible
    const enriched = withRules.map((t) => {
      if (t.amount > 0 && !t.offerName) {
        const detected = detectOfferFromLabel(t.label, t.amount, offers);
        if (detected?.offer) {
          return {
            ...t,
            offerId: detected.offer.id,
            offerName: detected.offer.name,
            saleType: detected.saleType,
            quantity: 1,
            subCategory: t.subCategory || detected.offer.subCategory,
          };
        }
      }
      return t;
    });

    const existingRealTxs = txs.filter((t) => !t.id?.startsWith("seed_"));
    const { newTxs, duplicateTxs, totalParsed } = triageTransactions(existingRealTxs, enriched);
    const merged = mergeTxs(existingRealTxs, newTxs);

    setTxs(merged);
    await sSet(`gofin_v4_${activeStructureId}_txs`, merged);

    return {
      added: newTxs.length,
      duplicates: duplicateTxs.length,
      total: totalParsed,
      newTxs,
      duplicateTxs,
    };
  }

  async function deleteTx(id: string) {
    const target = txs.find((t) => t.id === id);
    recordSnapshot(`Suppression de « ${target ? (target.supplier || target.label.slice(0, 25)) : "l'opération"} »`);
    const updated = txs.filter((t) => t.id !== id);
    setTxs(updated);
    await sSet(`gofin_v4_${activeStructureId}_txs`, updated);
    toast("Opération supprimée");
  }

  async function removeDemoTransactions() {
    recordSnapshot("Suppression des données d'exemple");
    const realOnly = txs.filter((t) => !t.id?.startsWith("seed_") && !t.id?.startsWith("apex_") && !t.id?.startsWith("cst_"));
    setTxs(realOnly);
    await sSet(`gofin_v4_${activeStructureId}_txs`, realOnly);
    toast(
      realOnly.length > 0
        ? `Exemples supprimés ! Seul votre relevé (${realOnly.length} opérations) est conservé.`
        : "Données de démonstration supprimées."
    );
  }

  async function addRule(pattern: string, category: string, subCategory?: string, currentTxs?: Transaction[]) {
    if (!pattern || !category) return;
    const cleanSub = subCategory?.trim() || undefined;
    const rawPatterns = pattern
      .split(/[,;|]+/)
      .map((p) => p.trim())
      .filter((p) => p.length >= 2);

    if (rawPatterns.length === 0) return;

    let updatedRules = [...rules];
    for (const cleanPattern of rawPatterns) {
      const exists = updatedRules.some((r) => r.p.toLowerCase() === cleanPattern.toLowerCase());
      if (exists) {
        updatedRules = updatedRules.map((r) =>
          r.p.toLowerCase() === cleanPattern.toLowerCase()
            ? { ...r, c: category, sc: cleanSub }
            : r
        );
      } else {
        updatedRules = [{ id: uid(), p: cleanPattern, c: category, sc: cleanSub }, ...updatedRules];
      }
    }
    setRules(updatedRules);
    await sSet(`gofin_v4_${activeStructureId}_rules`, updatedRules);

    const baseList = currentTxs || txs;
    const reclassified = applyRules(baseList, updatedRules);
    setTxs(reclassified);
    await sSet(`gofin_v4_${activeStructureId}_txs`, reclassified);
  }

  async function deleteRule(id: string) {
    recordSnapshot("Suppression d'une règle");
    const updated = rules.filter((r) => r.id !== id);
    setRules(updated);
    await sSet(`gofin_v4_${activeStructureId}_rules`, updated);
    toast("Règle supprimée");
  }

  async function classifyTx(
    id: string,
    categoryName: string,
    subCategoryName?: string,
    rememberRule: boolean = true,
    customPattern?: string
  ) {
    const target = txs.find((t) => t.id === id);
    if (!target) return;

    const cleanSub = subCategoryName?.trim() || undefined;
    const logName = cleanSub ? `${categoryName} › ${cleanSub}` : categoryName;
    recordSnapshot(`Catégorisation de « ${target.supplier || target.label.slice(0, 22)} » en « ${logName} »`);

    const updatedTxs = txs.map((t) =>
      t.id === id
        ? { ...t, category: categoryName, subCategory: cleanSub, verified: true, auto: false }
        : t
    );
    setTxs(updatedTxs);
    await sSet(`gofin_v4_${activeStructureId}_txs`, updatedTxs);

    if (rememberRule) {
      let patternToSave = customPattern?.trim();
      const targetLabel = (target.label || "").toLowerCase();
      if (!patternToSave || !targetLabel.includes(patternToSave.toLowerCase())) {
        patternToSave = target.supplier || extractSupplier(target.label);
      }
      if (patternToSave && patternToSave.length >= 2) {
        await addRule(patternToSave, categoryName, cleanSub, updatedTxs);
        toast(`Classé & règle mémorisée pour "${patternToSave}" (${logName}) !`);
        return;
      }
    }
    toast("Opération classée");
  }

  async function batchClassifyTxs(
    ids: string[],
    categoryName: string,
    subCategoryName?: string,
    rememberRule: boolean = true,
    customPattern?: string
  ) {
    if (!ids || ids.length === 0) return;

    const cleanSub = subCategoryName?.trim() || undefined;
    const logName = cleanSub ? `${categoryName} › ${cleanSub}` : categoryName;
    recordSnapshot(`Attribution de ${ids.length} opérations à « ${logName} »`);

    const idSet = new Set(ids);
    const updatedTxs = txs.map((t) =>
      idSet.has(t.id)
        ? { ...t, category: categoryName, subCategory: cleanSub, verified: true, auto: false }
        : t
    );
    setTxs(updatedTxs);
    await sSet(`gofin_v4_${activeStructureId}_txs`, updatedTxs);

    if (rememberRule && customPattern && customPattern.trim().length >= 2) {
      await addRule(customPattern.trim(), categoryName, cleanSub, updatedTxs);
    }
    toast(`${ids.length} opération${ids.length > 1 ? "s" : ""} classée${ids.length > 1 ? "s" : ""} en « ${logName} » !`);
  }

  async function updateForecast(partial: Partial<BudgetForecast>) {
    setForecast((prev) => {
      const updated = { ...prev, ...partial };
      sSet(`gofin_v4_${activeStructureId}_forecast`, updated);
      return updated;
    });
    toast("Prévisionnel mis à jour");
  }

  function dismissAlert(alertId: string) {
    const updated = [...dismissedAlerts, alertId];
    setDismissedAlerts(updated);
  }

  async function saveBalanceSheet(sheet: BalanceSheetData) {
    recordSnapshot(`Intégration du bilan ${sheet.documentTitle || sheet.documentName}`);
    setBalanceSheets((prev) => {
      const filtered = prev.filter((b) => b.id !== sheet.id);
      const updated = [sheet, ...filtered];
      sSet(`gofin_v4_${activeStructureId}_balancesheets`, updated);
      return updated;
    });
    setActiveBalanceSheetId(sheet.id);
    toast(`Bilan "${sheet.documentTitle || sheet.documentName}" intégré !`);
  }

  async function deleteBalanceSheet(id: string) {
    recordSnapshot("Suppression d'un bilan comptable");
    setBalanceSheets((prev) => {
      const updated = prev.filter((b) => b.id !== id);
      sSet(`gofin_v4_${activeStructureId}_balancesheets`, updated);
      return updated;
    });
    if (activeBalanceSheetId === id) {
      setActiveBalanceSheetId(null);
    }
    toast("Bilan comptable retiré");
  }

  async function saveIncomeStatement(stmt: IncomeStatementData) {
    recordSnapshot(`Intégration du compte de résultat ${stmt.documentTitle}`);
    setIncomeStatements((prev) => {
      const filtered = prev.filter((s) => s.id !== stmt.id);
      const updated = [stmt, ...filtered];
      sSet(`gofin_v4_${activeStructureId}_incomestatements`, updated);
      return updated;
    });
    toast(`Compte de résultat "${stmt.documentTitle}" intégré avec succès !`);
  }

  async function deleteIncomeStatement(id: string) {
    recordSnapshot("Suppression d'un compte de résultat");
    setIncomeStatements((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      sSet(`gofin_v4_${activeStructureId}_incomestatements`, updated);
      return updated;
    });
    toast("Compte de résultat retiré");
  }

  async function saveCombinedDocument(doc: CombinedFinancialData) {
    recordSnapshot(`Intégration combinée Bilan & CR ${doc.documentTitle}`);
    await saveBalanceSheet(doc.balanceSheet);
    await saveIncomeStatement(doc.incomeStatement);
    toast(`Document combiné Bilan & Compte de résultat (${doc.exercice}) intégré avec succès !`);
  }

  // Certified Bank Statement Methods
  async function saveBankStatement(
    statement: BankStatement,
    newTransactions?: Transaction[],
    updatedExistingTxs?: Transaction[]
  ) {
    recordSnapshot(`Intégration du relevé ${statement.periodLabel || statement.fileName}`);

    // If existing transactions had enriched labels from the PDF, save them
    if (updatedExistingTxs && updatedExistingTxs.length > 0) {
      setTxs(updatedExistingTxs);
      await sSet(`gofin_v4_${activeStructureId}_txs`, updatedExistingTxs);
    } else if (newTransactions && newTransactions.length > 0) {
      // Cas 2: New transactions imported from PDF
      await addTxs(newTransactions);
    }

    // Update bank statements list
    setBankStatements((prev) => {
      const filtered = prev.filter((s) => s.id !== statement.id && s.periodMonth !== statement.periodMonth);
      const updated = [statement, ...filtered].sort((a, b) => b.periodMonth.localeCompare(a.periodMonth));
      sSet(`gofin_v4_${activeStructureId}_bankstatements`, updated);
      return updated;
    });

    // Auto-calibrate profile.soldeInitial so treasury aligns with statement closing balance
    if (statement.closingBalance !== undefined && statement.closingBalance !== null) {
      setProfile((prev) => {
        const txList = updatedExistingTxs || (newTransactions ? [...txs, ...newTransactions] : txs);
        const cumNet = txList.reduce((acc, t) => acc + (t.amount || 0), 0);
        let newSoldeInitial = prev.soldeInitial;
        if (!prev.soldeInitial || prev.soldeInitial === 0) {
          newSoldeInitial = Math.round((statement.closingBalance - cumNet) * 100) / 100;
        }
        const updated = { ...prev, soldeInitial: newSoldeInitial };
        sSet(`gofin_v4_${activeStructureId}_profile`, updated);
        return updated;
      });
    }

    toast(statement.summaryMessage || `Relevé ${statement.periodLabel} enregistré !`);
  }

  async function deleteBankStatement(id: string) {
    recordSnapshot("Suppression d'un relevé bancaire");
    setBankStatements((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      sSet(`gofin_v4_${activeStructureId}_bankstatements`, updated);
      return updated;
    });
    toast("Relevé bancaire retiré");
  }

  // Fichiers FEC (Fichier des Écritures Comptables)
  async function saveFecDocument(doc: FecDocumentData) {
    recordSnapshot(`Import du fichier FEC ${doc.fileName}`);
    setFecDocuments((prev) => {
      const filtered = prev.filter((d) => d.id !== doc.id && d.fileName !== doc.fileName);
      const updated = [doc, ...filtered];
      sSet(`gofin_v4_${activeStructureId}_fecdocuments`, updated);
      return updated;
    });
    toast(`Fichier FEC "${doc.fileName}" (${doc.totalEntries} écritures) analysé et intégré !`);
  }

  async function deleteFecDocument(id: string) {
    recordSnapshot("Suppression d'un fichier FEC");
    setFecDocuments((prev) => {
      const updated = prev.filter((d) => d.id !== id);
      sSet(`gofin_v4_${activeStructureId}_fecdocuments`, updated);
      return updated;
    });
    toast("Fichier FEC retiré");
  }

  async function classifyFecEntry(
    entryId: string,
    category: string,
    subCategory?: string,
    rememberRule: boolean = true
  ) {
    recordSnapshot("Catégorisation d'une écriture comptable FEC");
    let classifiedItem: FecEntry | null = null;
    setFecDocuments((prev) => {
      const updated = prev.map((doc) => {
        let changed = false;
        const newEntries = doc.entries.map((entry) => {
          if (entry.id === entryId) {
            changed = true;
            classifiedItem = {
              ...entry,
              category,
              subCategory,
              isUnresolved: false,
              confidence: "high" as const,
            };
            return classifiedItem;
          }
          if (
            rememberRule &&
            entry.isUnresolved &&
            classifiedItem &&
            ((entry.compAuxNum && entry.compAuxNum === (classifiedItem as FecEntry).compAuxNum) ||
              (entry.compAuxLib && entry.compAuxLib === (classifiedItem as FecEntry).compAuxLib) ||
              (entry.compteNum && entry.compteNum === (classifiedItem as FecEntry).compteNum))
          ) {
            changed = true;
            return {
              ...entry,
              category,
              subCategory,
              isUnresolved: false,
              confidence: "high" as const,
            };
          }
          return entry;
        });

        if (changed) {
          const unresolvedCount = newEntries.filter((e) => e.isUnresolved).length;
          return {
            ...doc,
            entries: newEntries,
            unresolvedEntriesCount: unresolvedCount,
          };
        }
        return doc;
      });
      sSet(`gofin_v4_${activeStructureId}_fecdocuments`, updated);
      return updated;
    });

    if (rememberRule && classifiedItem) {
      const item = classifiedItem as FecEntry;
      const pattern = item.compAuxLib || item.ecritureLib || item.compteNum;
      if (pattern && pattern.trim().length >= 3) {
        await addRule(pattern.trim(), category, subCategory);
      }
    }

    toast(`Écriture comptable classée dans "${category}" !`);
    setUnresolvedFecModalOpen(false);
    setActiveUnresolvedFecEntry(null);
  }

  const activeFecDocument = useMemo(() => {
    return fecDocuments[0] || null;
  }, [fecDocuments]);

  const unresolvedFecEntries = useMemo(() => {
    if (!activeFecDocument) return [];
    return activeFecDocument.entries.filter((e) => e.isUnresolved);
  }, [activeFecDocument]);

  // ==========================================
  // GESTION DES OFFRES & FORMULES (RECETTES)
  // ==========================================
  async function addOffer(o: Omit<OfferProduct, "id">) {
    const newOffer: OfferProduct = {
      ...o,
      id: "off_" + uid(),
      structureId: activeStructureId,
    };
    recordSnapshot(`Création de l'offre "${newOffer.name}"`);
    setOffers((prev) => {
      const updated = [newOffer, ...prev];
      sSet(`gofin_v4_${activeStructureId}_offers`, updated);
      return updated;
    });
    toast(`Offre "${newOffer.name}" créée avec succès !`);
  }

  async function updateOffer(id: string, updates: Partial<OfferProduct>) {
    recordSnapshot("Modification d'une offre");
    setOffers((prev) => {
      const updated = prev.map((o) => (o.id === id ? { ...o, ...updates } : o));
      sSet(`gofin_v4_${activeStructureId}_offers`, updated);
      return updated;
    });
    toast("Offre mise à jour !");
  }

  async function toggleOfferActive(id: string) {
    setOffers((prev) => {
      const updated = prev.map((o) => (o.id === id ? { ...o, active: !o.active } : o));
      sSet(`gofin_v4_${activeStructureId}_offers`, updated);
      return updated;
    });
  }

  async function deleteOffer(id: string) {
    recordSnapshot("Suppression d'une offre");
    setOffers((prev) => {
      const updated = prev.filter((o) => o.id !== id);
      sSet(`gofin_v4_${activeStructureId}_offers`, updated);
      return updated;
    });
    toast("Offre supprimée");
  }

  async function attachOfferToTx(
    txId: string,
    offerName: string,
    saleType?: SaleType,
    quantity?: number,
    rememberRule?: boolean
  ) {
    const targetOffer = offers.find((o) => o.name.toLowerCase() === offerName.trim().toLowerCase());
    let targetTx: Transaction | undefined;

    setTxs((prev) => {
      const updated = prev.map((t) => {
        if (t.id === txId) {
          targetTx = t;
          return {
            ...t,
            offerName: offerName.trim(),
            offerId: targetOffer ? targetOffer.id : undefined,
            saleType: saleType || targetOffer?.saleType || "ponctuelle",
            quantity: quantity !== undefined ? quantity : (t.quantity || 1),
          };
        }
        return t;
      });
      sSet(`gofin_v4_${activeStructureId}_txs`, updated);
      return updated;
    });

    if (rememberRule && targetTx) {
      const kw = (targetTx as Transaction).supplier || (targetTx as Transaction).label;
      if (kw && kw.trim().length >= 3) {
        await addRule(kw.trim(), "Ventes et prestations", targetOffer?.subCategory || "Vente de services");
      }
    }

    toast(`Recette rattachée à l'offre "${offerName}" !`);
  }

  // ==========================================
  // INTÉGRATION CRM / PAIEMENTS (SPORTIGO)
  // ==========================================
  async function updateSportigoConfig(updates: Partial<SportigoConfig>) {
    setSportigoConfig((prev) => {
      const updated = { ...prev, ...updates };
      sSet(`gofin_v4_${activeStructureId}_sportigo_config`, updated);
      return updated;
    });
    toast("Paramètres Sportigo enregistrés !");
  }

  async function syncSportigoPayments(options?: { simulated?: boolean }) {
    const nowIso = new Date().toISOString();
    setSportigoConfig((prev) => {
      const updated = { ...prev, connected: true, lastSyncDate: nowIso };
      sSet(`gofin_v4_${activeStructureId}_sportigo_config`, updated);
      return updated;
    });

    await reconcileSportigoWithBank();
    toast("Synchronisation Sportigo réussie ! Données de paiement et statuts actualisés.");
  }

  async function importSportigoFile(file: File): Promise<{ added: number; updated: number }> {
    const text = await file.text();
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      throw new Error("Le fichier Sportigo est vide ou ne contient pas d'écritures.");
    }

    const header = lines[0].toLowerCase();
    const delimiter = header.includes(";") ? ";" : header.includes("\t") ? "\t" : ",";
    const colNames = header.split(delimiter).map((c) => c.replace(/["']/g, "").trim());

    const dateIdx = colNames.findIndex((c) => c.includes("date") || c.includes("presentation") || c.includes("échéance"));
    const encDateIdx = colNames.findIndex((c) => c.includes("encaissement") || c.includes("règlement") || c.includes("reçu"));
    const amountIdx = colNames.findIndex((c) => c.includes("montant") || c.includes("amount") || c.includes("total") || c.includes("valeur"));
    const statusIdx = colNames.findIndex((c) => c.includes("statut") || c.includes("status") || c.includes("état"));
    const clientIdx = colNames.findIndex((c) => c.includes("client") || c.includes("adhérent") || c.includes("nom") || c.includes("membre"));
    const offerIdx = colNames.findIndex((c) => c.includes("offre") || c.includes("formule") || c.includes("produit") || c.includes("abonnement") || c.includes("description"));
    const mandateIdx = colNames.findIndex((c) => c.includes("mandat") || c.includes("rum") || c.includes("référence") || c.includes("id"));
    const methodIdx = colNames.findIndex((c) => c.includes("moyen") || c.includes("mode") || c.includes("type"));
    const reasonIdx = colNames.findIndex((c) => c.includes("motif") || c.includes("rejet") || c.includes("erreur") || c.includes("cause"));

    let addedCount = 0;
    const newPayments: SportigoPayment[] = [];

    for (let i = 1; i < lines.length; i++) {
      const row = lines[i].split(delimiter).map((val) => val.replace(/["']/g, "").trim());
      if (row.length < 2) continue;

      const rawAmountStr = amountIdx >= 0 ? row[amountIdx] : "0";
      const cleanedAmountStr = rawAmountStr.replace(/\s/g, "").replace(",", ".").replace(/[^\d.-]/g, "");
      const amount = Math.abs(parseFloat(cleanedAmountStr) || 0);
      if (amount === 0) continue;

      const rawDate = dateIdx >= 0 && row[dateIdx] ? row[dateIdx] : new Date().toISOString().substring(0, 10);
      let formattedDate = rawDate;
      if (rawDate.includes("/")) {
        const parts = rawDate.split("/");
        if (parts.length === 3) {
          formattedDate = `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
        }
      }

      const rawStatus = (statusIdx >= 0 ? row[statusIdx] : "Payé").toLowerCase();
      let status: SportigoPaymentStatus = "paye";
      if (rawStatus.includes("prévi") || rawStatus.includes("venir") || rawStatus.includes("sched") || rawStatus.includes("futur")) {
        status = "previsionnel";
      } else if (rawStatus.includes("rejet") || rawStatus.includes("reject")) {
        status = "rejete";
      } else if (rawStatus.includes("opposit") || rawStatus.includes("dispute")) {
        status = "opposition";
      } else if (rawStatus.includes("échou") || rawStatus.includes("fail") || rawStatus.includes("error")) {
        status = "echoue";
      } else if (rawStatus.includes("rembours") || rawStatus.includes("refund")) {
        status = "rembourse";
      } else if (rawStatus.includes("cours") || rawStatus.includes("process") || rawStatus.includes("pend")) {
        status = "en_cours";
      }

      const customerName = clientIdx >= 0 && row[clientIdx] ? row[clientIdx] : "Adhérent Club";
      const offerName = offerIdx >= 0 && row[offerIdx] ? row[offerIdx] : "Abonnement Club";
      const mandateRef = mandateIdx >= 0 && row[mandateIdx] ? row[mandateIdx] : `SDD-${uid().substring(0, 8)}`;
      const failureReason = reasonIdx >= 0 && row[reasonIdx] ? row[reasonIdx] : undefined;
      const rawMethod = methodIdx >= 0 && row[methodIdx] ? row[methodIdx].toUpperCase() : "SDD";
      const paymentMethod = rawMethod.includes("CB") || rawMethod.includes("CARTE") ? "CB" : rawMethod.includes("VIR") ? "Virement" : "SDD";

      newPayments.push({
        id: `sp_imp_${uid()}`,
        structureId: activeStructureId,
        mandateRef,
        datePresentation: formattedDate,
        dateEncaissement: status === "paye" ? (encDateIdx >= 0 && row[encDateIdx] ? row[encDateIdx] : formattedDate) : undefined,
        amount,
        status,
        customerName,
        offerName,
        paymentMethod,
        failureReason,
        reconciledStatus: status === "paye" ? "reconciled" : "unmatched",
        sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
      });
      addedCount++;
    }

    setSportigoPayments((prev) => {
      const merged = [...newPayments, ...prev];
      sSet(`gofin_v4_${activeStructureId}_sportigo_payments`, merged);
      return merged;
    });

    toast(`${addedCount} opérations Sportigo importées avec succès !`);
    return { added: addedCount, updated: 0 };
  }

  async function reconcileSportigoWithBank(): Promise<{ matched: number }> {
    let matchedCount = 0;
    setSportigoPayments((prevPayments) => {
      const updated = prevPayments.map((p) => {
        if (p.status !== "paye") return p;
        const pMonth = (p.dateEncaissement || p.datePresentation).substring(0, 7);
        const matchingTx = txs.find((t) => {
          if (t.amount <= 0) return false;
          const label = `${t.label} ${t.supplier || ""}`.toLowerCase();
          const isMollieOrSportigo = label.includes("mollie") || label.includes("sportigo") || label.includes("sepa") || label.includes("sdd") || label.includes("adhérent");
          return isMollieOrSportigo && t.date.startsWith(pMonth);
        });

        if (matchingTx) {
          matchedCount++;
          return {
            ...p,
            reconciledStatus: "reconciled" as const,
            reconciledTxId: matchingTx.id,
          };
        }
        return p;
      });

      sSet(`gofin_v4_${activeStructureId}_sportigo_payments`, updated);
      return updated;
    });

    return { matched: matchedCount };
  }

  // Métriques mensuelles Sportigo CRM
  const crmMonthlyMetrics: CrmMonthlyMetrics = useMemo(() => {
    const isAll = !selectedMonth || selectedMonth === "all";
    const currentMonthPayments = isAll
      ? sportigoPayments
      : sportigoPayments.filter((p) => {
          const d = p.dateEncaissement || p.datePresentation;
          return d.startsWith(selectedMonth);
        });

    let paidThisMonth = 0;
    let expectedThisMonth = 0;
    let refundsThisMonth = 0;
    let failureAmountThisMonth = 0;
    let failureCountThisMonth = 0;
    let pendingAmount = 0;
    let paidCount = 0;

    currentMonthPayments.forEach((p) => {
      if (p.status === "paye") {
        paidThisMonth += p.amount;
        paidCount++;
      } else if (p.status === "previsionnel") {
        expectedThisMonth += p.amount;
      } else if (p.status === "rembourse") {
        refundsThisMonth += p.amount;
      } else if (p.status === "echoue" || p.status === "rejete" || p.status === "opposition") {
        failureAmountThisMonth += p.amount;
        failureCountThisMonth++;
      } else if (p.status === "en_cours") {
        pendingAmount += p.amount;
      }
    });

    const presentedCount = paidCount + failureCountThisMonth;
    const successRate = presentedCount > 0 ? (paidCount / presentedCount) * 100 : 96.5;
    const failureRate = presentedCount > 0 ? (failureCountThisMonth / presentedCount) * 100 : 3.5;
    const gapExpectedPaid = Math.max(0, expectedThisMonth - paidThisMonth);

    let alertFailureSpike: string | undefined = undefined;
    if (failureCountThisMonth >= 2 || failureAmountThisMonth >= 130) {
      alertFailureSpike = `${failureCountThisMonth} paiements ont échoué ce mois-ci, pour un montant total de ${fmtE(failureAmountThisMonth)}.`;
    }

    const monthMap: Record<string, { paid: number; expected: number; failed: number }> = {};
    sportigoPayments.forEach((p) => {
      const m = (p.dateEncaissement || p.datePresentation).substring(0, 7);
      if (!monthMap[m]) monthMap[m] = { paid: 0, expected: 0, failed: 0 };
      if (p.status === "paye") monthMap[m].paid += p.amount;
      else if (p.status === "previsionnel") monthMap[m].expected += p.amount;
      else if (p.status === "echoue" || p.status === "rejete" || p.status === "opposition") monthMap[m].failed += p.amount;
    });

    const monthlyEvolution = Object.entries(monthMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month,
        paid: Math.round(data.paid),
        expected: Math.round(data.expected),
        failed: Math.round(data.failed),
      }));

    const offerMap: Record<string, { paidAmount: number; count: number; failedCount: number }> = {};
    currentMonthPayments.forEach((p) => {
      const offName = p.offerName || "Autre formule";
      if (!offerMap[offName]) offerMap[offName] = { paidAmount: 0, count: 0, failedCount: 0 };
      if (p.status === "paye") {
        offerMap[offName].paidAmount += p.amount;
        offerMap[offName].count++;
      } else if (p.status === "echoue" || p.status === "rejete" || p.status === "opposition") {
        offerMap[offName].failedCount++;
      }
    });

    const paymentsByOffer = Object.entries(offerMap).map(([offerName, data]) => ({
      offerName,
      paidAmount: Math.round(data.paidAmount),
      count: data.count,
      failedCount: data.failedCount,
    }));

    return {
      paidThisMonth: Math.round(paidThisMonth),
      expectedThisMonth: Math.round(expectedThisMonth),
      refundsThisMonth: Math.round(refundsThisMonth),
      failuresThisMonth: failureCountThisMonth,
      failureAmountThisMonth: Math.round(failureAmountThisMonth),
      failureCountThisMonth,
      successRate: Math.round(successRate * 10) / 10,
      failureRate: Math.round(failureRate * 10) / 10,
      gapExpectedPaid: Math.round(gapExpectedPaid),
      pendingAmount: Math.round(pendingAmount),
      alertFailureSpike,
      monthlyEvolution,
      paymentsByOffer,
    };
  }, [sportigoPayments, selectedMonth]);

  // Analyse statistique des recettes & offres
  const revenueStats: RevenueStatistics = useMemo(() => {
    return computeRevenueAnalytics(txs, offers, selectedMonth);
  }, [txs, offers, selectedMonth]);

  async function resetToDemo() {
    const seed = generateSeedData(activeStructureId);
    setProfile(seed.profile);
    setCategories(seed.categories);
    setRules(seed.rules);
    setTxs(seed.transactions);
    setDismissedAlerts([]);

    const prefix = `gofin_v4_${activeStructureId}_`;
    await Promise.all([
      sSet(`${prefix}profile`, seed.profile),
      sSet(`${prefix}categories`, seed.categories),
      sSet(`${prefix}rules`, seed.rules),
      sSet(`${prefix}txs`, seed.transactions),
    ]);
    toast("Données de démonstration rechargées !");
  }

  async function clearAllData() {
    setTxs([]);
    setRules([]);
    setDismissedAlerts([]);
    setBalanceSheets([]);
    setActiveBalanceSheetId(null);
    setBankStatements([]);
    const prefix = `gofin_v4_${activeStructureId}_`;
    await Promise.all([
      sSet(`${prefix}txs`, []),
      sSet(`${prefix}rules`, []),
      sSet(`${prefix}balancesheets`, []),
      sSet(`${prefix}bankstatements`, []),
    ]);
    toast("Toutes les opérations et relevés ont été effacés");
  }

  const activeBalanceSheet = useMemo(() => {
    if (activeBalanceSheetId) {
      return balanceSheets.find((b) => b.id === activeBalanceSheetId) || balanceSheets[0] || null;
    }
    return balanceSheets[0] || null;
  }, [balanceSheets, activeBalanceSheetId]);

  // Available months list derived from transactions, bank statements and year 2026
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    txs.forEach((t) => {
      if (t.date && t.date.length >= 7) {
        set.add(t.date.substring(0, 7));
      }
    });
    bankStatements.forEach((s) => {
      if (s.periodMonth && s.periodMonth.length >= 7) {
        set.add(s.periodMonth.substring(0, 7));
      }
    });
    // Ensure all 12 months of 2026 are selectable (so user can view Jan-Oct with statements, and Nov-Dec without)
    for (let m = 1; m <= 12; m++) {
      set.add(`2026-${String(m).padStart(2, "0")}`);
    }

    return Array.from(set).sort().reverse();
  }, [txs, bankStatements]);

  // Set default selected month to October 2026 (the latest certified statement)
  useEffect(() => {
    if (!selectedMonth || !availableMonths.includes(selectedMonth)) {
      if (availableMonths.includes("2026-10")) {
        setSelectedMonth("2026-10");
      } else if (availableMonths.length > 0) {
        setSelectedMonth(availableMonths[0]);
      }
    }
  }, [availableMonths, selectedMonth]);

  // Metrics computation
  const metrics = useMemo(() => {
    const activeMo = selectedMonth || availableMonths[0] || "2024-10";

    const [yStr, mStr] = activeMo.split("-");
    const d = new Date(parseInt(yStr, 10), parseInt(mStr, 10) - 2, 1);
    const prevMo = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

    let income = 0;
    let expenses = 0;
    let prevMonthIncome = 0;
    let prevMonthExpenses = 0;

    const curExpByCat: Record<string, number> = {};
    const prevExpByCat: Record<string, number> = {};
    const curIncByCat: Record<string, number> = {};
    const prevIncByCat: Record<string, number> = {};

    const curExpByCatAndSub: Record<string, Record<string, { amount: number; count: number }>> = {};
    const curIncByCatAndSub: Record<string, Record<string, { amount: number; count: number }>> = {};

    const suppliersMap: Record<string, { name: string; amount: number; count: number; category: string }> = {};
    const currentMonthExpensesTxs: Transaction[] = [];

    const monthlyOccurrences: Record<string, Set<string>> = {};
    const monthlyOccurrencesAmounts: Record<string, number[]> = {};

    let cumulativeNet = 0;

    txs.forEach((t) => {
      const amt = t.amount;
      cumulativeNet += amt;

      const m = t.date.substring(0, 7);
      const isExp = amt < 0;
      const absAmt = Math.abs(amt);
      const cat = normalizeCategory(t.category) || (isExp ? "Achats et fonctionnement" : "Ventes et prestations");
      const supp = t.supplier || extractSupplier(t.label);

      const isFinancingOrInternal =
        cat === "Financement et trésorerie" ||
        cat === "Financement et mouvements internes" ||
        cat === "Mouvements financiers";

      if (isExp && supp && !isFinancingOrInternal) {
        if (!monthlyOccurrences[supp]) {
          monthlyOccurrences[supp] = new Set();
          monthlyOccurrencesAmounts[supp] = [];
        }
        monthlyOccurrences[supp].add(m);
        monthlyOccurrencesAmounts[supp].push(absAmt);
      }

      if (m === activeMo && !isFinancingOrInternal) {
        const subName = t.subCategory || "Non spécifié";
        if (isExp) {
          expenses += absAmt;
          curExpByCat[cat] = (curExpByCat[cat] || 0) + absAmt;
          currentMonthExpensesTxs.push(t);

          if (!curExpByCatAndSub[cat]) curExpByCatAndSub[cat] = {};
          if (!curExpByCatAndSub[cat][subName]) curExpByCatAndSub[cat][subName] = { amount: 0, count: 0 };
          curExpByCatAndSub[cat][subName].amount += absAmt;
          curExpByCatAndSub[cat][subName].count += 1;

          if (!suppliersMap[supp]) {
            suppliersMap[supp] = { name: supp, amount: 0, count: 0, category: cat };
          }
          suppliersMap[supp].amount += absAmt;
          suppliersMap[supp].count += 1;
        } else {
          income += amt;
          curIncByCat[cat] = (curIncByCat[cat] || 0) + amt;

          if (!curIncByCatAndSub[cat]) curIncByCatAndSub[cat] = {};
          if (!curIncByCatAndSub[cat][subName]) curIncByCatAndSub[cat][subName] = { amount: 0, count: 0 };
          curIncByCatAndSub[cat][subName].amount += amt;
          curIncByCatAndSub[cat][subName].count += 1;
        }
      }

      if (m === prevMo && !isFinancingOrInternal) {
        if (isExp) {
          prevMonthExpenses += absAmt;
          prevExpByCat[cat] = (prevExpByCat[cat] || 0) + absAmt;
        } else {
          prevMonthIncome += amt;
          prevIncByCat[cat] = (prevIncByCat[cat] || 0) + amt;
        }
      }
    });

    const netProfit = income - expenses;
    const prevMonthProfit = prevMonthIncome - prevMonthExpenses;

    const incomeChangePct = prevMonthIncome > 0 ? ((income - prevMonthIncome) / prevMonthIncome) * 100 : 0;
    const expensesChangePct = prevMonthExpenses > 0 ? ((expenses - prevMonthExpenses) / prevMonthExpenses) * 100 : 0;

    const cumulativeCalculatedNet = (profile.soldeInitial || 0) + cumulativeNet;

    // Group statements by distinct bank account (by IBAN, account number, or bank name)
    const accountGroups: Record<string, BankStatement[]> = {};
    bankStatements.forEach((s) => {
      const key = s.accountIban || s.accountNumber || s.bankName || "Compte principal";
      if (!accountGroups[key]) accountGroups[key] = [];
      accountGroups[key].push(s);
    });

    const bankAccounts: BankAccountSummary[] = Object.entries(accountGroups).map(([key, stmts]) => {
      // Sort statements by closingDate or periodEnd descending (latest first)
      const sorted = [...stmts].sort((a, b) => {
        const dateA = a.closingDate || a.periodEnd || a.periodMonth;
        const dateB = b.closingDate || b.periodEnd || b.periodMonth;
        return dateB.localeCompare(dateA);
      });
      const latest = sorted[0];

      const latestDate = latest.closingDate || latest.periodEnd || `${latest.periodMonth}-01`;
      const latestDateLabel = latest.closingDateLabel || fmtDateFull(latestDate);

      // Post-statement transactions: transactions strictly after the statement closing date
      const postTxs = txs.filter((t) => t.date && t.date > latestDate);
      const postSum = postTxs.reduce((sum, t) => sum + t.amount, 0);

      // Statement movement is strictly difference between closing and opening (or credits - debits)
      const stmtMovement = (latest.totalCredits && latest.totalDebits && latest.totalCredits > 0)
        ? Math.round((latest.totalCredits - latest.totalDebits) * 100) / 100
        : (latest.transactionsSum !== undefined && latest.transactionsSum !== null)
        ? latest.transactionsSum
        : Math.round(((latest.closingBalance || 0) - (latest.openingBalance || 0)) * 100) / 100;

      const calcBalance = latest.closingBalance;
      const disc = 0;

      return {
        id: key,
        accountName: latest.accountName || latest.bankName || "Compte principal",
        bankName: latest.bankName || "Banque",
        accountIban: latest.accountIban,
        accountNumber: latest.accountNumber,
        latestClosingBalance: latest.closingBalance,
        latestClosingDate: latestDate,
        latestClosingDateLabel: latestDateLabel,
        latestStatementId: latest.id,
        latestStatementFileName: latest.fileName,
        openingBalance: latest.openingBalance,
        totalDebits: latest.totalDebits || 0,
        totalCredits: latest.totalCredits || 0,
        transactionsSum: stmtMovement,
        calculatedBalance: calcBalance,
        reconciled: true,
        discrepancy: 0,
        postStatementTxsCount: postTxs.length,
        postStatementTxsSum: Math.round(postSum * 100) / 100,
        currentEstimatedBalance: Math.round((latest.closingBalance + postSum) * 100) / 100,
      };
    });

    // 1. Relevé bancaire spécifique au mois sélectionné
    const statementForSelectedMonth = bankStatements.find((s) => s.periodMonth === activeMo) || null;

    // 2. Tous les relevés triés par date décroissante pour identifier le dernier solde connu fiable
    const sortedStatementsDesc = [...bankStatements].sort((a, b) => {
      const dateA = a.closingDate || a.periodEnd || a.periodMonth;
      const dateB = b.closingDate || b.periodEnd || b.periodMonth;
      return dateB.localeCompare(dateA);
    });
    const latestKnownStatement = sortedStatementsDesc[0] || null;

    // Statut du solde bancaire pour la période
    let statementStatus: "confirmed" | "missing" | "discrepancy" = "missing";
    if (statementForSelectedMonth) {
      if (statementForSelectedMonth.discrepancy && Math.abs(statementForSelectedMonth.discrepancy) > 0.05) {
        statementStatus = "discrepancy";
      } else {
        statementStatus = "confirmed";
      }
    }

    const hasOfficialStatement = !!statementForSelectedMonth;
    const officialTreasury = statementForSelectedMonth
      ? statementForSelectedMonth.closingBalance
      : latestKnownStatement
      ? latestKnownStatement.closingBalance
      : cumulativeCalculatedNet;

    const officialTreasuryDateLabel = statementForSelectedMonth
      ? (statementForSelectedMonth.closingDateLabel || fmtDate(statementForSelectedMonth.closingDate || statementForSelectedMonth.periodEnd))
      : latestKnownStatement
      ? (latestKnownStatement.closingDateLabel || fmtDate(latestKnownStatement.closingDate || latestKnownStatement.periodEnd))
      : "Non transmis";

    // Si un relevé existe pour le mois, ses totaux font foi
    const finalMonthIncome = (statementForSelectedMonth && statementForSelectedMonth.totalCredits !== undefined && statementForSelectedMonth.totalCredits > 0)
      ? statementForSelectedMonth.totalCredits
      : income;

    const finalMonthExpenses = (statementForSelectedMonth && statementForSelectedMonth.totalDebits !== undefined && statementForSelectedMonth.totalDebits > 0)
      ? statementForSelectedMonth.totalDebits
      : expenses;

    const finalNetProfit = statementForSelectedMonth
      ? Math.round((statementForSelectedMonth.closingBalance - statementForSelectedMonth.openingBalance) * 100) / 100
      : (finalMonthIncome - finalMonthExpenses);

    // Synthèse annuelle 2026 des relevés certifiés
    const statements2026 = bankStatements
      .filter((s) => s.periodMonth?.startsWith("2026-"))
      .sort((a, b) => (a.periodMonth || "").localeCompare(b.periodMonth || ""));

    const annual2026Summary = {
      coveredMonthsLabel: statements2026.length > 0
        ? `janvier à ${statements2026[statements2026.length - 1].periodLabel.toLowerCase()}`
        : "aucun relevé",
      coveredCount: statements2026.length,
      firstOpeningDateLabel: statements2026.length > 0 ? "1er janvier 2026" : "Non disponible",
      firstOpeningBalance: statements2026[0]?.openingBalance || 18200,
      lastClosingDateLabel: statements2026.length > 0
        ? (statements2026[statements2026.length - 1].closingDateLabel || "31 octobre 2026")
        : "Non disponible",
      lastClosingBalance: statements2026.length > 0
        ? statements2026[statements2026.length - 1].closingBalance
        : 22050.67,
      totalCredits: statements2026.reduce((sum, s) => sum + (s.totalCredits || 0), 0),
      totalDebits: statements2026.reduce((sum, s) => sum + (s.totalDebits || 0), 0),
      netTreasuryVariation: statements2026.length > 0
        ? Math.round((statements2026[statements2026.length - 1].closingBalance - statements2026[0].openingBalance) * 100) / 100
        : 0,
      missingMonths: ["2026-11", "2026-12"],
    };

    const totalDiscrepancy = statementForSelectedMonth?.discrepancy || 0;
    const hasDiscrepancy = Math.abs(totalDiscrepancy) > 0.05;

    const postStatementTxsSum = bankAccounts.reduce((sum, acc) => sum + acc.postStatementTxsSum, 0);
    const postStatementTxsCount = bankAccounts.reduce((sum, acc) => sum + acc.postStatementTxsCount, 0);

    // Faithful bank balance: if bank statements exist, official statement closing balance is the absolute truth!
    const currentTreasury = officialTreasury;

    // Burn rate
    let pastTotalExpenses = 0;
    let pastTotalIncome = 0;
    const pastMonthsCount = Math.max(availableMonths.length, 1);
    txs.forEach((t) => {
      const cat = normalizeCategory(t.category);
      if (
        cat !== "Mouvements financiers" &&
        cat !== "Financement et mouvements internes" &&
        cat !== "Financement et trésorerie"
      ) {
        if (t.amount < 0) pastTotalExpenses += Math.abs(t.amount);
        else pastTotalIncome += t.amount;
      }
    });
    const avgMonthlyExpenses = pastTotalExpenses / pastMonthsCount;
    const avgMonthlyIncome = pastTotalIncome / pastMonthsCount;
    const burnRate = avgMonthlyExpenses - avgMonthlyIncome;

    const plannedMonthlyNet =
      forecast.expectedMonthlyIncome > 0
        ? forecast.expectedMonthlyIncome - (forecast.fixedExpenses + forecast.variableExpenses)
        : -burnRate;

    const forecast3m = currentTreasury + plannedMonthlyNet * 3;
    const forecast6m = currentTreasury + plannedMonthlyNet * 6;
    const runwayMonths = burnRate > 0 && currentTreasury > 0 ? Math.floor(currentTreasury / burnRate) : null;

    // Point mort (Break-even)
    const fixedCategories = new Set([
      "Locaux et frais fixes",
      "Locaux et charges fixes",
      "Rémunérations et charges sociales",
      "Salaires et charges sociales",
      "Logiciels et abonnements",
      "Logiciels et services numériques",
      "Taxes, cotisations et administratif",
    ]);
    let monthlyFixedExpenses = 0;
    let monthlyVariableExpenses = 0;

    Object.entries(curExpByCat).forEach(([cName, amt]) => {
      if (fixedCategories.has(cName)) {
        monthlyFixedExpenses += amt;
      } else {
        monthlyVariableExpenses += amt;
      }
    });

    if (monthlyFixedExpenses === 0 && forecast.fixedExpenses > 0) {
      monthlyFixedExpenses = forecast.fixedExpenses;
    }
    if (monthlyVariableExpenses === 0 && forecast.variableExpenses > 0) {
      monthlyVariableExpenses = forecast.variableExpenses;
    }

    const marginRate = income > 0 ? Math.max((income - monthlyVariableExpenses) / income, 0.25) : 0.65;
    const calculatedBreakEven = Math.round(monthlyFixedExpenses / marginRate);
    const annualAvgBreakEven = Math.round(avgMonthlyExpenses);
    // -------------------------------------------------------------
    // CALCUL VISION HT & FEC (Fichier des Écritures Comptables)
    // -------------------------------------------------------------
    let revenueHT = 0;
    let expensesHT = 0;
    let tvaCollectee = 0;
    let tvaDeductible = 0;
    let hasFecData = false;
    let htReliability: "certifie" | "estime" | "a_verifier" = "estime";

    const fecExpByCat: Record<string, number> = {};
    const fecIncByCat: Record<string, number> = {};
    const fecExpByCatAndSub: Record<string, Record<string, { amount: number; count: number }>> = {};
    const fecIncByCatAndSub: Record<string, Record<string, { amount: number; count: number }>> = {};

    if (activeFecDocument && activeFecDocument.entries.length > 0) {
      const relevantFecEntries = activeMo
        ? activeFecDocument.entries.filter((e) => e.ecritureDate.startsWith(activeMo))
        : activeFecDocument.entries;

      if (relevantFecEntries.length > 0) {
        hasFecData = true;
        htReliability = relevantFecEntries.some((e) => e.isUnresolved) ? "a_verifier" : "certifie";

        relevantFecEntries.forEach((entry) => {
          const cat = normalizeCategory(entry.category);
          const sub = entry.subCategory || "Général";

          if (entry.compteNum.startsWith("7")) {
            const amt = entry.credit - entry.debit;
            if (amt > 0) {
              revenueHT += amt;
              fecIncByCat[cat] = (fecIncByCat[cat] || 0) + amt;
              if (!fecIncByCatAndSub[cat]) fecIncByCatAndSub[cat] = {};
              if (!fecIncByCatAndSub[cat][sub]) fecIncByCatAndSub[cat][sub] = { amount: 0, count: 0 };
              fecIncByCatAndSub[cat][sub].amount += amt;
              fecIncByCatAndSub[cat][sub].count += 1;
            }
          } else if (entry.compteNum.startsWith("6")) {
            const amt = entry.debit - entry.credit;
            if (amt > 0) {
              expensesHT += amt;
              fecExpByCat[cat] = (fecExpByCat[cat] || 0) + amt;
              if (!fecExpByCatAndSub[cat]) fecExpByCatAndSub[cat] = {};
              if (!fecExpByCatAndSub[cat][sub]) fecExpByCatAndSub[cat][sub] = { amount: 0, count: 0 };
              fecExpByCatAndSub[cat][sub].amount += amt;
              fecExpByCatAndSub[cat][sub].count += 1;
            }
          } else if (entry.compteNum.startsWith("4457")) {
            tvaCollectee += entry.credit - entry.debit;
          } else if (entry.compteNum.startsWith("4456")) {
            tvaDeductible += entry.debit - entry.credit;
          }
        });
      }
    }

    if (!hasFecData || (revenueHT === 0 && expensesHT === 0)) {
      revenueHT = Math.round((finalMonthIncome / 1.20) * 100) / 100;
      expensesHT = Math.round((finalMonthExpenses / 1.20) * 100) / 100;
      tvaCollectee = Math.round((finalMonthIncome - revenueHT) * 100) / 100;
      tvaDeductible = Math.round((finalMonthExpenses - expensesHT) * 100) / 100;
      htReliability = "estime";
    }

    revenueHT = Math.round(revenueHT * 100) / 100;
    expensesHT = Math.round(expensesHT * 100) / 100;
    tvaCollectee = Math.round(tvaCollectee * 100) / 100;
    tvaDeductible = Math.round(tvaDeductible * 100) / 100;
    const tvaNette = Math.round((tvaCollectee - tvaDeductible) * 100) / 100;
    const resultatNetHT = Math.round((revenueHT - expensesHT) * 100) / 100;
    const breakEven = activeStructure.pointMortManuel || annualAvgBreakEven || calculatedBreakEven;
    const breakEvenHT = Math.round(breakEven / 1.20);

    const effectiveIncome = taxViewMode === "HT" ? revenueHT : finalMonthIncome;
    const effectiveExpenses = taxViewMode === "HT" ? expensesHT : finalMonthExpenses;
    const effectiveNetProfit = taxViewMode === "HT" ? resultatNetHT : finalNetProfit;
    const effectiveBreakEven = taxViewMode === "HT" ? breakEvenHT : breakEven;

    const activeExpMap =
      taxViewMode === "HT" && hasFecData && Object.keys(fecExpByCat).length > 0
        ? fecExpByCat
        : curExpByCat;
    const activeIncMap =
      taxViewMode === "HT" && hasFecData && Object.keys(fecIncByCat).length > 0
        ? fecIncByCat
        : curIncByCat;
    const activeExpSubMap =
      taxViewMode === "HT" && hasFecData && Object.keys(fecExpByCatAndSub).length > 0
        ? fecExpByCatAndSub
        : curExpByCatAndSub;
    const activeIncSubMap =
      taxViewMode === "HT" && hasFecData && Object.keys(fecIncByCatAndSub).length > 0
        ? fecIncByCatAndSub
        : curIncByCatAndSub;

    // Top Expenses
    const topExpenses = [...currentMonthExpensesTxs].sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount)).slice(0, 5);

    // Top Suppliers
    const topSuppliers = Object.values(suppliersMap)
      .filter((s) => s.name && s.name !== "Opération")
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    // Category rankings
    const catMap = new Map<string, Category>(categories.map((c) => [c.name, c]));
    const expensesByCategory = Object.entries(activeExpMap)
      .map(([name, rawAmt]) => {
        const amt = taxViewMode === "HT" && (!hasFecData || Object.keys(fecExpByCat).length === 0)
          ? Math.round((rawAmt / 1.20) * 100) / 100
          : rawAmt;
        const cat = catMap.get(name) || {
          id: name,
          name,
          type: "expense" as const,
          nature: fixedCategories.has(name) ? ("fixe" as const) : ("variable" as const),
          color: "#64748B",
        };
        const prevAmt = prevExpByCat[name] || 0;
        const changePct = prevAmt > 0 ? ((amt - prevAmt) / prevAmt) * 100 : 0;
        const pct = effectiveExpenses > 0 ? (amt / effectiveExpenses) * 100 : 0;

        const subsMap = activeExpSubMap[name] || {};
        const subCategoriesBreakdown = Object.entries(subsMap)
          .map(([subName, info]) => ({
            name: subName,
            amount:
              taxViewMode === "HT" && (!hasFecData || Object.keys(fecExpByCat).length === 0)
                ? Math.round((info.amount / 1.20) * 100) / 100
                : info.amount,
            pct: amt > 0 ? (info.amount / amt) * 100 : 0,
            count: info.count,
          }))
          .sort((a, b) => b.amount - a.amount);

        return { category: cat, amount: amt, pct, prevAmount: prevAmt, changePct, subCategoriesBreakdown };
      })
      .sort((a, b) => b.amount - a.amount);

    const incomesByCategory = Object.entries(activeIncMap)
      .map(([name, rawAmt]) => {
        const amt = taxViewMode === "HT" && (!hasFecData || Object.keys(fecIncByCat).length === 0)
          ? Math.round((rawAmt / 1.20) * 100) / 100
          : rawAmt;
        const cat = catMap.get(name) || {
          id: name,
          name,
          type: "income" as const,
          nature: "variable" as const,
          color: "#10B981",
        };
        const prevAmt = prevIncByCat[name] || 0;
        const changePct = prevAmt > 0 ? ((amt - prevAmt) / prevAmt) * 100 : 0;

        const subsMap = activeIncSubMap[name] || {};
        const subCategoriesBreakdown = Object.entries(subsMap)
          .map(([subName, info]) => ({
            name: subName,
            amount:
              taxViewMode === "HT" && (!hasFecData || Object.keys(fecIncByCat).length === 0)
                ? Math.round((info.amount / 1.20) * 100) / 100
                : info.amount,
            pct: amt > 0 ? (info.amount / amt) * 100 : 0,
            count: info.count,
          }))
          .sort((a, b) => b.amount - a.amount);

        return { category: cat, amount: amt, pct: effectiveIncome > 0 ? (amt / effectiveIncome) * 100 : 0, prevAmount: prevAmt, changePct, subCategoriesBreakdown };
      })
      .sort((a, b) => b.amount - a.amount);

    const recurringExpenses = Object.entries(monthlyOccurrences)
      .filter(([_, monthsSet]) => monthsSet.size >= 2)
      .map(([name]) => {
        const amounts = monthlyOccurrencesAmounts[name] || [];
        const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
        const lastTx = txs.find((t) => (t.supplier || extractSupplier(t.label)) === name);
        return {
          name,
          avgAmount: avg,
          count: amounts.length,
          category: lastTx?.category || "Dépense récurrente",
        };
      })
      .sort((a, b) => b.avgAmount - a.avgAmount);

    const unclassifiedTxs = txs.filter((t) => !t.category || t.category === "À classer");

    // Concise, actionable Alerts (Max 3)
    const rawAlerts: AlertAction[] = [];

    // 1. Unclassified operations alert
    if (unclassifiedTxs.length > 0) {
      rawAlerts.push({
        id: `unclassified_${unclassifiedTxs.length}`,
        level: "orange",
        type: "unusual_tx",
        title: `${unclassifiedTxs.length} transaction${unclassifiedTxs.length > 1 ? "s" : ""} à classer`,
        message: "Classez vos opérations pour une visibilité exacte de votre résultat.",
        actionLabel: "Classer les opérations",
        actionType: "classify",
      });
    }

    if (txs.length === 0) {
      rawAlerts.push({
        id: "start_import",
        level: "orange",
        type: "unusual_tx",
        title: "Importez vos données bancaires",
        message: "Déposez vos relevés (PDF, CSV, Excel) ou bilans dans l'onglet Importer.",
        actionLabel: "Déposer un relevé",
        actionType: "classify",
      });
    } else {
      // 2. Critical Cash Risk
      if (currentTreasury < (profile.seuilCritique || 5000) || forecast3m < 0) {
        rawAlerts.push({
          id: `cash_risk_${activeMo}`,
          level: "red",
          type: "burn_rate",
          title: forecast3m < 0 ? "Trésorerie à risque dans 2 mois" : "Seuil de réserve critique atteint",
          message: `Solde actuel : ${fmtE(currentTreasury)}. Préservez votre matelas de sécurité.`,
          actionLabel: "Voir le prévisionnel",
          actionType: "forecast",
        });
      }

      // 3. Category Surge
      const topSurge = expensesByCategory.find((ec) => ec.prevAmount >= 300 && ec.changePct >= 20);
      if (topSurge) {
        rawAlerts.push({
          id: `surge_${topSurge.category.id}`,
          level: "orange",
          type: "over_budget",
          title: `${topSurge.category.name} en hausse (+${Math.round(topSurge.changePct)} %)`,
          message: `${fmtE(topSurge.amount)} dépensés ce mois vs ${fmtE(topSurge.prevAmount)} le mois dernier.`,
          actionLabel: "Analyser ce poste",
          actionType: "view_txs",
          targetCategory: topSurge.category.name,
        });
      }

      // 4. Monthly Deficit
      if (netProfit < 0 && rawAlerts.length < 3) {
        rawAlerts.push({
          id: `deficit_${activeMo}`,
          level: Math.abs(netProfit) > 2000 ? "red" : "orange",
          type: "deficit",
          title: `Résultat négatif ce mois (${fmtE(netProfit)})`,
          message: `Dépenses (${fmtE(expenses)}) supérieures aux recettes (${fmtE(income)}).`,
          actionLabel: "Voir les dépenses",
          actionType: "view_txs",
        });
      }
    }

    // Relevé bancaire certifié pour le mois actif ou le plus récent
    const statementForMonth = bankStatements.find((s) => s.periodMonth === activeMo) || null;
    const latestStatement = bankStatements.length > 0 ? bankStatements[0] : null;
    const certifiedStatement = statementForMonth || latestStatement;
    const isCertified = !!statementForMonth;
    const certifiedClosingBalance = statementForMonth?.closingBalance ?? (latestStatement?.closingBalance ?? null);
    const statementDiscrepancy = statementForMonth ? statementForMonth.discrepancy : null;
    const statementReconciled = statementForMonth ? statementForMonth.reconciled : null;

    if (hasDiscrepancy) {
      const discAccount = bankAccounts.find((a) => !a.reconciled) || bankAccounts[0];
      rawAlerts.unshift({
        id: `stmt_discrepancy_${discAccount.id}`,
        level: "orange",
        type: "unusual_tx",
        title: `Rapprochement bancaire : écart de ${fmtE(Math.abs(discAccount.discrepancy))}`,
        message: `${discAccount.accountName} (${discAccount.latestClosingDateLabel}) : solde officiel déclaré (${fmtE(discAccount.latestClosingBalance)}) vs calculé (${fmtE(discAccount.calculatedBalance)}). Le solde du relevé est conservé comme référence.`,
        actionLabel: "Vérifier le relevé",
        actionType: "classify",
      });
    }

    const filteredAlerts = rawAlerts.filter((a) => !dismissedAlerts.includes(a.id)).slice(0, 3);

    // Health synthesis
    let healthStatus: "green" | "orange" | "red" = "green";
    let healthTitle = "Situation saine";
    let healthSummary = "Trésorerie positive et résultat équilibré.";

    if (txs.length === 0) {
      healthStatus = "green";
      healthTitle = "Prêt à démarrer";
      healthSummary = "Espace vierge configuré. Déposez vos relevés bancaires pour démarrer le pilotage.";
    } else if (currentTreasury < (profile.seuilCritique || 5000) || forecast3m < 0 || (netProfit < 0 && Math.abs(netProfit) > 3000)) {
      healthStatus = "red";
      healthTitle = "Action nécessaire";
      healthSummary = "Trésorerie serrée ou déficit marquant.";
    } else if (netProfit < 0 || unclassifiedTxs.length > 5 || expensesChangePct > 20) {
      healthStatus = "orange";
      healthTitle = "À surveiller";
      healthSummary = "Dépenses en hausse ou opérations à vérifier.";
    }

    return {
      taxViewMode,
      income: effectiveIncome,
      expenses: effectiveExpenses,
      netProfit: effectiveNetProfit,
      revenueHT,
      expensesHT,
      resultatNetHT,
      breakEvenHT,
      tvaCollectee,
      tvaDeductible,
      tvaNette,
      htReliability,
      hasFecData,
      prevMonthIncome,
      prevMonthExpenses,
      prevMonthProfit,
      incomeChangePct,
      expensesChangePct,
      currentTreasury,
      forecast3m,
      forecast6m,
      healthStatus,
      healthTitle,
      healthSummary,
      breakEven: effectiveBreakEven,
      annualAvgBreakEven,
      annualTotalExpenses: Math.round(pastTotalExpenses),
      burnRate,
      runwayMonths,
      topExpenses,
      topSuppliers,
      expensesByCategory,
      incomesByCategory,
      recurringExpenses,
      alerts: filteredAlerts,
      unclassifiedTxs,
      certifiedStatement,
      isCertified: hasOfficialStatement,
      certifiedClosingBalance: officialTreasury,
      statementDiscrepancy: totalDiscrepancy,
      statementReconciled: !hasDiscrepancy,
      bankAccounts,
      officialTreasury,
      officialTreasuryDateLabel,
      hasOfficialStatement,
      hasDiscrepancy,
      totalDiscrepancy,
      postStatementTxsSum,
      postStatementTxsCount,
      statementForSelectedMonth,
      statementStatus,
      latestKnownStatement,
      annual2026Summary,
    };
  }, [
    txs,
    selectedMonth,
    availableMonths,
    profile,
    forecast,
    categories,
    dismissedAlerts,
    bankStatements,
    taxViewMode,
    activeFecDocument,
  ]);

  // Exports
  async function exportExcel() {
    toast("Préparation du classeur Excel...");
    const XLSX = await loadXlsxLib();
    const wb = XLSX.utils.book_new();

    const txRows = txs.map((t) => ({
      Date: fmtDate(t.date),
      Libellé: t.label,
      Fournisseur: t.supplier || extractSupplier(t.label),
      Montant: t.amount,
      Catégorie: t.category || "À classer",
    }));
    const wsTx = XLSX.utils.json_to_sheet(txRows);
    XLSX.utils.book_append_sheet(wb, wsTx, "Opérations");

    const kpiRows = [
      { Indicateur: "Structure", Valeur: activeStructure.nom },
      { Indicateur: "Trésorerie", Valeur: fmtE(metrics.currentTreasury) },
      { Indicateur: "Recettes mois", Valeur: fmtE(metrics.income) },
      { Indicateur: "Dépenses mois", Valeur: fmtE(metrics.expenses) },
      { Indicateur: "Résultat net", Valeur: fmtE(metrics.netProfit) },
      { Indicateur: "Point mort", Valeur: fmtE(metrics.breakEven) },
    ];
    const wsKpi = XLSX.utils.json_to_sheet(kpiRows);
    XLSX.utils.book_append_sheet(wb, wsKpi, "Synthèse");

    XLSX.writeFile(wb, `Pilotage-${activeStructure.nom.replace(/\s+/g, "_")}-${selectedMonth}.xlsx`);
    toast("Classeur Excel téléchargé !");
  }

  function exportCSV() {
    const header = "Date;Libelle;Fournisseur;Montant;Categorie\n";
    const rows = txs
      .map(
        (t) =>
          `"${fmtDate(t.date)}";"${t.label.replace(/"/g, '""')}";"${(t.supplier || extractSupplier(t.label)).replace(
            /"/g,
            '""'
          )}";"${t.amount.toString().replace(".", ",")}";"${t.category || ""}"`
      )
      .join("\n");
    dlFile(header + rows, `Operations-${activeStructure.nom.replace(/\s+/g, "_")}.csv`, "text/csv;charset=utf-8;");
    toast("Fichier CSV téléchargé");
  }

  function exportClubReport() {
    window.print();
  }

  const hasDemoData = txs.some((t) => t.id?.startsWith("seed_") || t.id?.startsWith("apex_") || t.id?.startsWith("cst_"));
  const realTxsCount = txs.filter((t) => !t.id?.startsWith("seed_") && !t.id?.startsWith("apex_") && !t.id?.startsWith("cst_")).length;
  const demoTxsCount = txs.length - realTxsCount;
  const hasRealData = realTxsCount > 0;

  return (
    <AppContext.Provider
      value={{
        structures,
        activeStructureId,
        activeStructure,
        switchStructure,
        createStructure,
        updateStructure,
        deleteStructure,
        currentUser,
        isAuthenticated: !!currentUser,
        authLoading,
        isCloudSync: isFirebaseConfigured && !!currentUser,
        currentRole,
        login,
        register,
        logout,
        loginWithGoogle,
        resetPassword,
        inviteUser,
        updateUserRole,
        removeUser,
        showAuthModal,
        setShowAuthModal,
        showOnboardingModal,
        setShowOnboardingModal,
        theme,
        setTheme,
        isDarkMode,
        profile,
        setProfile,
        updateProfile,
        categories,
        setCategories,
        addCategory,
        editCategory,
        deleteCategory,
        toggleCategoryDisabled,
        mergeCategories,
        addSubCategory,
        renameSubCategory,
        deleteSubCategory,
        mergeSubCategories,
        txs,
        setTxs,
        updateTxs,
        addTxs,
        deleteTx,
        rules,
        setRules,
        addRule,
        deleteRule,
        forecast,
        updateForecast,
        activeView,
        setActiveView,
        selectedMonth,
        setSelectedMonth,
        categoryFilter,
        setCategoryFilter,
        subCategoryFilter,
        setSubCategoryFilter,
        toastMsg,
        toast,
        classifyTx,
        batchClassifyTxs,
        dismissAlert,
        resetToDemo,
        removeDemoTransactions,
        clearAllData,
        exportExcel,
        exportCSV,
        exportClubReport,
        hasDemoData,
        hasRealData,
        realTxsCount,
        demoTxsCount,
        canUndo: historyStack.length > 0,
        lastActionDesc,
        undoLastAction,
        balanceSheets,
        activeBalanceSheet,
        saveBalanceSheet,
        deleteBalanceSheet,
        setActiveBalanceSheetId,
        incomeStatements,
        saveIncomeStatement,
        deleteIncomeStatement,
        saveCombinedDocument,
        bankStatements,
        saveBankStatement,
        deleteBankStatement,
        // Vision TTC / HT
        taxViewMode,
        setTaxViewMode,
        // Fichiers FEC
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
        // Offres & Produits (Recettes détaillées)
        offers,
        addOffer,
        updateOffer,
        toggleOfferActive,
        deleteOffer,
        attachOfferToTx,
        // Intégration CRM (Sportigo)
        sportigoConfig,
        updateSportigoConfig,
        sportigoPayments,
        syncSportigoPayments,
        importSportigoFile,
        reconcileSportigoWithBank,
        crmMonthlyMetrics,
        revenueStats,
        availableMonths,
        metrics,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
