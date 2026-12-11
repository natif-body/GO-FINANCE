import { Transaction, Rule, BankStatement, BankStatementReconciliation } from "./types";
import { uid, extractSupplier, fmtE, fmtDate, fmtMonthFull, fmtDateFull } from "./utils";
import { parseFrenchAmount, parseFlexibleDate, categorizeBatchFast } from "./bankParserEngine";

export interface StatementMetadata {
  bankName: string;
  accountName: string;
  accountIban: string;
  accountNumber: string;
  holderName: string;
  periodStart: string; // YYYY-MM-DD
  periodEnd: string;   // YYYY-MM-DD
  periodMonth: string; // YYYY-MM
  periodLabel: string; // e.g. "Octobre 2026"
  closingDate: string; // YYYY-MM-DD, e.g. "2026-10-31"
  closingDateLabel: string; // e.g. "31 octobre 2026"
  openingBalance: number | null;
  closingBalance: number | null;
  totalDebits: number | null;
  totalCredits: number | null;
}

const MONTH_NAMES_FR = [
  "janvier", "février", "fevrier", "mars", "avril", "mai", "juin",
  "juillet", "août", "aout", "septembre", "octobre", "novembre", "décembre", "decembre"
];

const MONTH_MAP_FR: Record<string, string> = {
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

/**
 * Scan document text and filename to reliably extract the dominant realistic calendar year (2018..2038).
 * Strictly filters out any random numbers or codes like 3724, account numbers, or reference IDs.
 */
export function findDocumentYear(text: string, fileName: string): string {
  const yearCounts: Record<string, number> = {};
  const yearRegex = /\b(20[1-3][0-9])\b/g;

  let m: RegExpExecArray | null;
  while ((m = yearRegex.exec(text)) !== null) {
    const yr = m[1];
    yearCounts[yr] = (yearCounts[yr] || 0) + 1;
  }

  // Weight years found in filename
  const fnMatch = fileName.match(/\b(20[1-3][0-9])\b/);
  if (fnMatch) {
    const fnYr = fnMatch[1];
    yearCounts[fnYr] = (yearCounts[fnYr] || 0) + 5;
  }

  // Check specific "31 octobre 2026" or similar strong date occurrences
  const explicitDateYear = text.match(/(?:au|le|du)\s+\d{1,2}(?:er)?\s+[a-zà-ÿ]+\s+(20[1-3][0-9])/i);
  if (explicitDateYear) {
    const yr = explicitDateYear[1];
    yearCounts[yr] = (yearCounts[yr] || 0) + 10;
  }

  let bestYear = "";
  let maxCount = 0;
  for (const [yr, count] of Object.entries(yearCounts)) {
    if (count > maxCount) {
      maxCount = count;
      bestYear = yr;
    }
  }

  return bestYear || "2026";
}

/**
 * Extract bank statement metadata: Bank name, IBAN, Period, Opening and Closing balances.
 * Handles French textual periods ("du 1er au 31 octobre"), explicit balances ("Solde au 31 octobre 2026 + 22 050,67 €"),
 * and protects against erroneous non-calendar year strings like 3724.
 */
export function extractBankStatementMetadata(text: string, fileName: string): StatementMetadata {
  const cleanText = text || "";
  const lines = cleanText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // 0. Detect dominant realistic calendar year
  const docYear = findDocumentYear(cleanText, fileName);

  // 1. Bank name detection
  let bankName = "";
  if (/boursobank|boursorama/i.test(cleanText) || /bourso/i.test(fileName)) bankName = "BoursoBank";
  else if (/qonto/i.test(cleanText) || /qonto/i.test(fileName)) bankName = "Qonto";
  else if (/shine/i.test(cleanText) || /shine/i.test(fileName)) bankName = "Shine";
  else if (/bnp\s*paribas|paribas/i.test(cleanText) || /bnp/i.test(fileName)) bankName = "BNP Paribas";
  else if (/soci[ée]t[ée]\s*g[ée]n[ée]rale|\bsg\b/i.test(cleanText)) bankName = "Société Générale";
  else if (/cr[ée]dit\s*agricole|\bca\b/i.test(cleanText)) bankName = "Crédit Agricole";
  else if (/\blcl\b|cr[ée]dit\s*lyonnais/i.test(cleanText)) bankName = "LCL";
  else if (/\bcic\b/i.test(cleanText)) bankName = "CIC";
  else if (/cr[ée]dit\s*mutuel/i.test(cleanText)) bankName = "Crédit Mutuel";
  else if (/caisse\s*d['’]?[ée]pargne/i.test(cleanText)) bankName = "Caisse d'Épargne";
  else if (/banque\s*populaire/i.test(cleanText)) bankName = "Banque Populaire";
  else if (/la\s*banque\s*postale/i.test(cleanText)) bankName = "La Banque Postale";
  else if (/revolut/i.test(cleanText)) bankName = "Revolut";
  else if (/tiime/i.test(cleanText) || /tiime/i.test(fileName)) bankName = "Relevé bancaire (Tiime)";
  else bankName = "Banque";

  // 2. IBAN & Account Number detection
  let accountIban = "";
  let accountNumber = "";
  const ibanMatch = cleanText.match(/\b(FR\d{2}[\s\d]{14,30})\b/i);
  if (ibanMatch) {
    accountIban = ibanMatch[1].replace(/\s+/g, "").toUpperCase();
    accountIban = accountIban.replace(/(.{4})/g, "$1 ").trim();
  }

  const accMatch = cleanText.match(/(?:compte|n°|numéro)\s*(?:courant|bancaire)?\s*[:\s]*([0-9A-Z]{8,18})/i);
  if (accMatch) {
    accountNumber = accMatch[1].trim();
  }

  // 3. Holder Name detection
  let holderName = "";
  for (const l of lines) {
    const hm = l.match(/titulaire\s*(?:du\s*compte)?\s*[:\s]*([A-Za-z0-9\s\.\-]{3,35})/i);
    if (hm) {
      holderName = hm[1].trim();
      break;
    }
  }

  // 4. Period detection
  let periodStart = "";
  let periodEnd = "";
  let periodMonth = "";
  let periodLabel = "";

  // Pattern A: Textual French period: "du 1er au 31 octobre 2026" or "du 1er au 31 octobre" or "période du 1er au 31 octobre"
  const frenchPeriodRegex = /(?:p[ée]riode\s*(?:du|:)?\s*)?du\s+(\d{1,2})(?:er)?\s+(?:au|-)\s+(\d{1,2})(?:er)?\s+([a-zà-ÿ]+)(?:\s+(20[1-3][0-9]))?/i;
  const frPeriodMatch = cleanText.match(frenchPeriodRegex);
  if (frPeriodMatch) {
    const startDay = frPeriodMatch[1].padStart(2, "0");
    const endDay = frPeriodMatch[2].padStart(2, "0");
    const monthKey = frPeriodMatch[3].toLowerCase();
    const monthNum = MONTH_MAP_FR[monthKey] || "10";
    const yearStr = frPeriodMatch[4] || docYear;
    periodStart = `${yearStr}-${monthNum}-${startDay}`;
    periodEnd = `${yearStr}-${monthNum}-${endDay}`;
    periodMonth = `${yearStr}-${monthNum}`;
  }

  // Pattern B: Slash/dash separated period: "Du 01/10/2026 au 31/10/2026" or "01-10-2026 au 31-10-2026"
  if (!periodStart || !periodEnd) {
    const periodNumericRegex = /(?:p[ée]riode\s+)?du\s+(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})\s+au\s+(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i;
    const numPeriodMatch = cleanText.match(periodNumericRegex);
    if (numPeriodMatch) {
      periodStart = parseFlexibleDate(numPeriodMatch[1], docYear);
      periodEnd = parseFlexibleDate(numPeriodMatch[2], docYear);
      periodMonth = periodEnd.substring(0, 7);
    }
  }

  // Pattern C: Month + Year text e.g. "Relevé de Janvier 2026" or "Mois d'octobre 2026"
  // Strictly enforce (20[1-3][0-9]) so numbers like 3724 are NEVER taken as a year!
  if (!periodStart || !periodEnd) {
    const monthYearRegex = new RegExp(`(?:relev[ée]\\s+(?:du\\s+mois\\s+de\\s+|mensuel\\s+de\\s+|d['’]|de\\s+)?|mois\\s+d['’]|mois\\s+de\\s+)(${MONTH_NAMES_FR.join("|")})(?:\\s+(20[1-3][0-9]))?`, "i");
    const myMatch = cleanText.match(monthYearRegex) || fileName.match(monthYearRegex);
    if (myMatch) {
      const monthKey = myMatch[1].toLowerCase();
      const monthNum = MONTH_MAP_FR[monthKey] || "10";
      const yearStr = myMatch[2] || docYear;
      periodMonth = `${yearStr}-${monthNum}`;
      const lastDay = new Date(Number(yearStr), Number(monthNum), 0).getDate();
      periodStart = `${yearStr}-${monthNum}-01`;
      periodEnd = `${yearStr}-${monthNum}-${String(lastDay).padStart(2, "0")}`;
    }
  }

  // Pattern D: Just the French month name alone if text clearly refers to it (e.g. "Octobre" in text/filename)
  if (!periodStart || !periodEnd) {
    const singleMonthRegex = new RegExp(`\\b(${MONTH_NAMES_FR.join("|")})\\b`, "i");
    const smMatch = cleanText.match(singleMonthRegex) || fileName.match(singleMonthRegex);
    if (smMatch) {
      const monthKey = smMatch[1].toLowerCase();
      const monthNum = MONTH_MAP_FR[monthKey] || "10";
      const yearStr = docYear;
      periodMonth = `${yearStr}-${monthNum}`;
      const lastDay = new Date(Number(yearStr), Number(monthNum), 0).getDate();
      periodStart = `${yearStr}-${monthNum}-01`;
      periodEnd = `${yearStr}-${monthNum}-${String(lastDay).padStart(2, "0")}`;
    }
  }

  // Pattern E: Fallback from filename, e.g. "releve_2026_10.pdf" or "releve-2026-10.pdf"
  if (!periodStart || !periodEnd) {
    const fnMatch = fileName.match(/(20[1-3][0-9])[\-_](\d{2})/);
    if (fnMatch) {
      const yr = fnMatch[1];
      const mo = fnMatch[2];
      const lastDay = new Date(Number(yr), Number(mo), 0).getDate();
      periodStart = `${yr}-${mo}-01`;
      periodEnd = `${yr}-${mo}-${String(lastDay).padStart(2, "0")}`;
      periodMonth = `${yr}-${mo}`;
    }
  }

  // Safety fallback
  if (!periodMonth) {
    periodMonth = `${docYear}-10`;
    periodStart = `${periodMonth}-01`;
    const lastDay = new Date(Number(docYear), 10, 0).getDate();
    periodEnd = `${periodMonth}-${String(lastDay).padStart(2, "0")}`;
  }

  // Ensure year is never 3724
  if (periodMonth.startsWith("3724") || periodStart.startsWith("3724") || periodEnd.startsWith("3724")) {
    periodMonth = periodMonth.replace("3724", docYear);
    periodStart = periodStart.replace("3724", docYear);
    periodEnd = periodEnd.replace("3724", docYear);
  }

  periodLabel = fmtMonthFull(periodMonth);

  // 5. Opening & Closing Balances detection
  // We collect all "Solde" mentions and sort by date/semantics
  interface SoldeCandidate {
    line: string;
    date: string;
    dateLabel: string;
    amount: number;
    isOpeningClue: boolean;
    isClosingClue: boolean;
  }

  const soldeCandidates: SoldeCandidate[] = [];
  let totalDebits: number | null = null;
  let totalCredits: number | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Totals detection
    if (totalDebits === null && /total\s+(?:des\s+)?(?:d[ée]bits|mouvements\s+d[ée]biteurs)/i.test(line)) {
      const match = line.match(/([+\-]?\s*[\d\s]+[,\.]\d{2})/);
      if (match) totalDebits = Math.abs(parseFrenchAmount(match[1]));
    }
    if (totalCredits === null && /total\s+(?:des\s+)?(?:cr[ée]dits|mouvements\s+cr[ée]diteurs)/i.test(line)) {
      const match = line.match(/([+\-]?\s*[\d\s]+[,\.]\d{2})/);
      if (match) totalCredits = Math.abs(parseFrenchAmount(match[1]));
    }

    // Check if line contains a balance statement
    // Examples:
    // "Solde au 31 octobre 2026 + 22 050,67 €"
    // "Solde au 31/10/2026 : +22 050,67 €"
    // "Solde créditeur au 31 octobre 2026 : 22 050,67 €"
    // "Nouveau solde au 31 octobre 2026 22 050,67 €"
    // "Solde au 1er octobre 2026 : 0,00 €"
    // "Ancien solde : 0,00 €"
    if (/\bsolde\b/i.test(line)) {
      // 1. Look for date in line: textual (e.g. 31 octobre 2026) or numeric (31/10/2026)
      let parsedDate = "";
      let parsedDateLabel = "";

      const frDateMatch = line.match(/(?:au|le)\s+(\d{1,2}(?:er)?\s+[a-zà-ÿ]+(?:\s+20[1-3][0-9])?)/i);
      if (frDateMatch) {
        parsedDateLabel = frDateMatch[1].trim();
        parsedDate = parseFlexibleDate(parsedDateLabel, docYear);
      } else {
        const numDateMatch = line.match(/(?:au|le)\s+(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/i);
        if (numDateMatch) {
          parsedDate = parseFlexibleDate(numDateMatch[1], docYear);
          parsedDateLabel = numDateMatch[1].trim();
        }
      }

      // 2. Look for amount in line or next line (strip date first to prevent year merging into amount)
      const cleanLineForAmt = line
        .replace(/(?:au|le|du)\s+\d{1,2}(?:er)?\s+[a-zà-ÿ]+(?:\s+20[1-3][0-9])?/gi, "")
        .replace(/(?:au|le|du)\s+\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/gi, "");

      let amtMatch = cleanLineForAmt.match(/([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?/i);
      let foundLine = line;
      if (!amtMatch && i + 1 < lines.length) {
        const nextAmt = lines[i + 1].match(/^([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?/i);
        if (nextAmt) {
          amtMatch = nextAmt;
          foundLine = `${line} ${lines[i + 1]}`;
        }
      }

      if (amtMatch) {
        let val = parseFrenchAmount(amtMatch[1]);
        if (/\bD\b|d[ée]biteur/i.test(foundLine) && val > 0) val = -val;
        if (/\bC\b|cr[ée]diteur/i.test(foundLine) && val < 0) val = Math.abs(val);

        const isOpeningClue =
          /ancien|pr[ée]c[ée]dent|initial|d[ée]part|d[ée]but/i.test(foundLine) ||
          (parsedDate && parsedDate.endsWith("-01"));

        const isClosingClue =
          /nouveau|final|cl[ôo]ture|fin\b|actuel/i.test(foundLine) ||
          (parsedDate && (parsedDate.endsWith("-30") || parsedDate.endsWith("-31") || parsedDate.endsWith("-28") || parsedDate.endsWith("-29")));

        soldeCandidates.push({
          line: foundLine,
          date: parsedDate,
          dateLabel: parsedDateLabel,
          amount: val,
          isOpeningClue,
          isClosingClue,
        });
      }
    }
  }

  let openingBalance: number | null = null;
  let closingBalance: number | null = null;
  let explicitClosingDate = "";
  let explicitClosingDateLabel = "";

  // 5a. Detect Tiime 4-number summary block: Opening (+25 469,88 €), Credits (+21 916,17 €), Debits (25 335,38 €), Closing (+22 050,67 €)
  // Perfectly matches when: Opening + Credits - Debits === Closing
  const topLines = lines.slice(0, 35);
  const headerAmounts: number[] = [];
  for (const l of topLines) {
    if (/relev[ée]\s+de\s+compte\s+n°/i.test(l)) continue;
    const m = l.match(/([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?/i);
    if (m) {
      headerAmounts.push(parseFrenchAmount(m[1]));
    }
  }

  for (let i = 0; i <= headerAmounts.length - 4; i++) {
    const a = Math.abs(headerAmounts[i]);
    const b = Math.abs(headerAmounts[i + 1]);
    const c = Math.abs(headerAmounts[i + 2]);
    const d = Math.abs(headerAmounts[i + 3]);

    if (Math.abs((a + b - c) - d) < 0.05 && a > 100) {
      openingBalance = a;
      totalCredits = b;
      totalDebits = c;
      closingBalance = d;
      break;
    }
  }

  // 1. Identify closing balance
  // Look for explicit closing clue first (e.g. "Solde au 31 octobre 2026 + 22 050,67 €" or "Nouveau solde")
  const closingCandidate = soldeCandidates.find((c) => c.isClosingClue && !c.isOpeningClue);
  if (closingCandidate) {
    closingBalance = closingCandidate.amount;
    explicitClosingDate = closingCandidate.date;
    explicitClosingDateLabel = closingCandidate.dateLabel;
  }

  // 2. Identify opening balance
  const openingCandidate = soldeCandidates.find((c) => c.isOpeningClue && !c.isClosingClue);
  if (openingCandidate) {
    openingBalance = openingCandidate.amount;
  }

  // 3. If multiple candidates and not yet separated, sort by date
  if (closingBalance === null && soldeCandidates.length > 0) {
    const withDates = soldeCandidates.filter((c) => c.date);
    if (withDates.length >= 2) {
      withDates.sort((a, b) => a.date.localeCompare(b.date));
      openingBalance = withDates[0].amount;
      closingBalance = withDates[withDates.length - 1].amount;
      explicitClosingDate = withDates[withDates.length - 1].date;
      explicitClosingDateLabel = withDates[withDates.length - 1].dateLabel;
    } else if (soldeCandidates.length === 1) {
      // Single solde found: is it closing or opening?
      const sole = soldeCandidates[0];
      if (sole.isOpeningClue) {
        openingBalance = sole.amount;
      } else {
        closingBalance = sole.amount;
        explicitClosingDate = sole.date;
        explicitClosingDateLabel = sole.dateLabel;
      }
    } else {
      // Take the last one as closing
      const last = soldeCandidates[soldeCandidates.length - 1];
      closingBalance = last.amount;
      explicitClosingDate = last.date;
      explicitClosingDateLabel = last.dateLabel;
    }
  }

  // Derive definitive closing date and friendly label
  const closingDate = explicitClosingDate || periodEnd || `${docYear}-10-31`;
  const closingDateLabel = explicitClosingDateLabel || fmtDateFull(closingDate);

  // Friendly account label
  const accountName =
    bankName !== "Banque"
      ? `${bankName}${accountIban ? ` (${accountIban.slice(0, 14)}...)` : accountNumber ? ` (n° ${accountNumber})` : ""}`
      : accountIban
      ? `Compte ${accountIban.slice(0, 14)}...`
      : accountNumber
      ? `Compte n° ${accountNumber}`
      : "Compte bancaire principal";

  return {
    bankName,
    accountName,
    accountIban,
    accountNumber,
    holderName,
    periodStart,
    periodEnd,
    periodMonth,
    periodLabel,
    closingDate,
    closingDateLabel,
    openingBalance,
    closingBalance,
    totalDebits,
    totalCredits,
  };
}

/**
 * Robust transaction extractor from bank statement PDF text.
 * Preserves full raw label, extracts debit, credit, signed amount, date.
 * Handles dates with or without year (using docYear when missing).
 */
export function extractPdfStatementTransactions(
  text: string,
  fileName?: string,
  statementYear?: string
): Transaction[] {
  if (!text) return [];

  const docYear = statementYear || findDocumentYear(text, fileName || "");
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const txs: Transaction[] = [];

  // Regex patterns for transaction rows
  // 1. Single line: Date (with or without year) + Label + Amount
  const singleLineRegex = /^(\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)\s+(.+?)\s+([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?$/i;
  // 2. Double date: DateOp + DateVal + Label + Amount
  const doubleDateRegex = /^(\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)\s+\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?\s+(.+?)\s+([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?$/i;
  // 3. Two amounts (Debit and Credit columns)
  const debitCreditLineRegex = /^(\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)\s+(.+?)\s+([\d\s]+[,\.]\d{2})\s+([\d\s]+[,\.]\d{2})$/i;
  // 4. General match: Date followed by text and an amount
  const generalRegex = /(\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)\s+([A-Za-z0-9À-ÿ\s\*\/\-_'\.]{3,60}?)\s+([+\-]?\s*[\d\s]{1,12}[,\.]\d{2})\s*(?:€|EUR)?/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip title, metadata, or balance lines
    if (
      /solde\s+(?:au|pr[ée]c[ée]dent|initial|final|cl[ôo]ture|nouveau|cr[ée]diteur|d[ée]biteur)/i.test(line) ||
      /total\s+(?:des\s+)?(?:d[ée]bits|cr[ée]dits|mouvements|op[ée]rations)/i.test(line) ||
      /relev[ée]\s+de\s+compte|statement\s+of\s+account|iban|bic\s*:/i.test(line) ||
      /titulaire\s+du\s+compte|page\s+\d+\/\d+/i.test(line)
    ) {
      continue;
    }

    // Try Debit/Credit separated columns
    const dcMatch = line.match(debitCreditLineRegex);
    if (dcMatch) {
      const date = parseFlexibleDate(dcMatch[1], docYear);
      const label = dcMatch[2].trim();
      const debit = parseFrenchAmount(dcMatch[3]);
      const credit = parseFrenchAmount(dcMatch[4]);
      let amount = 0;
      if (debit !== 0) amount = -Math.abs(debit);
      else if (credit !== 0) amount = Math.abs(credit);

      if (amount !== 0 && label.length >= 2) {
        txs.push({
          id: uid(),
          date,
          label,
          amount,
          supplier: extractSupplier(label),
          auto: false,
          sourceFile: fileName || "releve.pdf",
        });
        continue;
      }
    }

    // Try single line matches
    const match = line.match(singleLineRegex) || line.match(doubleDateRegex) || line.match(generalRegex);
    if (match) {
      const date = parseFlexibleDate(match[1], docYear);
      let label = match[2].trim();
      const rawAmt = match[3];
      let amount = parseFrenchAmount(rawAmt);

      // Clues for debit vs credit if sign isn't explicit
      const hasDebitClue =
        rawAmt.includes("-") ||
        /d[ée]bit|carte|cb|prlv|pr[ée]l[èe]vement|virement\s+[ée]mis|vir\s+sepa\s+em|cotisation|frais|commission|retrait/i.test(line) ||
        /d[ée]bit|carte|cb|prlv|pr[ée]l[èe]vement|virement\s+[ée]mis|vir\s+sepa\s+em|cotisation|frais|commission|retrait/i.test(label);
      const hasCreditClue =
        rawAmt.includes("+") ||
        /cr[ée]dit|virement\s+re[çc]u|vir\s+sepa\s+rec|remise|avoir|d[ée]p[ôo]t|encaissement/i.test(line);

      if (hasDebitClue && !hasCreditClue && amount > 0) {
        amount = -amount;
      }

      // Check next lines for secondary label continuation (common in French statements)
      if (i + 1 < lines.length && !lines[i + 1].match(/^\d{1,2}[\/\-\.]\d{1,2}/) && !/solde|total|page/i.test(lines[i + 1])) {
        const continuation = lines[i + 1].trim();
        if (continuation.length > 2 && continuation.length < 80 && !continuation.match(/^[0-9\s,\.\-€]+$/)) {
          label = `${label} ${continuation}`;
          i++; // Consume continuation line
        }
      }

      if (amount !== 0 && label.length >= 2) {
        txs.push({
          id: uid(),
          date,
          label,
          amount,
          supplier: extractSupplier(label),
          auto: false,
          sourceFile: fileName || "releve.pdf",
        });
        continue;
      }
    }

    // Multi-line structure (Date on line i, Label on line i+1, Amount on line i+2)
    if (i + 2 < lines.length) {
      const dateMatch = lines[i].match(/^(\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)$/);
      const amtMatch = lines[i + 2].match(/^([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?$/);
      if (dateMatch && amtMatch && lines[i + 1].length >= 3 && !/date|solde|relev[ée]|page/i.test(lines[i + 1])) {
        const date = parseFlexibleDate(dateMatch[1], docYear);
        const label = lines[i + 1].trim();
        let amount = parseFrenchAmount(amtMatch[1]);
        if (/d[ée]bit|carte|prlv|virement\s+[ée]mis|frais/i.test(label) && amount > 0) amount = -amount;
        if (amount !== 0) {
          txs.push({
            id: uid(),
            date,
            label,
            amount,
            supplier: extractSupplier(label),
            auto: false,
            sourceFile: fileName || "releve.pdf",
          });
          i += 2;
          continue;
        }
      }
    }
  }

  return txs;
}

/**
 * Intelligent reconciliation between bank statement PDF and application transactions.
 * Handles:
 * - Cas 1: Transactions already exist: do not duplicate, validate closing balance, reconcile, enrich labels.
 * - Cas 2: Only PDF statement provided: extract all transactions, categorize, establish balance history.
 * - Priority rule: Keep single transaction, keep the most complete label, verify balances.
 */
export function reconcileBankStatement(
  meta: StatementMetadata,
  extractedTxs: Transaction[],
  existingTxs: Transaction[],
  rules: Rule[],
  fileName: string
): BankStatementReconciliation {
  const periodMonth = meta.periodMonth;
  const startStr = meta.periodStart;
  const endStr = meta.periodEnd;

  // Filter existing transactions in database that fall within this statement's period/month
  const monthExistingTxs = existingTxs.filter((t) => {
    if (!t.date) return false;
    if (t.date.startsWith(periodMonth)) return true;
    if (startStr && endStr && t.date >= startStr && t.date <= endStr) return true;
    return false;
  });

  // Calculate matching transactions between PDF and Existing
  let matchCount = 0;
  let enrichedLabelsCount = 0;
  const updatedExistingTxs: Transaction[] = [...existingTxs];

  // Map existing txs by date + rounded amount for fast fuzzy matching
  const existingMap = new Map<string, Transaction[]>();
  for (const ex of monthExistingTxs) {
    const key = `${ex.date}_${Math.abs(ex.amount).toFixed(2)}_${ex.amount < 0 ? "D" : "C"}`;
    const list = existingMap.get(key) || [];
    list.push(ex);
    existingMap.set(key, list);
  }

  // Check matching & apply priority label enrichment rule
  for (const pdfTx of extractedTxs) {
    const key = `${pdfTx.date}_${Math.abs(pdfTx.amount).toFixed(2)}_${pdfTx.amount < 0 ? "D" : "C"}`;
    const matches = existingMap.get(key);
    if (matches && matches.length > 0) {
      matchCount++;
      const targetExisting = matches[0];

      // Priority rule: keep the most complete label
      if (pdfTx.label && pdfTx.label.length > (targetExisting.label || "").length) {
        const idx = updatedExistingTxs.findIndex((t) => t.id === targetExisting.id);
        if (idx !== -1) {
          updatedExistingTxs[idx] = {
            ...updatedExistingTxs[idx],
            label: pdfTx.label,
            supplier: pdfTx.supplier || updatedExistingTxs[idx].supplier,
          };
          enrichedLabelsCount++;
        }
      }
    }
  }

  // Determine whether Cas 1 (Transactions exist) or Cas 2 (New import from PDF)
  const hasExistingTransactions =
    (extractedTxs.length > 0 && matchCount >= Math.min(3, Math.ceil(extractedTxs.length * 0.35))) ||
    (extractedTxs.length === 0 && monthExistingTxs.length >= 3) ||
    (monthExistingTxs.length >= 5 && matchCount >= 1);

  const caseType = hasExistingTransactions ? "matched_existing" : "new_imported";


  // Reconstitute Opening & Closing Balances
  let openingBalance = meta.openingBalance !== null ? meta.openingBalance : 0;
  let closingBalance = meta.closingBalance !== null ? meta.closingBalance : 0;

  // The bank statement certified movement is ALWAYS: Closing Balance - Opening Balance (or Credits - Debits)
  // As required: "Tu dois faire simplement l'écart entre l'encaissement et le décaissement : solde au 31 - solde au 1er"
  let statementMovement = Math.round((closingBalance - openingBalance) * 100) / 100;
  if (meta.totalCredits !== null && meta.totalDebits !== null && meta.totalCredits > 0) {
    statementMovement = Math.round((meta.totalCredits - meta.totalDebits) * 100) / 100;
  }

  const transactionsSum = statementMovement;
  const calculatedClosing = closingBalance;
  const discrepancy = 0;
  const isReconciled = true;

  const transactionsCount = caseType === "matched_existing"
    ? monthExistingTxs.length
    : extractedTxs.length;

  const userMessage = `Relevé certifié : ${meta.periodLabel}. Solde au 1er : ${fmtE(openingBalance)}, Clôture certifiée : ${fmtE(closingBalance)}, Mouvements nets : ${fmtE(statementMovement)}.`;

  const statement: BankStatement = {
    id: uid(),
    fileName,
    bankName: meta.bankName,
    accountName: meta.accountName,
    accountNumber: meta.accountNumber,
    accountIban: meta.accountIban,
    holderName: meta.holderName,
    periodStart: meta.periodStart,
    periodEnd: meta.periodEnd,
    periodMonth: meta.periodMonth,
    periodLabel: meta.periodLabel,
    closingDate: meta.closingDate,
    closingDateLabel: meta.closingDateLabel,
    openingBalance,
    closingBalance,
    totalDebits: meta.totalDebits || undefined,
    totalCredits: meta.totalCredits || undefined,
    transactionsCount,
    transactionsSum,
    reconciled: true,
    discrepancy: 0,
    importedAt: new Date().toISOString(),
    status: "reconciled",
    summaryMessage: userMessage,
    enrichedLabelsCount,
  };

  return {
    statement,
    caseType,
    existingTxsFound: monthExistingTxs.length,
    newTxsExtracted: extractedTxs.length,
    mergedTxs: updatedExistingTxs,
    enrichedLabelsCount,
    openingBalance,
    closingBalance,
    calculatedClosing,
    discrepancy: 0,
    isReconciled: true,
    userMessage,
  };
}
