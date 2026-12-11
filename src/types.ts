export type ExpenseCategoryName =
  | "Rémunérations et charges sociales"
  | "Prestataires et honoraires"
  | "Marketing et communication"
  | "Logiciels et services numériques"
  | "Locaux et charges fixes"
  | "Achats et fonctionnement"
  | "Matériel et investissements"
  | "Déplacements et événements"
  | "Frais bancaires et commissions"
  | "Taxes, cotisations et administratif"
  | "Fonctionnement et achats"
  | "Locaux et frais fixes"
  | "Logiciels et abonnements"
  | "Frais financiers";

export type IncomeCategoryName =
  | "Ventes et prestations"
  | "Partenariats et financements reçus"
  | "Remboursements et autres produits"
  | "Revenus";

export type TransferCategoryName =
  | "Financement et trésorerie"
  | "Financement et mouvements internes";

export type MainCategoryName =
  | IncomeCategoryName
  | ExpenseCategoryName
  | TransferCategoryName;

export type CategoryGroup = MainCategoryName;

export interface Category {
  id: string;
  name: string;
  group?: CategoryGroup;
  type: "expense" | "income" | "transfer";
  nature: "fixe" | "variable";
  color: string;
  icon?: string;
  budgetMonthly?: number;
  description?: string;
  examples?: string[];
  subCategories?: string[];
  disabled?: boolean;
}

export interface AISuggestion {
  category: string;
  subCategory?: string;
  group?: CategoryGroup;
  confidence: number; // 0 - 100
  subConfidence?: number; // 0 - 100
  reason: string;
  ruleKeyword: string;
  supplier?: string;
}

export type SaleType =
  | "ponctuelle"
  | "recurrente"
  | "abonnement"
  | "renouvellement"
  | "remboursement"
  | "avoir";

export interface OfferProduct {
  id: string;
  structureId?: string;
  name: string;
  category?: string; // e.g. "Revenus" ou "Ventes et prestations"
  subCategory?: string; // e.g. "Abonnements & SaaS", "Formations & coaching"
  defaultPrice?: number;
  saleType: SaleType;
  active: boolean;
  description?: string;
  source?: "manual" | "sportigo" | "detected";
  subscriptionsCount?: number;
  activeSubs?: number;
  newSubs?: number;
  renewedSubs?: number;
  cancelledSubs?: number;
}

export type SportigoPaymentStatus =
  | "paye"          // Payé : recette réellement encaissée
  | "previsionnel"  // Prévisionnel ou À venir : recette prévisionnelle uniquement
  | "echoue"        // Échoué : ne pas compter comme recette
  | "rejete"        // Rejeté : ne pas compter comme recette
  | "opposition"    // Opposition : ne pas compter comme recette
  | "rembourse"     // Remboursé : diminuer les recettes encaissées
  | "en_cours";     // En cours : ne pas compter comme recette définitive

export interface SportigoPayment {
  id: string;
  structureId?: string;
  mandateRef?: string;
  datePresentation: string; // YYYY-MM-DD
  dateEncaissement?: string; // YYYY-MM-DD
  amount: number;
  status: SportigoPaymentStatus;
  customerName: string;
  customerEmail?: string;
  offerName: string;
  offerId?: string;
  saleType?: SaleType;
  paymentMethod: "SDD" | "CB" | "Virement" | "Autre";
  failureReason?: string;
  reconciledTxId?: string;
  reconciledStatus: "reconciled" | "pending" | "unmatched";
  sourceUrl?: string; // https://app.sportigo.io/fr/natif-body/finance/sdd
}

export interface SportigoConfig {
  connected: boolean;
  apiUrl?: string;
  apiKey?: string;
  webhookSecret?: string;
  autoSync: boolean;
  lastSyncDate?: string;
  directUrl: string; // https://app.sportigo.io/fr/natif-body/finance/sdd
}

export interface RevenueStatistics {
  totalRevenue: number;
  monthlyAvgRevenue: number;
  salesCount: number;
  subscriptionsCount: number;
  activeSubs: number;
  newSubs: number;
  renewedSubs: number;
  cancelledSubs: number;
  avgBasket: number;
  medianPrice: number;
  minPrice: number;
  maxPrice: number;
  priceStdDev: number;
  priceVarianceCoeff: number;
  monthlyRevenueStdDev: number;
  revenueStability: "stables" | "variables";
  priceHomogeneity: "homogenes" | "tres_disperses";
  trend: "en_hausse" | "stable" | "en_baisse";
  trendPct: number;
}

export interface CrmMonthlyMetrics {
  paidThisMonth: number;
  expectedThisMonth: number;
  refundsThisMonth: number;
  failuresThisMonth: number;
  failureAmountThisMonth: number;
  failureCountThisMonth: number;
  successRate: number;
  failureRate: number;
  gapExpectedPaid: number;
  pendingAmount: number;
  alertFailureSpike?: string;
  monthlyEvolution: { month: string; paid: number; expected: number; failed: number }[];
  paymentsByOffer: { offerName: string; paidAmount: number; count: number; failedCount: number }[];
}

export interface Transaction {
  id: string;
  date: string;
  label: string;
  amount: number;
  category?: string;
  subCategory?: string;
  supplier?: string;
  auto?: boolean;
  verified?: boolean;
  note?: string;
  sourceFile?: string;

  // Niveaux de détail facultatifs pour les recettes
  offerId?: string;
  offerName?: string;
  saleType?: SaleType;
  quantity?: number;

  // Rapprochement CRM externe (Sportigo)
  crmSource?: "sportigo" | "other";
  crmPaymentId?: string;
  crmReconciled?: boolean;
  crmStatus?: SportigoPaymentStatus;
}

export interface FileTriageSummary {
  name: string;
  size: number;
  totalInFile: number;
  newInFile: number;
  duplicatesInFile: number;
}

export interface ImportTriageReport {
  added: number;
  duplicates: number;
  total: number;
  newTxs: Transaction[];
  duplicateTxs: Transaction[];
  filesSummary?: FileTriageSummary[];
}

export interface HistorySnapshot {
  id: string;
  description: string;
  txs: Transaction[];
  rules: Rule[];
  categories: Category[];
  timestamp: number;
}

export interface Rule {
  id: string;
  p: string; // pattern (regex or keyword)
  c: string; // category name
  sc?: string; // optional sub-category name
  keyword?: string;
  category?: string;
  subCategory?: string;
}

export type StructureType =
  | "societe"
  | "association"
  | "independant"
  | "holding"
  | "autre";

export type UserRole =
  | "proprietaire"
  | "administrateur"
  | "membre"
  | "comptable";

export interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  addedAt: string;
  avatarColor?: string;
}

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  roleGlobal?: string;
  createdAt: string;
}

export type AppTheme = "light" | "dark" | "system";

export interface Structure {
  id: string;
  nom: string;
  type: StructureType;
  siren?: string;
  activite?: string;
  devise: string; // "EUR", "USD", "GBP", "CHF"
  symboleDevise?: string; // "€", "$", "£", "CHF"
  debutExercice: string; // "01", "04", "09", etc.
  soldeInitial: number;
  seuilCritique: number;
  alerteDepenseInhabituelle: number;
  pointMortManuel?: number;
  members: TeamMember[];
  createdAt: string;
  updatedAt: string;
}

export interface CompanyProfile {
  id?: string;
  nom: string;
  type?: StructureType;
  siren?: string;
  activite: string;
  email: string;
  responsable?: string;
  devise?: string;
  debutExercice?: string;
  soldeInitial: number;
  dateInitial?: string;
  seuilCritique: number;
  alerteDepenseInhabituelle: number;
  rappelActif: boolean;
  jourRappel: number;
  pointMortManuel?: number;
}

export type ClubProfile = CompanyProfile;

export interface ForecastItem {
  id: string;
  label: string;
  amount: number;
  date: string; // YYYY-MM
  type: "income" | "expense";
  nature?: "fixe" | "variable" | "exceptionnelle";
  category?: string;
}

export interface BudgetForecast {
  expectedMonthlyIncome: number;
  fixedExpenses: number;
  variableExpenses: number;
  exceptions: ForecastItem[];
}

export interface AlertAction {
  id: string;
  level: "green" | "orange" | "red";
  title: string;
  message: string;
  category?: string;
  type: "over_budget" | "deficit" | "burn_rate" | "unusual_tx" | "missing_income" | "recommendation";
  actionLabel?: string;
  actionType?: "view_txs" | "classify" | "forecast" | "settings";
  targetCategory?: string;
}

export type FinancialDocumentType =
  | "bank_statement_pdf" // Relevé bancaire PDF
  | "bank_transactions_tabular" // Fichier Excel / CSV de transactions bancaires
  | "balance_sheet" // Bilan comptable
  | "income_statement" // Compte de résultat
  | "combined_balance_and_pnl" // Document contenant à la fois un bilan et un compte de résultat
  | "fec_accounting" // Fichier des Écritures Comptables (FEC)
  | "other_financial"; // Autre document financier

export type DocumentKind =
  | "bank_statement"
  | "balance_sheet"
  | "income_statement"
  | "combined_bilan_cr"
  | "fec_accounting"
  | "unknown";

export interface DetectedDocumentInfo {
  id: string;
  file: File;
  fileName: string;
  fileSize: number;
  detectedType: FinancialDocumentType;
  typeTitle: string; // e.g. "Relevé bancaire PDF"
  confirmationHeading: string; // e.g. "Nous avons détecté : Relevé bancaire PDF"
  badgeLabel: string;
  confidence: number; // 0 - 100
  reasons: string[];
  extractedText?: string;
  analysisResult?: any;
  tabularSample?: {
    headers: string[];
    sampleRows: any[][];
    rowCount: number;
  };
}

export interface IncomeStatementCategoryMetric {
  category: string;
  amount: number;
  pct: number;
  type: "product" | "charge";
}

export interface IncomeStatementData {
  id: string;
  documentName: string;
  documentTitle: string;
  exercice: string; // e.g. "2024" or "2025"
  periodLabel: string; // e.g. "Du 01/01/2024 au 31/12/2024"
  detectedDate: string;
  
  // Produits & Chiffre d'affaires
  chiffreAffaires: number;
  autresProduits: number;
  totalProduits: number;

  // Charges de l'exercice
  chargesExploitation: number;
  chargesPersonnel: number;
  chargesExternes: number; // Locaux, prestataires, logiciels, marketing
  chargesFinancieres: number; // Frais bancaires, intérêts
  totalCharges: number;

  // Résultats
  resultatExploitation: number;
  resultatNet: number;

  // Détails par grandes catégories
  topProductCategories?: IncomeStatementCategoryMetric[];
  topExpenseCategories?: IncomeStatementCategoryMetric[];

  pointsForts: string[];
  pointsAttention: string[];
  valide: boolean;
  dateValidation?: string;
}

export interface CombinedFinancialData {
  id: string;
  documentName: string;
  documentTitle: string;
  exercice: string;
  detectedDate: string;
  balanceSheet: BalanceSheetData;
  incomeStatement: IncomeStatementData;
  valide: boolean;
  dateValidation?: string;
}

export interface BalanceSheetMetric {
  key: string;
  label: string;
  amount: number | null;
  status: "recognized" | "uncertain" | "missing";
  sourcePage?: number | string;
  notes?: string;
}

export interface BalanceSheetData {
  id: string;
  documentName: string;
  documentType: DocumentKind;
  documentTitle: string;
  exercice: string;
  detectedDate: string;
  
  // Trésorerie de clôture : banque, caisse et disponibilités
  tresorerieCloture: number;
  // Créances : sommes restant à recevoir
  creances: number;
  // Dettes : fournisseurs, fiscales/sociales, emprunts, découverts
  dettes: number;
  dettesDetail?: {
    fournisseurs?: number;
    fiscalesSociales?: number;
    emprunts?: number;
    decouverts?: number;
  };
  // Fonds propres / fonds associatifs
  fondsPropres: number;
  // Résultat de l'exercice
  resultatExercice: number;
  // Produits annuels : cotisations, ventes, subventions, sponsoring, etc.
  produitsAnnuels: number;
  // Charges annuelles : salaires, locaux, achats, logiciels, etc.
  chargesAnnuelles: number;
  // Immobilisations et amortissements
  immobilisationsNettes?: number;
  amortissements?: number;

  metricsList: BalanceSheetMetric[];

  // Synthèse santé financière calculée
  tresorerieNetteEstimee: number; // tresorerieCloture + creances - dettes
  risquesFinanciers: string[];
  pointsForts: string[];
  valide: boolean;
  dateValidation?: string;
}

export interface BankStatement {
  id: string;
  fileName: string;
  bankName?: string;
  accountNumber?: string;
  accountIban?: string;
  accountName?: string;
  holderName?: string;
  periodStart: string; // "YYYY-MM-DD"
  periodEnd: string;   // "YYYY-MM-DD"
  periodMonth: string; // "YYYY-MM" (e.g. "2026-10")
  periodLabel: string; // e.g. "Octobre 2026"
  closingDate?: string; // "YYYY-MM-DD", e.g. "2026-10-08"
  closingDateLabel?: string; // e.g. "8 octobre 2026"
  openingBalance: number; // Solde précédent / début de mois
  closingBalance: number; // Solde final / clôture officiel
  totalDebits?: number;
  totalCredits?: number;
  transactionsCount: number;
  transactionsSum: number; // Somme nette des mouvements dans la période
  reconciled: boolean; // closingBalance ≈ openingBalance + transactionsSum
  discrepancy: number; // Écart réel s'il existe (closingBalance - (openingBalance + transactionsSum))
  importedAt: string;
  status: "matched_existing" | "new_imported" | "reconciled" | "discrepancy_found";
  summaryMessage: string;
  enrichedLabelsCount?: number;
}

export interface BankAccountSummary {
  id: string; // unique identifier (iban, account number or bank name)
  accountName: string; // e.g. "Compte principal BoursoBank"
  bankName: string;
  accountIban?: string;
  accountNumber?: string;
  latestClosingBalance: number;
  latestClosingDate: string; // "YYYY-MM-DD"
  latestClosingDateLabel: string; // "8 octobre 2026"
  latestStatementId: string;
  latestStatementFileName: string;
  openingBalance: number;
  totalDebits: number;
  totalCredits: number;
  transactionsSum: number;
  calculatedBalance: number;
  reconciled: boolean;
  discrepancy: number;
  postStatementTxsCount: number;
  postStatementTxsSum: number;
  currentEstimatedBalance: number;
}

export interface BankStatementReconciliation {
  statement: BankStatement;
  caseType: "matched_existing" | "new_imported";
  existingTxsFound: number;
  newTxsExtracted: number;
  mergedTxs: Transaction[];
  enrichedLabelsCount: number;
  openingBalance: number;
  closingBalance: number;
  calculatedClosing: number;
  discrepancy: number;
  isReconciled: boolean;
  userMessage: string;
}

export type TaxViewMode = "TTC" | "HT";

export interface FecEntry {
  id: string;
  journalCode: string; // "AC", "VT", "BQ", "OD", etc.
  journalLib: string;  // "Achats", "Ventes", "Banque", etc.
  ecritureNum: string; // Numéro d'écriture séquentiel
  ecritureDate: string; // "YYYY-MM-DD"
  compteNum: string;   // "606400", "706000", "445660", "401...", "512..."
  compteLib: string;   // Libellé officiel du compte
  compAuxNum?: string; // Compte auxiliaire tiers (e.g. "TIIME", "STRIPE")
  compAuxLib?: string; // Nom du tiers / fournisseur / client
  pieceRef?: string;   // Référence de pièce (facture, reçu)
  pieceDate?: string;  // Date de pièce
  ecritureLib: string; // Libellé de l'écriture
  debit: number;       // Débit
  credit: number;      // Crédit
  montant?: number;
  amountHT?: number;   // Montant HT pour charges (classe 6) ou produits (classe 7)
  tvaAmount?: number;  // Montant TVA associé
  amountTTC?: number;  // Montant TTC associé
  
  // Classification
  type?: "charge" | "product" | "tva" | "bank" | "third_party" | "financing_other";
  category?: string;    // Rattaché à l'une des 14 catégories existantes
  subCategory?: string; // Sous-catégorie existante
  confidence?: "certified" | "estimated" | "unknown" | "high" | "medium" | "low"; // "HT confirmé" | "HT estimé" | "HT inconnu"
  suggestedCategories?: string[]; // Catégories existantes suggérées si incertain
  isReviewed?: boolean;
  isUnresolved?: boolean;
}

export interface FecJournalSummary {
  code: string;
  libelle?: string;
  lib?: string;
  entriesCount?: number;
  count?: number;
  totalDebit?: number;
  debit?: number;
  totalCredit?: number;
  credit?: number;
}

export interface FecDocumentData {
  id: string;
  fileName: string;
  fileSize?: number;
  importedAt: string; // "YYYY-MM-DD" ou ISO
  exercice: string;   // e.g. "2026"
  fiscalYear?: number | string;
  periodStart?: string; // "YYYY-MM-DD"
  periodEnd?: string;   // "YYYY-MM-DD"
  periodLabel?: string; // e.g. "Du 01/01/2026 au 31/10/2026"
  periodCovered?: string;
  entriesCount?: number;
  totalEntries?: number;
  totalDebits?: number;
  totalCredits?: number;
  totalDebit?: number;
  totalCredit?: number;
  isBalanced?: boolean; // totalDebits === totalCredits (à 0.05€ près)
  status?: "valide" | "a_verifier";
  readStatus?: "valide" | "a_verifier";
  statusLabel?: string; // "Confirmé Art. A.47 A-1"
  
  // Vision HT & TVA officielle du Grand Livre
  chiffreAffairesHT?: number;
  totalProduitsHT?: number;
  depensesHT?: number;
  totalChargesHT?: number;
  resultatHT?: number;
  resultatNetHT?: number;
  tvaCollectee?: number;
  tvaDeductible?: number;
  tvaNette?: number; // tvaCollectee - tvaDeductible
  unresolvedEntriesCount?: number;
  
  // Détails comptables
  journals: FecJournalSummary[];
  chargesByCategory?: Record<string, number>;
  productsByCategory?: Record<string, number>;
  entries: FecEntry[];
  unresolvedEntries?: FecEntry[];
  rawContentSample?: string;
}


