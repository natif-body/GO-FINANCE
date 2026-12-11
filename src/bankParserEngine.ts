import { Transaction, Rule } from "./types";
import { uid, extractSupplier, getAISuggestion } from "./utils";
import { normalizeCategory, normalizeSubCategory } from "./data";
import { loadXlsxLib } from "./parsers";

export interface ColumnMapping {
  dateCol: number | null;
  valueDateCol: number | null;
  labelCol: number | null;
  amountMode: "single" | "debit_credit";
  amountCol: number | null;
  debitCol: number | null;
  creditCol: number | null;
  beneficiaryCol: number | null;
  balanceCol: number | null;
  refCol: number | null;
  typeCol: number | null;
}

export interface SheetData {
  name: string;
  rowCount: number;
  matrix: string[][];
}

export interface TabularFileAnalysis {
  fileName: string;
  fileSize: number;
  sheets: SheetData[];
  selectedSheetIndex: number;
  headerRowIndex: number;
  headers: string[];
  mapping: ColumnMapping;
  sampleRows: string[][];
  totalDataRows: number;
}

export interface CategorizedImportResult {
  transactions: Transaction[];
  totalParsed: number;
  highConfidenceCount: number;
  mediumConfidenceCount: number;
  lowConfidenceCount: number;
  recurringGroups: {
    pattern: string;
    count: number;
    totalAmount: number;
    suggestedCategory: string;
    suggestedReason: string;
    txIds: string[];
  }[];
}

/**
 * Robust French amount parser
 * Handles "1 250,50 €", "1250,50-", "(1250,50)", "1250.50", " - 45,00 EUR"
 */
export function parseFrenchAmount(val: any): number {
  if (val === undefined || val === null) return 0;
  if (typeof val === "number") return isNaN(val) ? 0 : val;

  let str = String(val).trim();
  if (!str) return 0;

  // Check for negative indicators
  const hasTrailingMinus = str.endsWith("-");
  const hasLeadingMinus = str.startsWith("-") || str.startsWith("–") || str.startsWith("—");
  const hasParentheses = /^\(.*\)$/.test(str);
  const isNegative = hasTrailingMinus || hasLeadingMinus || hasParentheses;

  // Clean characters: spaces, non-breaking spaces, euro signs, currency codes, brackets
  str = str
    .replace(/[\u00A0\u202F\s€$£]/g, "")
    .replace(/EUR|Eur|eur/g, "")
    .replace(/[()\-+–—]/g, "")
    .trim();

  // If both dot and comma exist, e.g. "1.250,50" -> dot is thousand sep, comma is decimal
  if (str.includes(".") && str.includes(",")) {
    str = str.replace(/\./g, "").replace(",", ".");
  } else if (str.includes(",")) {
    str = str.replace(",", ".");
  }

  let num = parseFloat(str);
  if (isNaN(num)) return 0;

  if (isNegative && num > 0) {
    num = -num;
  }
  return Math.round(num * 100) / 100;
}

/**
 * Robust date parser
 * Handles Excel serial numbers (45230), DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, DD.MM.YYYY
 */
export function parseFlexibleDate(val: any, defaultYear?: string): string {
  if (val === undefined || val === null) {
    return new Date().toISOString().substring(0, 10);
  }

  // Handle Excel date serial number (e.g. 45230)
  if (typeof val === "number" || (!isNaN(Number(val)) && !String(val).includes("/") && !String(val).includes("-") && Number(val) > 20000 && Number(val) < 60000)) {
    const serial = Number(val);
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const date = new Date(excelEpoch.getTime() + serial * 86400000);
    if (!isNaN(date.getTime())) {
      return date.toISOString().substring(0, 10);
    }
  }

  const str = String(val).trim();

  const frMonths: Record<string, string> = {
    jan: "01", janv: "01", janvier: "01",
    fev: "02", févr: "02", fevrier: "02", février: "02",
    mar: "03", mars: "03",
    avr: "04", avril: "04",
    mai: "05",
    jui: "06", juin: "06",
    jul: "07", juil: "07", juillet: "07",
    aou: "08", août: "08", aout: "08",
    sep: "09", sept: "09", septembre: "09",
    oct: "10", octo: "10", octobre: "10",
    nov: "11", novembre: "11",
    dec: "12", déc: "12", decembre: "12", décembre: "12",
  };

  // Match French textual date: "31 octobre 2026", "1er octobre 2026", "14 janvier 2025"
  const mFr = str.toLowerCase().match(/(\d{1,2})(?:er)?\s+([a-zà-ÿ\.]+)(?:\s+(\d{2,4}))?/i);
  if (mFr && frMonths[mFr[2].replace(".", "")]) {
    const day = mFr[1].padStart(2, "0");
    const month = frMonths[mFr[2].replace(".", "")];
    let year = mFr[3] || defaultYear || "2026";
    if (year.length === 2) year = `20${year}`;
    const yNum = Number(year);
    if (isNaN(yNum) || yNum < 2018 || yNum > 2038) {
      year = defaultYear && Number(defaultYear) >= 2018 && Number(defaultYear) <= 2038 ? defaultYear : "2026";
    }
    return `${year}-${month}-${day}`;
  }

  // Match DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const m1 = str.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/);
  if (m1) {
    let year = m1[3];
    if (year.length === 2) {
      year = Number(year) > 70 ? `19${year}` : `20${year}`;
    }
    const yNum = Number(year);
    if (isNaN(yNum) || yNum < 2018 || yNum > 2038) {
      year = defaultYear && Number(defaultYear) >= 2018 && Number(defaultYear) <= 2038 ? defaultYear : "2026";
    }
    const month = m1[2].padStart(2, "0");
    const day = m1[1].padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // Match YYYY-MM-DD or YYYY/MM/DD
  const m2 = str.match(/(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})/);
  if (m2) {
    let year = m2[1];
    const yNum = Number(year);
    if (isNaN(yNum) || yNum < 2018 || yNum > 2038) {
      year = defaultYear && Number(defaultYear) >= 2018 && Number(defaultYear) <= 2038 ? defaultYear : "2026";
    }
    const month = m2[2].padStart(2, "0");
    const day = m2[3].padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  return new Date().toISOString().substring(0, 10);
}

/**
 * Split a CSV line respecting quoted fields
 */
function parseCSVLine(line: string, delim: string): string[] {
  const result: string[] = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === delim && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else {
      cur += c;
    }
  }
  result.push(cur.trim());
  return result;
}

/**
 * Detect delimiter of CSV text
 */
function detectCSVDelimiter(txt: string): string {
  const lines = txt.split(/\r?\n/).slice(0, 10).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return ";";

  const counts: Record<string, number> = { ";": 0, ",": 0, "\t": 0 };
  for (const l of lines) {
    counts[";"] += (l.match(/;/g) || []).length;
    counts[","] += (l.match(/,/g) || []).length;
    counts["\t"] += (l.match(/\t/g) || []).length;
  }

  if (counts[";"] >= counts[","] && counts[";"] >= counts["\t"]) return ";";
  if (counts[","] > counts[";"] && counts[","] >= counts["\t"]) return ",";
  if (counts["\t"] > 0) return "\t";
  return ";";
}

/**
 * Parse CSV text into a 2D matrix of strings
 */
export function csvToMatrix(txt: string): string[][] {
  const delim = detectCSVDelimiter(txt);
  const rawLines = txt.split(/\r?\n/);
  const matrix: string[][] = [];

  for (const line of rawLines) {
    if (!line.trim()) continue;
    matrix.push(parseCSVLine(line, delim));
  }
  return matrix;
}

/**
 * Parse an Excel buffer into sheet matrices
 */
export async function excelToSheets(buf: ArrayBuffer): Promise<SheetData[]> {
  const X = await loadXlsxLib();
  const wb = X.read(buf, { type: "array", cellDates: false });
  const sheets: SheetData[] = [];

  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    if (!ws) continue;
    const rawRows: any[][] = X.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" });
    const stringMatrix: string[][] = rawRows
      .map((row) => (Array.isArray(row) ? row.map((cell) => (cell !== undefined && cell !== null ? String(cell).trim() : "")) : []))
      .filter((row) => row.some((c) => c !== ""));

    sheets.push({
      name,
      rowCount: stringMatrix.length,
      matrix: stringMatrix,
    });
  }

  return sheets;
}

/**
 * Auto-detect header row by scoring rows 0..25 for bank column keywords
 */
export function detectHeaderRow(matrix: string[][]): {
  headerRowIndex: number;
  headers: string[];
} {
  if (matrix.length === 0) {
    return { headerRowIndex: 0, headers: [] };
  }

  let bestIndex = 0;
  let bestScore = -1;

  const maxScan = Math.min(matrix.length, 25);

  for (let i = 0; i < maxScan; i++) {
    const row = matrix[i];
    if (!row || row.length < 2) continue;

    let score = 0;
    const rowStr = row.map((c) => c.toLowerCase()).join(" | ");

    // Check for high-value banking keywords
    if (/date(\s+de|\s+op|\s+valeur)?\b/i.test(rowStr)) score += 4;
    if (/libell[ée]|description|intitul[ée]|motif|d[ée]tail|texte|op[ée]ration/i.test(rowStr)) score += 4;
    if (/montant|d[ée]bit|cr[ée]dit|amount|valeur/i.test(rowStr)) score += 4;
    if (/solde|balance/i.test(rowStr)) score += 2;
    if (/b[ée]n[ée]ficiaire|[ée]metteur|tiers|contrepartie/i.test(rowStr)) score += 2;
    if (/r[ée]f[ée]rence|ref\b|num[ée]ro/i.test(rowStr)) score += 2;
    if (/type\s+d'op|moyen|cat[ée]gorie/i.test(rowStr)) score += 1;

    // Discard rows that look like purely metadata, title, account IBAN header, or empty notes
    if (/iban|bic|titulaire|relev[ée]\s+de\s+compte|solde\s+initial|solde\s+au/i.test(rowStr) && score < 4) {
      score -= 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }

  // If no strong header found, fallback to 0
  if (bestScore <= 2 && matrix.length > 0) {
    // Check if row 0 has any text
    bestIndex = 0;
  }

  const rawHeaders = matrix[bestIndex] || [];
  // Ensure every column has a label
  const headers = rawHeaders.map((h, idx) => (h && h.trim() ? h.trim() : `Colonne ${idx + 1}`));

  return { headerRowIndex: bestIndex, headers };
}

/**
 * Auto-detect column mapping given headers and first data rows
 */
export function autoDetectColumnMapping(headers: string[], sampleRows: string[][]): ColumnMapping {
  const mapping: ColumnMapping = {
    dateCol: null,
    valueDateCol: null,
    labelCol: null,
    amountMode: "single",
    amountCol: null,
    debitCol: null,
    creditCol: null,
    beneficiaryCol: null,
    balanceCol: null,
    refCol: null,
    typeCol: null,
  };

  const normHeaders = headers.map((h) => h.toLowerCase().trim());

  // Helper: check if a column mostly contains valid dates in sample rows
  const colContainsDates = (colIdx: number) => {
    let dateHits = 0;
    for (const r of sampleRows.slice(0, 5)) {
      const val = r[colIdx];
      if (!val) continue;
      if (/\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/.test(val) || /\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2}/.test(val)) {
        dateHits++;
      }
    }
    return dateHits >= 2;
  };

  // Helper: check if a column mostly contains numbers/amounts in sample rows
  const colContainsAmounts = (colIdx: number) => {
    let numHits = 0;
    for (const r of sampleRows.slice(0, 5)) {
      const val = r[colIdx];
      if (!val) continue;
      const parsed = parseFrenchAmount(val);
      if (parsed !== 0 || /^[0-9\s,\.\-€\(\)]+$/.test(val.trim())) {
        numHits++;
      }
    }
    return numHits >= 2;
  };

  // 1. DATE detection
  for (let i = 0; i < normHeaders.length; i++) {
    const h = normHeaders[i];
    if (/date.*valeur/i.test(h)) {
      mapping.valueDateCol = i;
    } else if (/date.*op[ée]ration|date.*mouvement|date\b/i.test(h)) {
      if (mapping.dateCol === null) mapping.dateCol = i;
    }
  }
  // Fallback date detection: if null, inspect samples
  if (mapping.dateCol === null) {
    for (let i = 0; i < headers.length; i++) {
      if (colContainsDates(i)) {
        mapping.dateCol = i;
        break;
      }
    }
  }

  // 2. DEBIT & CREDIT vs SINGLE AMOUNT
  let debitIdx: number | null = null;
  let creditIdx: number | null = null;
  let amountIdx: number | null = null;

  for (let i = 0; i < normHeaders.length; i++) {
    const h = normHeaders[i];
    if (/d[ée]bit|d[ée]pense|retrait/i.test(h)) debitIdx = i;
    else if (/cr[ée]dit|recette|versement|rentr[ée]e/i.test(h)) creditIdx = i;
    else if (/montant|amount|valeur/i.test(h) && !/solde/i.test(h)) amountIdx = i;
  }

  if (debitIdx !== null && creditIdx !== null) {
    mapping.amountMode = "debit_credit";
    mapping.debitCol = debitIdx;
    mapping.creditCol = creditIdx;
  } else if (amountIdx !== null) {
    mapping.amountMode = "single";
    mapping.amountCol = amountIdx;
  } else {
    // Check columns with numbers
    const numCols = headers.map((_, i) => i).filter((i) => i !== mapping.dateCol && colContainsAmounts(i));
    if (numCols.length >= 2) {
      mapping.amountMode = "debit_credit";
      mapping.debitCol = numCols[0];
      mapping.creditCol = numCols[1];
    } else if (numCols.length === 1) {
      mapping.amountMode = "single";
      mapping.amountCol = numCols[0];
    }
  }

  // 3. LIBELLÉ / DESCRIPTION (CRUCIAL: NEVER LOSE OR IGNORE!)
  for (let i = 0; i < normHeaders.length; i++) {
    const h = normHeaders[i];
    if (i === mapping.dateCol || i === mapping.amountCol || i === mapping.debitCol || i === mapping.creditCol) continue;

    if (/libell[ée].*complet|libell[ée].*brut|d[ée]tail.*op[ée]ration/i.test(h)) {
      mapping.labelCol = i;
      break;
    }
    if (/libell[ée]|description|motif|intitul[ée]|d[ée]tail|texte|communication/i.test(h)) {
      if (mapping.labelCol === null) mapping.labelCol = i;
    }
  }

  // If still null, pick the longest text column in samples
  if (mapping.labelCol === null) {
    let bestTextCol: number | null = null;
    let maxAvgLen = 0;
    for (let i = 0; i < headers.length; i++) {
      if (i === mapping.dateCol || i === mapping.amountCol || i === mapping.debitCol || i === mapping.creditCol) continue;
      let totalLen = 0;
      let count = 0;
      for (const r of sampleRows.slice(0, 10)) {
        if (r[i]) {
          totalLen += r[i].length;
          count++;
        }
      }
      const avg = count > 0 ? totalLen / count : 0;
      if (avg > maxAvgLen) {
        maxAvgLen = avg;
        bestTextCol = i;
      }
    }
    mapping.labelCol = bestTextCol !== null ? bestTextCol : (headers.length > 1 ? 1 : 0);
  }

  // 4. BENEFICIARY / EMITTER
  for (let i = 0; i < normHeaders.length; i++) {
    const h = normHeaders[i];
    if (i === mapping.labelCol || i === mapping.dateCol || i === mapping.amountCol || i === mapping.debitCol || i === mapping.creditCol) continue;
    if (/b[ée]n[ée]ficiaire|[ée]metteur|tiers|nom.*tiers|contrepartie/i.test(h)) {
      mapping.beneficiaryCol = i;
      break;
    }
  }

  // 5. SOLDE (BALANCE)
  for (let i = 0; i < normHeaders.length; i++) {
    const h = normHeaders[i];
    if (/solde|balance/i.test(h)) {
      mapping.balanceCol = i;
      break;
    }
  }

  // 6. REFERENCE
  for (let i = 0; i < normHeaders.length; i++) {
    const h = normHeaders[i];
    if (i === mapping.labelCol || i === mapping.dateCol) continue;
    if (/r[ée]f[ée]rence|ref\b|num[ée]ro.*op[ée]ration|id.*transaction/i.test(h)) {
      mapping.refCol = i;
      break;
    }
  }

  // 7. TYPE D'OPÉRATION
  for (let i = 0; i < normHeaders.length; i++) {
    const h = normHeaders[i];
    if (i === mapping.labelCol || i === mapping.dateCol) continue;
    if (/type\s+d'op|type\s+op|mode\s+r[ée]gl|nature/i.test(h)) {
      mapping.typeCol = i;
      break;
    }
  }

  return mapping;
}

/**
 * Inspect an uploaded file (CSV, XLS, XLSX) and return analysis + proposed mapping
 */
export async function analyzeTabularFile(file: File): Promise<TabularFileAnalysis> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  let sheets: SheetData[] = [];

  if (extension === "csv" || extension === "tsv" || extension === "txt") {
    const text = await file.text();
    const matrix = csvToMatrix(text);
    sheets = [{
      name: "Données CSV",
      rowCount: matrix.length,
      matrix,
    }];
  } else {
    // Excel XLS / XLSX
    const buf = await file.arrayBuffer();
    sheets = await excelToSheets(buf);
  }

  if (sheets.length === 0) {
    throw new Error("Aucune feuille de calcul exploitable trouvée dans le fichier.");
  }

  // Auto-pick sheet with the most rows / best banking content
  let bestSheetIdx = 0;
  let maxRows = -1;
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].rowCount > maxRows) {
      maxRows = sheets[i].rowCount;
      bestSheetIdx = i;
    }
  }

  const selectedSheet = sheets[bestSheetIdx];
  const { headerRowIndex, headers } = detectHeaderRow(selectedSheet.matrix);

  const dataRows = selectedSheet.matrix.slice(headerRowIndex + 1);
  const sampleRows = dataRows.slice(0, 20);
  const mapping = autoDetectColumnMapping(headers, sampleRows);

  return {
    fileName: file.name,
    fileSize: file.size,
    sheets,
    selectedSheetIndex: bestSheetIdx,
    headerRowIndex,
    headers,
    mapping,
    sampleRows,
    totalDataRows: dataRows.length,
  };
}

/**
 * Build transactions from mapped sheet data with full deduplication & high-performance classification
 */
export function buildTransactionsFromAnalysis(
  analysis: TabularFileAnalysis,
  mapping: ColumnMapping,
  existingTxs: Transaction[],
  rules: Rule[],
  sourceFileName?: string
): CategorizedImportResult {
  const selectedSheet = analysis.sheets[analysis.selectedSheetIndex];
  if (!selectedSheet) {
    return {
      transactions: [],
      totalParsed: 0,
      highConfidenceCount: 0,
      mediumConfidenceCount: 0,
      lowConfidenceCount: 0,
      recurringGroups: [],
    };
  }

  const rawDataRows = selectedSheet.matrix.slice(analysis.headerRowIndex + 1);
  const parsedTxs: Transaction[] = [];

  // Deduplication set: intra-batch and against existing transactions
  const seenKeys = new Set<string>();
  for (const ex of existingTxs) {
    const d = (ex.date || "").trim();
    const l = (ex.label || "").trim().toLowerCase().replace(/\s+/g, " ");
    const amt = Math.abs(Number(ex.amount) || 0).toFixed(2);
    const dir = (ex.amount || 0) < 0 ? "D" : "C";
    seenKeys.add(`${d}_${l}_${dir}${amt}`);
  }

  for (let rowIdx = 0; rowIdx < rawDataRows.length; rowIdx++) {
    const row = rawDataRows[rowIdx];
    if (!row || row.length === 0) continue;

    // 1. DATE
    let dateStr = "";
    if (mapping.dateCol !== null && row[mapping.dateCol] !== undefined) {
      dateStr = parseFlexibleDate(row[mapping.dateCol]);
    } else {
      dateStr = new Date().toISOString().substring(0, 10);
    }

    // 2. AMOUNT
    let amount = 0;
    if (mapping.amountMode === "debit_credit") {
      const debitVal = mapping.debitCol !== null ? parseFrenchAmount(row[mapping.debitCol]) : 0;
      const creditVal = mapping.creditCol !== null ? parseFrenchAmount(row[mapping.creditCol]) : 0;

      if (debitVal !== 0) {
        amount = -Math.abs(debitVal);
      } else if (creditVal !== 0) {
        amount = Math.abs(creditVal);
      }
    } else if (mapping.amountCol !== null && row[mapping.amountCol] !== undefined) {
      amount = parseFrenchAmount(row[mapping.amountCol]);
    }

    // Skip empty amount rows (often metadata or blank bottom lines)
    if (amount === 0) continue;

    // 3. LABEL (NEVER LOSE OR TRUNCATE RAW BANK LABEL)
    let label = "";
    if (mapping.labelCol !== null && row[mapping.labelCol] !== undefined) {
      label = String(row[mapping.labelCol]).trim();
    }

    // Secondary info: Beneficiary, reference, type
    const beneficiary = mapping.beneficiaryCol !== null && row[mapping.beneficiaryCol]
      ? String(row[mapping.beneficiaryCol]).trim()
      : "";
    const ref = mapping.refCol !== null && row[mapping.refCol]
      ? String(row[mapping.refCol]).trim()
      : "";
    const opType = mapping.typeCol !== null && row[mapping.typeCol]
      ? String(row[mapping.typeCol]).trim()
      : "";

    // If label is empty, fallback to beneficiary or opType
    if (!label && beneficiary) {
      label = beneficiary;
    } else if (!label) {
      label = opType ? `${opType} opération` : "Opération bancaire";
    }

    // Combine beneficiary into label if label is extremely short, but keep raw label clean
    let fullLabel = label;
    if (beneficiary && !fullLabel.toLowerCase().includes(beneficiary.toLowerCase())) {
      fullLabel = `${label} - ${beneficiary}`;
    }

    // Deduplication check
    const dedupKey = `${dateStr}_${fullLabel.trim().toLowerCase().replace(/\s+/g, " ")}_${amount < 0 ? "D" : "C"}${Math.abs(amount).toFixed(2)}`;
    if (seenKeys.has(dedupKey)) {
      continue;
    }
    seenKeys.add(dedupKey);

    // Clean supplier extraction
    const supplier = beneficiary || extractSupplier(fullLabel);

    parsedTxs.push({
      id: uid(),
      date: dateStr,
      label: fullLabel,
      amount,
      supplier,
      auto: false,
      sourceFile: sourceFileName || analysis.fileName,
      note: ref ? `Réf: ${ref}` : undefined,
    });
  }

  // HIGH-PERFORMANCE CATEGORIZATION ENGINE
  return categorizeBatchFast(parsedTxs, rules, existingTxs);
}

/**
 * Fast vectorized categorization for thousands of transactions with confidence scores
 */
export function categorizeBatchFast(
  txs: Transaction[],
  rules: Rule[],
  existingTxs: Transaction[]
): CategorizedImportResult {
  let highCount = 0;
  let mediumCount = 0;
  let lowCount = 0;

  // Group recurring patterns for 1-click batch validation
  const patternGroupsMap = new Map<string, {
    count: number;
    totalAmount: number;
    suggestedCategory: string;
    suggestedReason: string;
    txIds: string[];
  }>();

  const categorizedTxs: Transaction[] = [];

  for (const tx of txs) {
    const lbl = tx.label || "";
    const supp = (tx.supplier || extractSupplier(lbl)).trim();

    // Get 2-level AI suggestion based on user rules, supplier memory, and heuristics
    const suggestion = getAISuggestion(tx, rules, existingTxs);
    const assignedCategory = suggestion.category;
    const assignedSubCategory = suggestion.subCategory; // Reliable or undefined
    const confidence = suggestion.confidence;
    const reason = suggestion.reason;

    // Determine confidence tier
    let isAuto = false;
    let finalCat = "";
    let finalSubCat: string | undefined = undefined;

    if (assignedCategory && confidence >= 90) {
      highCount++;
      isAuto = true;
      finalCat = assignedCategory;
      finalSubCat = assignedSubCategory;
    } else if (assignedCategory && confidence >= 70) {
      mediumCount++;
      isAuto = false;
      finalCat = assignedCategory;
      finalSubCat = assignedSubCategory;
    } else {
      lowCount++;
      isAuto = false;
      finalCat = assignedCategory || "";
      finalSubCat = undefined; // Never force subcategory when uncertain
    }

    const newTx: Transaction = {
      ...tx,
      category: finalCat,
      subCategory: finalSubCat,
      auto: isAuto,
      supplier: supp || extractSupplier(lbl),
    };

    categorizedTxs.push(newTx);

    // Track recurring patterns for 1-click batch validation
    const groupKey = supp && supp !== "Tiers" && supp !== "Opération" ? supp : "";
    if (groupKey && groupKey.length >= 3) {
      const existingGrp = patternGroupsMap.get(groupKey);
      if (existingGrp) {
        existingGrp.count++;
        existingGrp.totalAmount += tx.amount;
        existingGrp.txIds.push(tx.id);
      } else {
        patternGroupsMap.set(groupKey, {
          count: 1,
          totalAmount: tx.amount,
          suggestedCategory: assignedCategory || (tx.amount < 0 ? "Achats et fonctionnement" : "Ventes et prestations"),
          suggestedReason: reason || `Opérations associées à ${groupKey}`,
          txIds: [tx.id],
        });
      }
    }
  }

  // Filter groups with at least 2 occurrences for easy 1-click validation
  const recurringGroups = Array.from(patternGroupsMap.entries())
    .filter(([_, grp]) => grp.count >= 2)
    .map(([pattern, grp]) => ({
      pattern,
      count: grp.count,
      totalAmount: Math.round(grp.totalAmount * 100) / 100,
      suggestedCategory: grp.suggestedCategory,
      suggestedReason: grp.suggestedReason,
      txIds: grp.txIds,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    transactions: categorizedTxs,
    totalParsed: txs.length,
    highConfidenceCount: highCount,
    mediumConfidenceCount: mediumCount,
    lowConfidenceCount: lowCount,
    recurringGroups,
  };
}
