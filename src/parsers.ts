import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

// Use local worker bundled by Vite instead of external unpkg CDN
if (typeof pdfWorker === 'string') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;
}

import {
  Transaction,
  FinancialDocumentType,
  IncomeStatementData,
  CombinedFinancialData,
  BalanceSheetData,
  FecDocumentData,
  FecEntry,
  FecJournalSummary,
  Category,
  Rule,
} from "./types";
import { uid, extractSupplier, fmtDate, fmtMonth } from "./utils";
import { normalizeCategory, CATEGORY_SUBCATEGORIES_CONFIG } from "./data";

export function pAmt(s: string): number {
  if (!s) return 0;
  // Handle French format: "1 250,50 €", "1.250,50", "1,250.50", "- 45,00", "(50.00)"
  let clean = s.toString().trim();
  const isNegative = clean.startsWith("-") || clean.includes("(") || /débit|debit/i.test(clean);
  clean = clean.replace(/[\s\u00A0\u202F€\(\)]/gi, "").replace(/EUR/gi, "");
  if (clean.includes(",") && clean.includes(".")) {
    if (clean.lastIndexOf(",") > clean.lastIndexOf(".")) {
      clean = clean.replace(/\./g, "").replace(",", ".");
    } else {
      clean = clean.replace(/,/g, "");
    }
  } else if (clean.includes(",")) {
    clean = clean.replace(",", ".");
  }
  let v = parseFloat(clean);
  if (isNaN(v)) return 0;
  if (isNegative && v > 0) v = -v;
  return v;
}

export function pDt(s: string): string {
  if (!s) {
    const today = new Date();
    return today.toISOString().substring(0, 10);
  }
  const str = s.toString().trim();

  // French textual months
  const frMonths: Record<string, string> = {
    janvier: "01", janv: "01",
    février: "02", fevrier: "02", févr: "02", fevr: "02",
    mars: "03",
    avril: "04", avr: "04",
    mai: "05",
    juin: "06",
    juillet: "07", juil: "07",
    août: "08", aout: "08",
    septembre: "09", sept: "09",
    octobre: "10", oct: "10",
    novembre: "11", nov: "11",
    décembre: "12", decembre: "12", déc: "12", dec: "12",
  };
  const mFr = str.toLowerCase().match(/(\d{1,2})(?:er)?\s+([a-zà-ÿ]+)(?:\s+(20[1-3][0-9]))?/i);
  if (mFr && frMonths[mFr[2]]) {
    const day = mFr[1].padStart(2, "0");
    const month = frMonths[mFr[2]];
    const year = mFr[3] || "2026";
    return `${year}-${month}-${day}`;
  }

  // Match DD/MM/YYYY or DD-MM-YYYY
  const m = str.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/);
  if (m) {
    let yr = m[3].length === 2 ? `20${m[3]}` : m[3];
    const yNum = Number(yr);
    if (isNaN(yNum) || yNum < 2018 || yNum > 2038) {
      yr = "2026";
    }
    const mo = m[2].padStart(2, "0");
    const da = m[1].padStart(2, "0");
    return `${yr}-${mo}-${da}`;
  }
  // Match YYYY-MM-DD
  const m2 = str.match(/(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})/);
  if (m2) {
    let yr = m2[1];
    const yNum = Number(yr);
    if (isNaN(yNum) || yNum < 2018 || yNum > 2038) {
      yr = "2026";
    }
    const mo = m2[2].padStart(2, "0");
    const da = m2[3].padStart(2, "0");
    return `${yr}-${mo}-${da}`;
  }
  return new Date().toISOString().substring(0, 10);
}

export function parseCSV(txt: string): Transaction[] {
  const lines = txt.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  // Detect delimiter
  const sample = lines.slice(0, 10).join("\n");
  const semiCount = (sample.match(/;/g) || []).length;
  const commaCount = (sample.match(/,/g) || []).length;
  const tabCount = (sample.match(/\t/g) || []).length;
  let delim = ";";
  if (commaCount > semiCount && commaCount >= tabCount) delim = ",";
  else if (tabCount > semiCount && tabCount > commaCount) delim = "\t";

  // Parse into matrix
  const matrix: string[][] = lines.map((l) => {
    return l.split(delim).map((x) => x.replace(/^["']|["']$/g, "").trim());
  });

  // Header detection: scan first 25 rows
  let headerIdx = 0;
  let maxScore = -1;
  const maxScan = Math.min(matrix.length, 25);

  for (let i = 0; i < maxScan; i++) {
    const rowStr = matrix[i].join(" ").toLowerCase();
    let score = 0;
    if (/date/i.test(rowStr)) score += 3;
    if (/libell[ée]|description|motif|intitul[ée]|d[ée]tail/i.test(rowStr)) score += 3;
    if (/montant|d[ée]bit|cr[ée]dit|amount/i.test(rowStr)) score += 3;
    if (/solde|b[ée]n[ée]ficiaire/i.test(rowStr)) score += 1;
    if (score > maxScore) {
      maxScore = score;
      headerIdx = i;
    }
  }

  const headers = matrix[headerIdx] || [];
  let dateCol = 0;
  let labelCol = 1;
  let debitCol = -1;
  let creditCol = -1;
  let amountCol = -1;
  let benefCol = -1;

  headers.forEach((h, idx) => {
    const norm = h.toLowerCase().trim();
    if (/date.*op|date\b/i.test(norm) && dateCol === 0) dateCol = idx;
    else if (/libell[ée]|description|intitul[ée]|d[ée]tail/i.test(norm)) labelCol = idx;
    else if (/d[ée]bit/i.test(norm)) debitCol = idx;
    else if (/cr[ée]dit/i.test(norm)) creditCol = idx;
    else if (/montant|amount/i.test(norm)) amountCol = idx;
    else if (/b[ée]n[ée]ficiaire|[ée]metteur|tiers/i.test(norm)) benefCol = idx;
  });

  const txs: Transaction[] = [];
  const dataRows = matrix.slice(headerIdx + 1);

  dataRows.forEach((p) => {
    if (!p || p.length < 2) return;
    const dateVal = p[dateCol] || "";
    const date = pDt(dateVal);
    let label = (labelCol >= 0 && p[labelCol]) ? p[labelCol] : "Opération";
    if (benefCol >= 0 && p[benefCol] && !label.toLowerCase().includes(p[benefCol].toLowerCase())) {
      label = `${label} - ${p[benefCol]}`;
    }

    let amount = 0;
    if (debitCol >= 0 && creditCol >= 0) {
      const d = pAmt(p[debitCol] || "");
      const c = pAmt(p[creditCol] || "");
      if (d !== 0) amount = -Math.abs(d);
      else if (c !== 0) amount = Math.abs(c);
    } else if (amountCol >= 0) {
      amount = pAmt(p[amountCol] || "");
    } else if (p.length >= 3) {
      amount = pAmt(p[2] || "");
    }

    if (amount === 0) return;

    txs.push({
      id: uid(),
      date,
      label,
      amount,
      supplier: extractSupplier(label),
      auto: false,
    });
  });

  return txs;
}

export async function loadXlsxLib(): Promise<any> {
  if ((window as any).XLSX) return (window as any).XLSX;
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
    s.onload = () => res((window as any).XLSX);
    s.onerror = () => rej(new Error("Échec du chargement de la librairie Excel"));
    document.body.appendChild(s);
  });
}

export async function parseExcel(buf: ArrayBuffer): Promise<Transaction[]> {
  const X = await loadXlsxLib();
  const wb = X.read(buf, { type: "array" });
  if (!wb.SheetNames || wb.SheetNames.length === 0) return [];

  // Pick sheet with most rows
  let bestSheet = wb.Sheets[wb.SheetNames[0]];
  let maxRows = 0;
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    if (ws && ws["!ref"]) {
      const range = X.utils.decode_range(ws["!ref"]);
      const numRows = range.e.r - range.s.r + 1;
      if (numRows > maxRows) {
        maxRows = numRows;
        bestSheet = ws;
      }
    }
  }

  const rows: any[][] = X.utils.sheet_to_json(bestSheet, { header: 1, raw: false, defval: "" });
  if (rows.length === 0) return [];

  // Header detection
  let headerIdx = 0;
  let maxScore = -1;
  const maxScan = Math.min(rows.length, 25);

  for (let i = 0; i < maxScan; i++) {
    const r = rows[i];
    if (!r || r.length < 2) continue;
    const rowStr = r.map((c: any) => String(c || "")).join(" ").toLowerCase();
    let score = 0;
    if (/date/i.test(rowStr)) score += 3;
    if (/libell[ée]|description|motif|intitul[ée]|d[ée]tail/i.test(rowStr)) score += 3;
    if (/montant|d[ée]bit|cr[ée]dit|amount/i.test(rowStr)) score += 3;
    if (/solde|b[ée]n[ée]ficiaire/i.test(rowStr)) score += 1;
    if (score > maxScore) {
      maxScore = score;
      headerIdx = i;
    }
  }

  const headers = rows[headerIdx] || [];
  let dateCol = 0;
  let labelCol = 1;
  let debitCol = -1;
  let creditCol = -1;
  let amountCol = -1;
  let benefCol = -1;

  headers.forEach((h: any, idx: number) => {
    const norm = String(h || "").toLowerCase().trim();
    if (/date.*op|date\b/i.test(norm) && dateCol === 0) dateCol = idx;
    else if (/libell[ée]|description|intitul[ée]|d[ée]tail/i.test(norm)) labelCol = idx;
    else if (/d[ée]bit/i.test(norm)) debitCol = idx;
    else if (/cr[ée]dit/i.test(norm)) creditCol = idx;
    else if (/montant|amount/i.test(norm)) amountCol = idx;
    else if (/b[ée]n[ée]ficiaire|[ée]metteur|tiers/i.test(norm)) benefCol = idx;
  });

  const txs: Transaction[] = [];
  const dataRows = rows.slice(headerIdx + 1);

  dataRows.forEach((r) => {
    if (!r || r.length < 2) return;
    const dateVal = String(r[dateCol] || "");
    const date = pDt(dateVal);
    let label = (labelCol >= 0 && r[labelCol]) ? String(r[labelCol]).trim() : "Opération";
    if (benefCol >= 0 && r[benefCol]) {
      const b = String(r[benefCol]).trim();
      if (b && !label.toLowerCase().includes(b.toLowerCase())) {
        label = `${label} - ${b}`;
      }
    }

    let amount = 0;
    if (debitCol >= 0 && creditCol >= 0) {
      const d = pAmt(String(r[debitCol] || ""));
      const c = pAmt(String(r[creditCol] || ""));
      if (d !== 0) amount = -Math.abs(d);
      else if (c !== 0) amount = Math.abs(c);
    } else if (amountCol >= 0) {
      amount = pAmt(String(r[amountCol] || ""));
    } else if (r.length >= 3) {
      amount = pAmt(String(r[2] || ""));
    }

    if (amount === 0) return;

    txs.push({
      id: uid(),
      date,
      label,
      amount,
      supplier: extractSupplier(label),
      auto: false,
    });
  });

  return txs;
}

export async function parsePdfToText(
  file: File,
  onPageProgress?: (current: number, total: number) => void
): Promise<string> {
  const arr = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arr),
    disableRange: true,
    disableStream: true,
  });

  const pdf = await Promise.race([
    loadingTask.promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Délai de lecture PDF dépassé (20s)")), 20000)
    ),
  ]);

  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    if (onPageProgress) onPageProgress(i, pdf.numPages);
    try {
      const page = await pdf.getPage(i);
      const cnt = await page.getTextContent();
      
      let pageText = "";
      let lastY: number | null = null;
      let lastX: number | null = null;

      for (const item of cnt.items as any[]) {
        if (!item || typeof item.str !== "string") continue;
        const str = item.str;
        if (!str.trim() && !item.hasEOL) continue;

        const currentY = item.transform ? item.transform[5] : null;
        const currentX = item.transform ? item.transform[4] : null;

        // If vertical position changed significantly or explicit EOL: insert newline
        if (lastY !== null && currentY !== null && Math.abs(currentY - lastY) > 3) {
          pageText += "\n";
          lastX = null;
        } else if (item.hasEOL) {
          pageText += str + "\n";
          lastY = currentY;
          lastX = null;
          continue;
        } else if (lastX !== null && currentX !== null && currentX - lastX > 4) {
          pageText += " ";
        }

        pageText += str;
        lastY = currentY;
        lastX = currentX !== null ? currentX + (item.width || str.length * 5) : null;
      }
      text += pageText + "\n";
    } catch (pageErr) {
      console.warn(`Erreur lecture page ${i}:`, pageErr);
    }
  }
  return text;
}

// Check if a document is unambiguously a bank statement
export function isLikelyBankStatement(fileName: string, text: string): boolean {
  const fn = (fileName || "").toLowerCase();
  const tx = (text || "").toLowerCase();

  // Strong filename indicators (Tiime, Qonto, Shine, standard bank statements, IBAN in name)
  if (
    /statement|relev|extrait|compte|mouvement|operat|banque|bank|tiime|qonto|shine|bourso|revolut|bnp|sg_|ca_|cic_|lcl_|bpce/i.test(fn) ||
    /fr\d{2}\s*\d{4}/i.test(fn)
  ) {
    return true;
  }

  // Strong content indicators
  if (
    /relevé\s+de\s+compte|relevé\s+bancaire|statement\s+of\s+account|account\s+statement|extrait\s+de\s+compte/i.test(tx) ||
    /solde\s+(?:au|précédent|initial|final|créditeur|débiteur|nouveau)/i.test(tx) ||
    /total\s+des\s+(?:mouvements|débits|opérations)/i.test(tx) ||
    /iban\s*:\s*fr\d{2}/i.test(tx) ||
    /date\s+d['’]opération/i.test(tx) ||
    /date\s+de\s+valeur/i.test(tx)
  ) {
    return true;
  }

  return false;
}

// Check if a document is unambiguously a balance sheet / income statement
export function isLikelyBalanceSheet(fileName: string, text: string): boolean {
  const fn = (fileName || "").toLowerCase();
  const tx = (text || "").toLowerCase();

  if (/bilan|liasse\s*fiscale|compte\s*de\s*r[eé]sultat|cerfa\s*2033|cerfa\s*2050/i.test(fn)) {
    return true;
  }

  if (
    /bilan\s+actif|bilan\s+passif|actif\s+circulant|capitaux\s+propres|r[eé]sultat\s+net\s+de\s+l['’]exercice/i.test(tx) ||
    /liasse\s+fiscale|compte\s+de\s+r[eé]sultat|cerfa\s+n°?\s*2033/i.test(tx) ||
    /total\s+de\s+l['’]actif|total\s+du\s+passif/i.test(tx)
  ) {
    return true;
  }

  return false;
}

// Resilient multi-pattern bank statement extractor from raw PDF text
export function parsePdfStatementText(text: string): Transaction[] {
  const txs: Transaction[] = [];
  if (!text) return txs;

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Pattern 1: Date (e.g. 15/10/2024 or 15/10/24 or 15.10.2024) + label + amount at end
  const singleLineRegex = /^(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})\s+(.+?)\s+([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?$/i;

  // Pattern 2: Double date (Operation date + Value date) + label + amount
  const doubleDateRegex = /^(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})\s+\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}\s+(.+?)\s+([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?$/i;

  // Pattern 3: General date followed by text and amount
  const generalRegex = /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})\s+([A-Za-z0-9À-ÿ\s\*\/\-_'\.]{3,})\s+([+\-]?\s*[\d\s]{1,10}[,\.]\d{2})\s*(?:€|EUR)?/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    let match = line.match(singleLineRegex) || line.match(doubleDateRegex) || line.match(generalRegex);
    if (match) {
      const date = pDt(match[1]);
      const label = match[2].trim();
      const rawAmt = match[3];

      let amount = pAmt(rawAmt);
      // Smart debit detection from keywords if sign isn't explicit
      const hasDebitClue =
        rawAmt.includes("-") ||
        /débit|debit|carte|cb|prlv|prélèvement|prelevement|virement émis|vir sepa em|cotisation|frais|commission|retrait/i.test(line) ||
        /débit|debit|carte|cb|prlv|prélèvement|prelevement|virement émis|vir sepa em|cotisation|frais|commission|retrait/i.test(label);
      const hasCreditClue =
        rawAmt.includes("+") ||
        /crédit|credit|virement reçu|vir sepa rec|remise|avoir|dépôt|depot|encaissement/i.test(line);

      if (hasDebitClue && !hasCreditClue && amount > 0) {
        amount = -amount;
      }

      // Filter headers, titles or balance carryovers
      if (
        amount !== 0 &&
        label.length >= 3 &&
        !/solde\s+(?:au|précédent|initial|final|créditeur|débiteur|nouveau)/i.test(label) &&
        !/total\s+(?:des\s+mouvements|opérations|débits|crédits)/i.test(label) &&
        !/relevé\s+de\s+compte|statement\s+of/i.test(label)
      ) {
        txs.push({
          id: uid(),
          date,
          label,
          amount,
          supplier: extractSupplier(label),
          auto: false,
        });
        continue;
      }
    }

    // Pattern 4: Multi-line structure (Date on line i, Label on line i+1, Amount on line i+2)
    if (i + 2 < lines.length) {
      const dateMatch = lines[i].match(/^(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})$/);
      const amtMatch = lines[i + 2].match(/^([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?$/);
      if (dateMatch && amtMatch && lines[i + 1].length >= 3 && !/date|solde|relevé|page/i.test(lines[i + 1])) {
        const date = pDt(dateMatch[1]);
        const label = lines[i + 1].trim();
        let amount = pAmt(amtMatch[1]);
        if (/débit|carte|prlv|virement émis|frais/i.test(label) && amount > 0) amount = -amount;
        if (amount !== 0) {
          txs.push({
            id: uid(),
            date,
            label,
            amount,
            supplier: extractSupplier(label),
            auto: false,
          });
          i += 2;
          continue;
        }
      }
    }
  }

  // Fallback: Global Token Stream parsing (for statements like Tiime where items might be continuous)
  if (txs.length === 0) {
    const streamRegex = /(?:^|\s)(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})(?:\s+\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})?\s+([A-Za-z0-9À-ÿ\s\*\/\-_'\.]{3,50}?)\s+([+\-]?\s*[\d\s]{1,10}[,\.]\d{2})\s*(?:€|EUR)?/g;
    let matchStream: RegExpExecArray | null;
    while ((matchStream = streamRegex.exec(text)) !== null) {
      const date = pDt(matchStream[1]);
      const label = matchStream[2].trim();
      const rawAmt = matchStream[3];
      let amount = pAmt(rawAmt);

      const hasDebitClue =
        rawAmt.includes("-") ||
        /carte|cb|prlv|prélèvement|virement émis|frais|commission/i.test(label);
      if (hasDebitClue && amount > 0) amount = -amount;

      if (
        amount !== 0 &&
        label.length >= 3 &&
        !/solde|total|relevé|page|date/i.test(label)
      ) {
        txs.push({
          id: uid(),
          date,
          label,
          amount,
          supplier: extractSupplier(label),
          auto: false,
        });
      }
    }
  }

  return txs;
}

export interface DocumentTypeDetection {
  type: FinancialDocumentType;
  title: string;
  heading: string;
  badgeLabel: string;
  confidence: number;
  reasons: string[];
}

/**
 * Lit un fichier texte (.txt, .csv, .tsv) en gérant automatiquement UTF-8, BOM
 * et les encodages Windows-1252 / ISO-8859-1 courants dans les exports FEC français.
 */
export async function readTextFileSmart(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const utf8Decoder = new TextDecoder("utf-8", { fatal: false });
  let text = utf8Decoder.decode(buffer);

  // Si des caractères de remplacement apparaissent (fichier Windows-1252 / ISO-8859-1), on redécode en windows-1252
  if (text.includes("\uFFFD")) {
    try {
      const winDecoder = new TextDecoder("windows-1252");
      text = winDecoder.decode(buffer);
    } catch {
      try {
        const latinDecoder = new TextDecoder("iso-8859-1");
        text = latinDecoder.decode(buffer);
      } catch {
        // Keep utf-8 fallback
      }
    }
  }

  // Supprimer le BOM UTF-8 éventuel
  return text.replace(/^\uFEFF/, "");
}

export function detectDocumentTypeDetailed(
  fileName: string,
  text: string,
  isTabular: boolean = false
): DocumentTypeDetection {
  const fn = (fileName || "").toLowerCase();
  const rawTx = (text || "").replace(/^\uFEFF/, "");
  const tx = rawTx
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // 0. Fichier des Écritures Comptables (FEC)
  // Format normalisé Art. A.47 A-1 du LPF (tabulation, pipe, CSV, ou TXT avec entêtes normalisées)
  const isFecFileName = /fec|\b\d{9}fec\d{8}\b|ecritures?[\-_]?comptables?/i.test(fn);
  const firstLine = (rawTx.split(/\r?\n/).find((l) => l.trim().length > 0) || "").trim();
  const looksLikeHeaderlessFecLine =
    firstLine.split(/[\t|;]/).length >= 13 &&
    /\b20[0-9]{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12][0-9]|3[01])\b/.test(firstLine) &&
    /(?:^|[\t|;])[1-7]\d{2,7}(?:[\t|;]|$)/.test(firstLine);

  const isFecContent =
    (/journalcode|journallib/i.test(tx) && /comptenum|ecriturenum/i.test(tx)) ||
    (/code\s*journal/i.test(tx) && /numero\s*compte/i.test(tx) && /debit/i.test(tx)) ||
    (/journalcode/i.test(tx) && /ecrituredate/i.test(tx) && (/credit/i.test(tx) || /montant/i.test(tx))) ||
    (/comptenum/i.test(tx) && /ecriturelib/i.test(tx) && (/debit/i.test(tx) || /montant/i.test(tx))) ||
    looksLikeHeaderlessFecLine ||
    ((isTabular || fn.endsWith(".txt")) && isFecFileName && /compte|journal|debit|credit|montant/i.test(tx));

  if (isFecFileName || isFecContent) {
    return {
      type: "fec_accounting",
      title: "Fichier des Écritures Comptables (FEC)",
      heading: "Nous avons détecté : Fichier des Écritures Comptables (FEC)",
      badgeLabel: "Fichier FEC",
      confidence: isFecContent ? 99 : 92,
      reasons: [
        "Structure normalisée du Grand Livre d'écritures comptables (Art. A.47 A-1 du LPF)",
        "Présence des colonnes obligatoires (JournalCode, EcritureNum, EcritureDate, CompteNum, Debit, Credit)",
        "Permet de calculer le chiffre d'affaires HT, les charges HT et la TVA sans modifier le solde de trésorerie réel",
      ],
    };
  }

  // 1. Tabular files (CSV, TSV, XLSX, XLS)
  if (isTabular) {
    const hasBilanTable =
      /bilan|actif|passif|capitaux\s+propres|immobilisation/i.test(fn) ||
      (/bilan\s+actif/i.test(tx) && /bilan\s+passif/i.test(tx));
    const hasPnlTable =
      /compte\s+de\s+r[eé]sultat|chiffre\s+d['’]affaires|charges\s+d['’]exploitation/i.test(fn) ||
      (/produits\s+d['’]exploitation/i.test(tx) && /charges\s+d['’]exploitation/i.test(tx));

    if (hasBilanTable && hasPnlTable) {
      return {
        type: "combined_balance_and_pnl",
        title: "Document combiné (bilan + compte de résultat)",
        heading: "Nous avons détecté : Document combiné (bilan + compte de résultat)",
        badgeLabel: "Bilan & Compte de résultat",
        confidence: 92,
        reasons: [
          "Présence d'états financiers patrimoniaux (bilan) et d'exploitation (compte de résultat)",
          "Fichier tabulaire avec rubriques comptables annuelles",
          "Traitement sans génération de fausses transactions bancaires",
        ],
      };
    }

    if (hasBilanTable) {
      return {
        type: "balance_sheet",
        title: "Bilan comptable",
        heading: "Nous avons détecté : Bilan comptable",
        badgeLabel: "Bilan comptable",
        confidence: 90,
        reasons: [
          "Structure de bilan comptable annuel détectée dans les colonnes",
          "Présence de comptes d'actif, de passif ou de capitaux propres",
          "Ne crée aucune transaction bancaire mensuelle",
        ],
      };
    }

    if (hasPnlTable) {
      return {
        type: "income_statement",
        title: "Compte de résultat",
        heading: "Nous avons détecté : Compte de résultat",
        badgeLabel: "Compte de résultat",
        confidence: 90,
        reasons: [
          "Structure de compte de résultat annuel détectée",
          "Colonnes de produits d'exploitation, charges et résultat net",
          "Enrichit la vue annuelle sans polluer les mouvements bancaires",
        ],
      };
    }

    const isExcel = fn.endsWith(".xlsx") || fn.endsWith(".xls");
    return {
      type: "bank_transactions_tabular",
      title: isExcel ? "Fichier Excel de transactions bancaires" : "Fichier CSV de transactions bancaires",
      heading: isExcel ? "Nous avons détecté : Fichier Excel de transactions" : "Nous avons détecté : Fichier CSV de transactions",
      badgeLabel: isExcel ? "Fichier Excel de transactions" : "Fichier CSV de transactions",
      confidence: 98,
      reasons: [
        "Fichier de données tabulaires structuré en lignes et colonnes",
        "Présence de colonnes d'écritures (dates, libellés bancaires, montants/débits/crédits)",
        "Validation guidée du mapping des colonnes avant importation",
      ],
    };
  }

  // 2. PDF / Text files
  const hasBilanKeywords =
    /bilan|actif\s+circulant|actif\s+immobilis[ée]|passif\s+circulant|capitaux\s+propres|fonds\s+associatifs|liasse\s+fiscale|cerfa\s+2033|cerfa\s+2050|total\s+de\s+l['’]actif|total\s+du\s+passif/i.test(tx) ||
    /bilan|liasse/i.test(fn);

  const hasPnlKeywords =
    /compte\s+de\s+r[eé]sultat|chiffre\s+d['’]affaires|produits\s+d['’]exploitation|charges\s+d['’]exploitation|r[eé]sultat\s+d['’]exploitation|charges\s+de\s+personnel|charges\s+externes|r[eé]sultat\s+net\s+comptable|soldes\s+interm[eé]diaires/i.test(tx) ||
    /compte\s+de\s+r[eé]sultat|cr\b|p&l/i.test(fn);

  const hasBankKeywords =
    /relev[eé]\s+de\s+compte|relev[eé]\s+bancaire|extrait\s+de\s+compte|statement\s+of\s+account|compte\s+courant|iban\s*:\s*fr|solde\s+(?:au|pr[eé]c[eé]dent|initial|final|cr[eé]diteur|d[eé]biteur|nouveau)|total\s+des\s+d[eé]bits|total\s+des\s+cr[eé]dits|date\s+d['’]op[eé]ration|date\s+de\s+valeur/i.test(tx) ||
    /statement|relev|extrait|compte|banque|bank|tiime|qonto|shine|bourso|bnp|sg|ca|cic|lcl/i.test(fn);

  // Both Bilan and Compte de résultat
  if (hasBilanKeywords && hasPnlKeywords) {
    return {
      type: "combined_balance_and_pnl",
      title: "Document contenant un bilan et un compte de résultat",
      heading: "Nous avons détecté : Document combiné (bilan + compte de résultat)",
      badgeLabel: "Bilan & Compte de résultat",
      confidence: 96,
      reasons: [
        "Présence simultanée d'un bilan patrimonial (actif / passif / fonds propres)",
        "Présence d'un compte de résultat d'exploitation (chiffre d'affaires / charges / résultat net)",
        "Séparation des deux volets sans créer de fausses écritures bancaires",
      ],
    };
  }

  // Compte de résultat alone
  if (hasPnlKeywords && !hasBilanKeywords) {
    return {
      type: "income_statement",
      title: "Compte de résultat",
      heading: "Nous avons détecté : Compte de résultat",
      badgeLabel: "Compte de résultat",
      confidence: 95,
      reasons: [
        "Document d'exploitation annuel identifié",
        "Chiffre d'affaires, charges d'exploitation et résultat net détectés",
        "Enrichit la vue annuelle et les prévisions sans mélanger avec les mouvements bancaires",
      ],
    };
  }

  // Bilan comptable alone
  if (hasBilanKeywords && !hasPnlKeywords && !hasBankKeywords) {
    return {
      type: "balance_sheet",
      title: "Bilan comptable",
      heading: "Nous avons détecté : Bilan comptable",
      badgeLabel: "Bilan comptable",
      confidence: 95,
      reasons: [
        "Présence d'indicateurs patrimoniaux (trésorerie de clôture, créances, dettes, fonds propres)",
        "Structure comptable annuelle identifiée",
        "Ne crée aucune transaction bancaire à partir du bilan",
      ],
    };
  }

  // Relevé bancaire PDF
  if (hasBankKeywords || (/pdf/i.test(fn) && !hasBilanKeywords && !hasPnlKeywords)) {
    return {
      type: "bank_statement_pdf",
      title: "Relevé bancaire PDF",
      heading: "Nous avons détecté : Relevé bancaire PDF",
      badgeLabel: "Relevé bancaire PDF",
      confidence: hasBankKeywords ? 98 : 82,
      reasons: [
        "Détection d'un compte bancaire, de dates de relevé et de soldes certifiés",
        "Présence d'écritures bancaires détaillées avec libellés et débits/crédits",
        "Le solde de clôture certifié servira de solde bancaire officiel de référence",
      ],
    };
  }

  // Autre document financier
  return {
    type: "other_financial",
    title: "Autre document financier",
    heading: "Nous avons détecté : Autre document financier",
    badgeLabel: "Document financier",
    confidence: 70,
    reasons: [
      "Document financier ne correspondant pas strictement à un relevé ou un bilan classique",
      "Permet de consulter et d'extraire des éléments financiers généraux",
      "Validation manuelle du format pour orienter le traitement",
    ],
  };
}

export function extractIncomeStatementFromText(text: string, fileName: string): IncomeStatementData {
  const t = text || "";

  let exercice = new Date().getFullYear().toString();
  const yearMatch =
    t.match(/exercice\s*(?:clos\s*le\s*)?(?:\d{1,2}[\/\-\.]\d{1,2}[\/\-\.])?(\d{4})/i) ||
    t.match(/(?:au|clos\s*au|du\s*\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4}\s*au\s*\d{1,2}[\/\-\.]\d{1,2}[\/\-\.])(\d{4})/i) ||
    fileName.match(/(202[0-9])/);
  if (yearMatch) {
    exercice = yearMatch[1];
  }

  function findAmount(pattern: RegExp): number {
    const m = t.match(pattern);
    if (m && m[1]) {
      return pAmt(m[1]);
    }
    return 0;
  }

  const chiffreAffaires =
    findAmount(/(?:chiffre\s*d['’]affaires|ventes\s*de\s*produits|prestations\s*de\s*services|produits\s*d['’]activit[eé]|total\s*des\s*ventes)[^\d\n\r]*([+\-]?\s*[\d\s]+[,\.]\d{2})/i) ||
    findAmount(/(?:total\s*des\s*produits\s*d['’]exploitation|produits\s*d['’]exploitation)[^\d\n\r]*([+\-]?\s*[\d\s]+[,\.]\d{2})/i);

  const autresProduits = findAmount(/(?:autres\s*produits|produits\s*financiers|subventions\s*d['’]exploitation|produits\s*exceptionnels)[^\d\n\r]*([+\-]?\s*[\d\s]+[,\.]\d{2})/i);
  const totalProduits = chiffreAffaires + autresProduits || findAmount(/total\s*des\s*produits[^\d\n\r]*([+\-]?\s*[\d\s]+[,\.]\d{2})/i);

  const chargesPersonnel = findAmount(/(?:salaires\s*et\s*traitements|charges\s*de\s*personnel|charges\s*sociales|r[eé]mun[eé]rations\s*du\s*personnel)[^\d\n\r]*([+\-]?\s*[\d\s]+[,\.]\d{2})/i);
  const chargesExternes = findAmount(/(?:autres\s*achats\s*et\s*charges\s*externes|charges\s*externes|consommations\s*en\s*provenance\s*de\s*tiers)[^\d\n\r]*([+\-]?\s*[\d\s]+[,\.]\d{2})/i);
  const chargesFinancieres = findAmount(/(?:charges\s*financières|int[eé]r[eé]ts|frais\s*bancaires)[^\d\n\r]*([+\-]?\s*[\d\s]+[,\.]\d{2})/i);

  let totalCharges = findAmount(/(?:total\s*des\s*charges\s*d['’]exploitation|total\s*des\s*charges)[^\d\n\r]*([+\-]?\s*[\d\s]+[,\.]\d{2})/i);
  if (totalCharges === 0 && (chargesPersonnel > 0 || chargesExternes > 0)) {
    totalCharges = chargesPersonnel + chargesExternes + chargesFinancieres;
  }

  const resultatExploitation =
    findAmount(/r[eé]sultat\s*d['’]exploitation[^\d\n\r]*([+\-]?\s*[\d\s]+[,\.]\d{2})/i) ||
    (totalProduits - totalCharges);

  let resultatNet = findAmount(/(?:r[eé]sultat\s*net(?:\s*comptable|\s*de\s*l['’]exercice)?|b[eé]n[eé]fice\s*ou\s*perte)[^\d\n\r]*([+\-]?\s*[\d\s]+[,\.]\d{2})/i);
  if (resultatNet === 0 && (totalProduits > 0 || totalCharges > 0)) {
    resultatNet = totalProduits - totalCharges;
  }

  const topExpenseCategories = [
    {
      category: "Charges de personnel & salaires",
      amount: Math.abs(chargesPersonnel),
      pct: totalCharges > 0 ? Math.round((Math.abs(chargesPersonnel) / totalCharges) * 100) : 0,
      type: "charge" as const,
    },
    {
      category: "Charges externes & fonctionnement",
      amount: Math.abs(chargesExternes),
      pct: totalCharges > 0 ? Math.round((Math.abs(chargesExternes) / totalCharges) * 100) : 0,
      type: "charge" as const,
    },
    {
      category: "Frais financiers & intérêts",
      amount: Math.abs(chargesFinancieres),
      pct: totalCharges > 0 ? Math.round((Math.abs(chargesFinancieres) / totalCharges) * 100) : 0,
      type: "charge" as const,
    },
  ].filter((c) => c.amount > 0);

  const topProductCategories = [
    {
      category: "Chiffre d'affaires & ventes",
      amount: Math.abs(chiffreAffaires),
      pct: totalProduits > 0 ? Math.round((Math.abs(chiffreAffaires) / totalProduits) * 100) : 100,
      type: "product" as const,
    },
    {
      category: "Autres produits & subventions",
      amount: Math.abs(autresProduits),
      pct: totalProduits > 0 ? Math.round((Math.abs(autresProduits) / totalProduits) * 100) : 0,
      type: "product" as const,
    },
  ].filter((p) => p.amount > 0);

  const pointsForts: string[] = [];
  const pointsAttention: string[] = [];

  if (resultatNet > 0) {
    pointsForts.push(`Exercice bénéficiaire avec un résultat net positif de ${resultatNet.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} €.`);
  } else if (resultatNet < 0) {
    pointsAttention.push(`Exercice déficitaire de ${Math.abs(resultatNet).toLocaleString("fr-FR", { minimumFractionDigits: 2 })} €.`);
  }

  if (chiffreAffaires > 0 && totalCharges > 0) {
    const margin = ((resultatNet / (chiffreAffaires || 1)) * 100).toFixed(1);
    pointsForts.push(`Taux de marge nette estimé à ${margin} % sur l'activité.`);
  }

  return {
    id: uid(),
    documentName: fileName,
    documentTitle: `Compte de résultat ${exercice}`,
    exercice,
    periodLabel: `Exercice ${exercice}`,
    detectedDate: new Date().toISOString().substring(0, 10),
    chiffreAffaires: Math.abs(chiffreAffaires),
    autresProduits: Math.abs(autresProduits),
    totalProduits: Math.abs(totalProduits),
    chargesExploitation: Math.abs(totalCharges),
    chargesPersonnel: Math.abs(chargesPersonnel),
    chargesExternes: Math.abs(chargesExternes),
    chargesFinancieres: Math.abs(chargesFinancieres),
    totalCharges: Math.abs(totalCharges),
    resultatExploitation,
    resultatNet,
    topProductCategories,
    topExpenseCategories,
    pointsForts,
    pointsAttention,
    valide: false,
  };
}

export function parseFecContent(
  rawText: string,
  fileName: string,
  categories: Category[] = [],
  rules: Rule[] = []
): FecDocumentData {
  const cleanedRaw = (rawText || "").replace(/^\uFEFF/, "");
  const lines = cleanedRaw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) {
    throw new Error("Le fichier FEC est vide.");
  }

  const normalizeHeaderToken = (str: string) =>
    (str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

  // Locate header line first (accent-insensitive)
  let headerIndex = -1;
  for (let i = 0; i < Math.min(15, lines.length); i++) {
    const normLine = normalizeHeaderToken(lines[i]);
    if (
      normLine.includes("journalcode") ||
      normLine.includes("comptenum") ||
      normLine.includes("ecriturenum") ||
      (normLine.includes("journal") && normLine.includes("compte") && (normLine.includes("debit") || normLine.includes("montant")))
    ) {
      headerIndex = i;
      break;
    }
  }

  // Detect delimiter from header line (or first lines) so decimal commas in amounts don't confuse detection
  const delimSample = headerIndex >= 0 ? lines[headerIndex] : lines.slice(0, 5).join("\n");
  const tabCount = (delimSample.match(/\t/g) || []).length;
  const pipeCount = (delimSample.match(/\|/g) || []).length;
  const semiCount = (delimSample.match(/;/g) || []).length;
  const commaCount = (delimSample.match(/,/g) || []).length;

  let delimiter = "\t";
  const maxDelim = Math.max(tabCount, pipeCount, semiCount, commaCount);
  if (maxDelim === 0) {
    throw new Error("Séparateur de colonnes introuvable dans le fichier FEC (tabulation, |, ; ou , attendu).");
  }
  if (pipeCount === maxDelim && pipeCount >= 3) delimiter = "|";
  else if (tabCount === maxDelim && tabCount >= 3) delimiter = "\t";
  else if (semiCount === maxDelim && semiCount >= 3) delimiter = ";";
  else if (commaCount === maxDelim && commaCount >= 3) delimiter = ",";

  // Split a line respecting optional double-quotes when delimiter is ',' or ';'
  const splitFecLine = (line: string): string[] => {
    if (delimiter === "\t" || delimiter === "|") {
      return line.split(delimiter).map((p) => p.trim().replace(/^["']|["']$/g, ""));
    }
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let idx = 0; idx < line.length; idx++) {
      const ch = line[idx];
      if (ch === '"') {
        if (inQuotes && line[idx + 1] === '"') {
          current += '"';
          idx++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result.map((p) => p.replace(/^["']|["']$/g, ""));
  };

  let colJournalCode = 0;
  let colJournalLib = 1;
  let colEcritureNum = 2;
  let colEcritureDate = 3;
  let colCompteNum = 4;
  let colCompteLib = 5;
  let colCompAuxNum = 6;
  let colCompAuxLib = 7;
  let colPieceRef = 8;
  let colPieceDate = 9;
  let colEcritureLib = 10;
  let colDebit = 11;
  let colCredit = 12;
  let colMontant = -1;
  let colSens = -1;

  if (headerIndex >= 0) {
    const rawHeaders = splitFecLine(lines[headerIndex]);
    const normalizedHeaders = rawHeaders.map(normalizeHeaderToken);

    // Try exact match first across all keys, then fallback to includes
    const findCol = (keys: string[]) => {
      for (const k of keys) {
        const exactIdx = normalizedHeaders.findIndex((h) => h === k);
        if (exactIdx >= 0) return exactIdx;
      }
      for (const k of keys) {
        const incIdx = normalizedHeaders.findIndex((h) => h.includes(k));
        if (incIdx >= 0) return incIdx;
      }
      return -1;
    };

    colJournalCode = findCol(["journalcode", "codejournal", "cjournal", "jrn", "journal"]);
    colJournalLib = findCol(["journallib", "libellejournal", "libjournal", "jlib"]);
    colEcritureNum = findCol(["ecriturenum", "numecriture", "numece", "numpiece"]);
    colEcritureDate = findCol(["ecrituredate", "dateecriture", "dateop", "date"]);
    colCompteNum = findCol(["comptenum", "numcompte", "numerocompte", "compte", "cpt"]);
    colCompteLib = findCol(["comptelib", "libellecompte", "libcpt", "intitulecompte"]);
    colCompAuxNum = findCol(["compauxnum", "numcompaux", "compteaux", "auxiliaire", "codetiers"]);
    colCompAuxLib = findCol(["compauxlib", "libcompaux", "nomtiers", "libelletiers"]);
    colPieceRef = findCol(["pieceref", "refpiece", "piece", "facture"]);
    colPieceDate = findCol(["piecedate", "datepiece"]);
    colEcritureLib = findCol(["ecriturelib", "libelleecriture", "libelle", "description", "intitule"]);
    colDebit = findCol(["debit", "montantdebit"]);
    colCredit = findCol(["credit", "montantcredit"]);
    colMontant = findCol(["montant", "amount"]);
    colSens = findCol(["sens", "dc", "sensmontant"]);
  }

  const entries: FecEntry[] = [];
  const journalMap = new Map<string, { code: string; lib: string; count: number; debit: number; credit: number }>();

  let totalDebit = 0;
  let totalCredit = 0;
  let tvaCollectee = 0;
  let tvaDeductible = 0;
  let minDate = "";
  let maxDate = "";

  const normalizeFecDate = (raw: string): string => {
    if (!raw) return "";
    const trimmed = raw.trim();
    const clean = trimmed.replace(/[^0-9]/g, "");
    if (clean.length === 8) {
      const yFirst = parseInt(clean.substring(0, 4), 10);
      if (yFirst >= 1900 && yFirst <= 2100) {
        // YYYYMMDD (norme DGFiP)
        return `${clean.substring(0, 4)}-${clean.substring(4, 6)}-${clean.substring(6, 8)}`;
      }
      const yLast = parseInt(clean.substring(4, 8), 10);
      if (yLast >= 1900 && yLast <= 2100) {
        // DDMMYYYY
        return `${clean.substring(4, 8)}-${clean.substring(2, 4)}-${clean.substring(0, 2)}`;
      }
    }
    const parsed = pDt(trimmed);
    return parsed || "";
  };

  // Pre-normalize user rules once outside the loop for speed and null safety
  const normalizedRules = (rules || [])
    .map((r) => {
      const rawPattern = (r?.keyword || r?.p || "").trim();
      const targetCat = (r?.category || r?.c || "").trim();
      const targetSub = r?.subCategory || r?.sc;
      const keywords = rawPattern
        .split(/[,;|]+/)
        .map((k) => k.trim().toLowerCase())
        .filter((k) => k.length >= 2);
      return { keywords, category: targetCat, subCategory: targetSub };
    })
    .filter((r) => r.keywords.length > 0 && r.category.length > 0);

  const startRow = headerIndex >= 0 ? headerIndex + 1 : 0;

  for (let i = startRow; i < lines.length; i++) {
    const line = lines[i];
    if (!line || !line.trim()) continue;

    const parts = splitFecLine(line);
    if (parts.length < 4) continue;

    const journalCode = colJournalCode >= 0 ? parts[colJournalCode] || "OD" : parts[0] || "OD";
    const journalLib = colJournalLib >= 0 ? parts[colJournalLib] || journalCode : journalCode;
    const ecritureNum = colEcritureNum >= 0 ? parts[colEcritureNum] || `ECR-${i}` : `ECR-${i}`;
    const rawDate = colEcritureDate >= 0 ? parts[colEcritureDate] || "" : "";
    const parsedDate = normalizeFecDate(rawDate);
    const ecritureDate = parsedDate || new Date().toISOString().substring(0, 10);
    const compteNum = (colCompteNum >= 0 ? parts[colCompteNum] || "" : "").trim();
    const compteLib = colCompteLib >= 0 ? parts[colCompteLib] || "" : "";
    const compAuxNum = colCompAuxNum >= 0 ? parts[colCompAuxNum] || "" : "";
    const compAuxLib = colCompAuxLib >= 0 ? parts[colCompAuxLib] || "" : "";
    const pieceRef = colPieceRef >= 0 ? parts[colPieceRef] || "" : "";
    const pieceDate = colPieceDate >= 0 ? normalizeFecDate(parts[colPieceDate]) : "";
    const ecritureLib = colEcritureLib >= 0 ? parts[colEcritureLib] || compteLib || "" : compteLib || "";

    let debit = 0;
    let credit = 0;

    if (colDebit >= 0 || colCredit >= 0) {
      const debitStr = colDebit >= 0 ? parts[colDebit] || "0" : "0";
      const creditStr = colCredit >= 0 ? parts[colCredit] || "0" : "0";
      debit = Math.abs(pAmt(debitStr));
      credit = Math.abs(pAmt(creditStr));
    } else if (colMontant >= 0) {
      const rawAmt = pAmt(parts[colMontant] || "0");
      const sensVal = (colSens >= 0 ? parts[colSens] || "" : "").trim().toUpperCase();
      if (sensVal.startsWith("C") || sensVal === "-") {
        credit = Math.abs(rawAmt);
      } else if (sensVal.startsWith("D") || sensVal === "+") {
        debit = Math.abs(rawAmt);
      } else if (rawAmt >= 0) {
        debit = rawAmt;
      } else {
        credit = Math.abs(rawAmt);
      }
    }

    // Ignorer d'éventuelles lignes d'entête répétées ou de totaux vides sans compte
    if (!compteNum && debit === 0 && credit === 0) continue;

    totalDebit += debit;
    totalCredit += credit;

    if (parsedDate) {
      if (!minDate || parsedDate < minDate) minDate = parsedDate;
      if (!maxDate || parsedDate > maxDate) maxDate = parsedDate;
    }

    // Track journals
    const existingJ = journalMap.get(journalCode) || {
      code: journalCode,
      lib: journalLib,
      count: 0,
      debit: 0,
      credit: 0,
    };
    existingJ.count += 1;
    existingJ.debit += debit;
    existingJ.credit += credit;
    journalMap.set(journalCode, existingJ);

    // Classification mapping based strictly on French PCG
    let category = "Achats et fonctionnement";
    let subCategory: string | undefined = undefined;
    let isUnresolved = false;
    let confidence: "high" | "medium" | "low" = "high";
    const suggestedCategories: string[] = [];

    // Always track TVA accounts regardless of custom supplier rules
    if (compteNum.startsWith("4456")) {
      tvaDeductible += debit - credit;
    } else if (compteNum.startsWith("4457")) {
      tvaCollectee += credit - debit;
    }

    // Check user custom rules first (skip structural TVA 445* accounts)
    const cleanLib = (ecritureLib + " " + compAuxLib).toLowerCase();
    const compAuxLower = compAuxNum.toLowerCase();
    const isTvaAccount = compteNum.startsWith("445");
    const matchedRule = isTvaAccount
      ? undefined
      : normalizedRules.find((r) =>
          r.keywords.some(
            (matchWord) =>
              cleanLib.includes(matchWord) ||
              (compteNum && compteNum.startsWith(matchWord)) ||
              (compAuxLower && compAuxLower.includes(matchWord))
          )
        );

    if (matchedRule) {
      category = matchedRule.category;
      subCategory = matchedRule.subCategory;
      confidence = "high";
      isUnresolved = false;
    } else if (compteNum.startsWith("7")) {
      // PRODUITS / RECETTES
      if (
        compteNum.startsWith("706") ||
        compteNum.startsWith("707") ||
        compteNum.startsWith("708") ||
        compteNum.startsWith("701") ||
        compteNum.startsWith("702")
      ) {
        category = "Ventes et prestations";
        if (cleanLib.includes("abo") || cleanLib.includes("saas") || cleanLib.includes("adhés")) {
          subCategory = "Abonnements & SaaS";
        } else if (cleanLib.includes("coach") || cleanLib.includes("forma")) {
          subCategory = "Formations & coaching";
        } else {
          subCategory = "Vente de services";
        }
      } else if (compteNum.startsWith("74") || compteNum.startsWith("756")) {
        category = "Partenariats et financements reçus";
        subCategory = "Subventions publiques d'exploitation";
      } else if (compteNum.startsWith("758") || compteNum.startsWith("76") || compteNum.startsWith("77")) {
        category = "Remboursements et autres produits";
        subCategory = "Autres recettes exceptionnelles";
      } else {
        category = "Ventes et prestations";
        confidence = "medium";
      }
    } else if (compteNum.startsWith("6")) {
      // CHARGES / DÉPENSES
      if (compteNum.startsWith("64")) {
        category = "Rémunérations et charges sociales";
        if (compteNum.startsWith("641")) subCategory = "Salaires de l'équipe";
        else if (compteNum.startsWith("645")) subCategory = "Charges sociales URSSAF";
        else subCategory = "Rémunérations et charges sociales";
      } else if (
        compteNum.startsWith("622") ||
        compteNum.startsWith("611") ||
        cleanLib.includes("expert") ||
        cleanLib.includes("avocat") ||
        cleanLib.includes("compta")
      ) {
        category = "Prestataires et honoraires";
        if (cleanLib.includes("expert") || cleanLib.includes("compta") || compteNum.startsWith("6226")) {
          subCategory = "Expert-comptable & commissaire aux comptes";
        } else if (cleanLib.includes("avocat") || compteNum.startsWith("6227")) {
          subCategory = "Avocat & conseil juridique";
        } else {
          subCategory = "Sous-traitance opérationnelle";
        }
      } else if (
        compteNum.startsWith("623") ||
        cleanLib.includes("pub") ||
        cleanLib.includes("google ads") ||
        cleanLib.includes("meta") ||
        cleanLib.includes("facebook")
      ) {
        category = "Marketing et communication";
        if (cleanLib.includes("google")) subCategory = "Publicité Google (Google Ads)";
        else if (cleanLib.includes("meta") || cleanLib.includes("facebook") || cleanLib.includes("insta"))
          subCategory = "Publicité Meta (Facebook & Instagram Ads)";
        else subCategory = "Agence marketing & acquisition";
      } else if (
        compteNum.startsWith("618") ||
        compteNum.startsWith("626") ||
        cleanLib.includes("logiciel") ||
        cleanLib.includes("saas") ||
        cleanLib.includes("slack") ||
        cleanLib.includes("notion") ||
        cleanLib.includes("aws")
      ) {
        category = "Logiciels et services numériques";
        if (cleanLib.includes("aws") || cleanLib.includes("cloud") || cleanLib.includes("ovh") || cleanLib.includes("vercel"))
          subCategory = "Hébergement web & serveurs (AWS, OVH, Vercel)";
        else subCategory = "Abonnement logiciel SaaS";
      } else if (
        compteNum.startsWith("613") ||
        compteNum.startsWith("614") ||
        compteNum.startsWith("6061") ||
        compteNum.startsWith("616") ||
        compteNum.startsWith("6152") ||
        cleanLib.includes("loyer") ||
        cleanLib.includes("edf") ||
        cleanLib.includes("engie")
      ) {
        category = "Locaux et charges fixes";
        if (cleanLib.includes("loyer") || compteNum.startsWith("6132")) subCategory = "Loyer commercial ou bureau";
        else if (cleanLib.includes("edf") || cleanLib.includes("engie") || compteNum.startsWith("6061")) subCategory = "Électricité";
        else if (cleanLib.includes("assurance") || compteNum.startsWith("616"))
          subCategory = "Assurance responsabilité civile pro (RC Pro)";
        else subCategory = "Charges locatives & copropriété";
      } else if (
        compteNum.startsWith("601") ||
        compteNum.startsWith("602") ||
        compteNum.startsWith("604") ||
        compteNum.startsWith("6063") ||
        compteNum.startsWith("6064") ||
        compteNum.startsWith("607")
      ) {
        category = "Achats et fonctionnement";
        if (compteNum.startsWith("607")) subCategory = "Achats de marchandises revendues";
        else if (compteNum.startsWith("6064")) subCategory = "Fournitures de bureau & papeterie";
        else subCategory = "Consommables d'activité";
      } else if (
        compteNum.startsWith("624") ||
        compteNum.startsWith("625") ||
        cleanLib.includes("sncf") ||
        cleanLib.includes("train") ||
        cleanLib.includes("uber") ||
        cleanLib.includes("hotel")
      ) {
        category = "Déplacements et événements";
        if (cleanLib.includes("sncf") || cleanLib.includes("train")) subCategory = "Train (SNCF, Eurostar)";
        else if (cleanLib.includes("uber") || cleanLib.includes("taxi")) subCategory = "Taxi et VTC (Uber, Bolt, G7)";
        else subCategory = "Repas professionnel & invitations clients";
      } else if (
        compteNum.startsWith("627") ||
        compteNum.startsWith("661") ||
        compteNum.startsWith("668") ||
        cleanLib.includes("frais banc") ||
        cleanLib.includes("commission")
      ) {
        category = "Frais bancaires et commissions";
        subCategory = "Frais bancaires & tenue de compte";
      } else if (compteNum.startsWith("63") || compteNum.startsWith("695")) {
        category = "Taxes, cotisations et administratif";
        subCategory = "Impôt sur les sociétés (IS)";
      } else if (compteNum.startsWith("68") || compteNum.startsWith("658") || compteNum.startsWith("67")) {
        // Ambiguous accounts -> Trigger prompt requirement for unresolved entry
        isUnresolved = true;
        confidence = "low";
        category = "Achats et fonctionnement";
        suggestedCategories.push(
          "Achats et fonctionnement",
          "Prestataires et honoraires",
          "Taxes, cotisations et administratif",
          "Logiciels et services numériques"
        );
      }
    } else if (compteNum.startsWith("2")) {
      category = "Matériel et investissements";
      subCategory = "Matériel informatique (PC, Mac, écrans, serveurs)";
    } else if (compteNum.startsWith("16") || compteNum.startsWith("455") || compteNum.startsWith("580")) {
      category = "Financement et trésorerie";
      if (compteNum.startsWith("16")) subCategory = "Remboursement de capital d'emprunt";
      else if (compteNum.startsWith("455")) subCategory = "Apport ou remboursement compte courant d'associé";
      else subCategory = "Virement interne entre comptes";
    } else if (compteNum.startsWith("4456")) {
      // TVA Déductible
      category = "Taxes, cotisations et administratif";
      subCategory = "TVA déductible";
    } else if (compteNum.startsWith("4457")) {
      // TVA Collectée
      category = "Ventes et prestations";
      subCategory = "TVA collectée";
    } else if (compteNum.startsWith("4455")) {
      category = "Taxes, cotisations et administratif";
      subCategory = "TVA à décaisser";
    } else if (compteNum.startsWith("512")) {
      category = "Financement et trésorerie";
      subCategory = "Mouvement bancaire";
    } else if (compteNum.startsWith("401")) {
      category = "Achats et fonctionnement";
      subCategory = "Règlement fournisseur";
    } else if (compteNum.startsWith("411")) {
      category = "Ventes et prestations";
      subCategory = "Encaissement client";
    }

    let montant = 0;
    if (compteNum.startsWith("7")) {
      montant = credit - debit;
    } else if (compteNum.startsWith("6")) {
      montant = debit - credit;
    } else {
      montant = debit > 0 ? debit : -credit;
    }

    entries.push({
      id: uid(),
      journalCode,
      journalLib,
      ecritureNum,
      ecritureDate,
      compteNum,
      compteLib,
      compAuxNum,
      compAuxLib: compAuxLib || (compAuxNum ? `Tiers ${compAuxNum}` : undefined),
      pieceRef,
      pieceDate,
      ecritureLib,
      debit,
      credit,
      montant,
      category,
      subCategory,
      isUnresolved,
      confidence,
      suggestedCategories: suggestedCategories.length > 0 ? suggestedCategories : undefined,
    });
  }

  if (entries.length === 0) {
    throw new Error(
      "Aucune écriture comptable valide n'a pu être extraite de ce fichier FEC. Vérifiez le séparateur (tabulation, | ou ;) et les colonnes."
    );
  }

  let totalProduitsHT = 0;
  let totalChargesHT = 0;

  for (const e of entries) {
    if (e.compteNum.startsWith("7")) {
      totalProduitsHT += e.credit - e.debit;
    } else if (e.compteNum.startsWith("6")) {
      totalChargesHT += e.debit - e.credit;
    }
  }

  const resultatNetHT = totalProduitsHT - totalChargesHT;
  const tvaNette = tvaCollectee - tvaDeductible;

  const exerciceYear = maxDate ? maxDate.substring(0, 4) : "2026";
  const periodCovered = minDate && maxDate
    ? `${fmtDate(minDate)} au ${fmtDate(maxDate)}`
    : `Exercice ${exerciceYear}`;

  const unresolvedEntriesCount = entries.filter((e) => e.isUnresolved).length;

  const fecJournals: FecJournalSummary[] = Array.from(journalMap.values()).sort(
    (a, b) => b.count - a.count
  );

  return {
    id: uid(),
    fileName,
    exercice: exerciceYear,
    periodCovered,
    importedAt: new Date().toISOString(),
    totalEntries: entries.length,
    readStatus: "valide",
    totalDebit: Math.round(totalDebit * 100) / 100,
    totalCredit: Math.round(totalCredit * 100) / 100,
    isBalanced: Math.abs(totalDebit - totalCredit) < 0.05,
    totalProduitsHT: Math.round(totalProduitsHT * 100) / 100,
    totalChargesHT: Math.round(totalChargesHT * 100) / 100,
    resultatNetHT: Math.round(resultatNetHT * 100) / 100,
    tvaCollectee: Math.round(tvaCollectee * 100) / 100,
    tvaDeductible: Math.round(tvaDeductible * 100) / 100,
    tvaNette: Math.round(tvaNette * 100) / 100,
    unresolvedEntriesCount,
    journals: fecJournals,
    entries,
  };
}

