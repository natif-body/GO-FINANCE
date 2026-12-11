import {
  Transaction,
  Rule,
  Category,
  AlertAction,
  ClubProfile,
  ForecastItem,
  OfferProduct,
  SaleType,
  RevenueStatistics,
} from "./types";
import { CLUB_RULES_AUTO, AUTO_RULES, normalizeCategory, normalizeSubCategory, MASTER_CATEGORIES } from "./data";
import { db } from "./firebase";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";

export function uid() {
  return Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}

export function fmtE(val: number): string {
  const rounded = Math.round(val);
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rounded);
}

export function fmtEPrecise(val: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

export function fmtK(val: number): string {
  if (Math.abs(val) >= 1000000) return (val / 1000000).toFixed(1) + " M€";
  if (Math.abs(val) >= 1000) return (val / 1000).toFixed(0) + " k€";
  return fmtE(val);
}

export function fmtDate(ds: string): string {
  if (!ds || ds.length < 10) return ds || "-";
  return `${ds.substring(8, 10)}/${ds.substring(5, 7)}/${ds.substring(0, 4)}`;
}

export function fmtMonth(ms: string): string {
  if (!ms) return "-";
  if (ms.includes("-all") || ms.length === 4) return `Année ${ms.substring(0, 4)}`;
  if (ms.length < 7) return ms;
  const mo = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
  const y = ms.substring(0, 4);
  const m = parseInt(ms.substring(5, 7), 10);
  if (isNaN(m) || m < 1 || m > 12) return ms;
  return `${mo[m - 1]} ${y}`;
}

export function fmtMonthFull(ms: string): string {
  if (!ms) return "-";
  if (ms.includes("-all") || ms.length === 4) return `Toute l'année ${ms.substring(0, 4)}`;
  if (ms.length < 7) return ms;
  const mo = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
  const y = ms.substring(0, 4);
  const m = parseInt(ms.substring(5, 7), 10);
  if (isNaN(m) || m < 1 || m > 12) return ms;
  return `${mo[m - 1]} ${y}`;
}

export function fmtDateFull(ds: string): string {
  if (!ds || ds.length < 10) return ds || "-";
  const mo = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const y = ds.substring(0, 4);
  const m = parseInt(ds.substring(5, 7), 10);
  const day = parseInt(ds.substring(8, 10), 10);
  if (isNaN(day) || isNaN(m) || m < 1 || m > 12) return fmtDate(ds);
  return `${day} ${mo[m - 1]} ${y}`;
}

// Extract a clean supplier/vendor name from a raw bank transaction label
export function extractSupplier(label: string): string {
  if (!label) return "Opération";
  let clean = label
    .replace(/^(VIR|PRLV|CB|CARTE|PRELEVEMENT|VIREMENT|RETRAIT|CHEQUE|CHQ|FACTURE|DEPOT)\s+/i, "")
    .replace(/^(DE|PAR|POUR|SAS|SARL|SA|EURL|ASSOCIATION|ASSO)\s+/i, "")
    .replace(/\b\d{2}\/\d{2}(\/\d{2,4})?\b/g, "")
    .replace(/\b\d{8,}\b/g, "")
    .replace(/\s+/g, " ")
    .trim();

  // Explicit priority multi-word brands and PSPs
  if (/STITCHING.*MOLL|STICHTING.*MOLL|MOLLIE/i.test(label)) return "Stichting Mollie";
  if (/GOCARDLESS|GO\s*CARDLESS/i.test(label)) return "GoCardless";
  if (/ENERFRANCE|ENER\s*FRANCE/i.test(label)) return "Enerfrance";
  if (/TOTALENERGIES|TOTAL\s*ENERGIES/i.test(label)) return "TotalEnergies";
  if (/GOOGLE.*ONE/i.test(label)) return "Google One";
  if (/GOOGLE.*WORKSPACE/i.test(label)) return "Google Workspace";
  if (/AWS.*EMEA|AMAZON.*WEB/i.test(label)) return "AWS Cloud";
  if (/SLACK.*TECH/i.test(label)) return "Slack";
  if (/MICROSOFT.*365|OFFICE.*365/i.test(label)) return "Microsoft 365";
  if (/ALAN.*ASSUR/i.test(label)) return "Alan Assurance";
  if (/SNCF/i.test(label)) return "SNCF";
  if (/UBER.*EATS/i.test(label)) return "Uber Eats";
  if (/UBER/i.test(label)) return "Uber";
  if (/URSSAF/i.test(label)) return "URSSAF";
  if (/BPI.*FRANCE/i.test(label)) return "BPI France";
  if (/HELLOASSO|HELLO ASSO/i.test(label)) return "HelloAsso";
  if (/CANVA/i.test(label)) return "Canva";
  if (/ADOBE/i.test(label)) return "Adobe";
  if (/LDLC/i.test(label)) return "LDLC";
  if (/APPLE\.COM|APPLE.*STORE|ICLOUD/i.test(label)) return "Apple";
  if (/STRIPE/i.test(label)) return "Stripe";
  if (/SUMUP/i.test(label)) return "SumUp";
  if (/PAYPAL/i.test(label)) return "PayPal";
  if (/SOCLEAN/i.test(label)) return "SoClean";
  if (/PETITEEST|PETITE\s*EST/i.test(label)) return "Petiteest Academy";

  // Match common brands
  const commonVendors = [
    "Google", "Stripe", "AWS", "Slack", "Notion", "GitHub", "Microsoft", "Canva", "Adobe",
    "Urssaf", "Alan", "MAIF", "AXA", "Allianz", "SNCF", "Uber", "Total", "Shell",
    "Dell", "Apple", "LDLC", "Bureau Vallée", "Office Depot", "Metro", "Carrefour",
    "Qonto", "Shine", "Crédit Agricole", "BNP Paribas", "Société Générale", "BPI France"
  ];
  for (const v of commonVendors) {
    if (new RegExp(v, "i").test(clean)) return v;
  }

  // Shorten to first 3 words
  const words = clean.split(" ").slice(0, 3).join(" ");
  return words || label.substring(0, 20);
}

// Clean banking boilerplate from labels for semantic comparison
export function cleanTxLabelForMatching(label: string): string {
  if (!label) return "";
  let clean = label
    .toLowerCase()
    .replace(/\b(vir\s+sepa\s+recu|vir\s+sepa\s+em|vir\s+sepa|prlv\s+sepa|vir\s+inst\s+recu|vir\s+inst|virement\s+sepa|prelevement\s+sepa)\b/gi, " ")
    .replace(/\b(vir|prlv|virement|prelevement|carte|cb|retrait|cheque|chq|facture|depot|encaissement|remise|payout)\b/gi, " ")
    .replace(/\b(de|par|pour|recu\s+de|emis\s+a|sur|du|des|en|au|aux|le|la|les|ref|reference|fact|notamment|cotis|commission|frais|transaction|paiement|payment|payments)\b/gi, " ")
    .replace(/\b(b\.v\.|bv|s\.a\.s\.|sas|s\.a\.r\.l\.|sarl|s\.a\.|sa|eurl|sci|ltd|inc|gmbh)\b/gi, " ")
    .replace(/\b(france|paris|lyon|marseille|bordeaux|lille|nantes|toulouse|strasbourg|fr)\b/gi, " ")
    .replace(/\b\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?\b/g, " ")
    .replace(/\b[0-9a-z]{8,}\b/gi, " ")
    .replace(/\b\d{3,}\b/g, " ")
    .replace(/[^a-z0-9à-ÿ\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Normalize common phonetic / spelling variants in French & European bank statements
  clean = clean
    .replace(/\bstitching\b/g, "stichting")
    .replace(/\bmolly\b/g, "mollie");

  return clean;
}

// Levenshtein distance for fuzzy matching
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

export interface KnownEntityDef {
  id: string;
  name: string;
  pattern: string;
  test: (label: string, supp?: string) => boolean;
}

export const KNOWN_ENTITIES: KnownEntityDef[] = [
  {
    id: "mollie",
    name: "Stichting Mollie Payments",
    pattern: "Stichting Mollie Payments",
    test: (l, s) => /sticht.*moll|stitch.*moll|\bmollie\b|\bmolly\b/i.test(`${l} ${s || ""}`),
  },
  {
    id: "gocardless",
    name: "GoCardless",
    pattern: "GoCardless",
    test: (l, s) => /gocard(?:less)?/i.test(`${l} ${s || ""}`),
  },
  {
    id: "enerfrance",
    name: "Enerfrance",
    pattern: "Enerfrance",
    test: (l, s) => /enerfrance/i.test(`${l} ${s || ""}`),
  },
  {
    id: "totalenergies",
    name: "TotalEnergies",
    pattern: "TotalEnergies",
    test: (l, s) => /total\s*energies?/i.test(`${l} ${s || ""}`),
  },
  {
    id: "urssaf",
    name: "URSSAF",
    pattern: "URSSAF",
    test: (l, s) => /\burssaf\b/i.test(`${l} ${s || ""}`),
  },
  {
    id: "soclean",
    name: "SoClean",
    pattern: "Soclean",
    test: (l, s) => /soclean|clean\s*corp/i.test(`${l} ${s || ""}`),
  },
  {
    id: "stripe",
    name: "Stripe",
    pattern: "Stripe",
    test: (l, s) => /\bstripe\b/i.test(`${l} ${s || ""}`),
  },
  {
    id: "sumup",
    name: "SumUp",
    pattern: "SumUp",
    test: (l, s) => /\bsumup\b/i.test(`${l} ${s || ""}`),
  },
  {
    id: "paypal",
    name: "PayPal",
    pattern: "PayPal",
    test: (l, s) => /\bpaypal\b/i.test(`${l} ${s || ""}`),
  },
  {
    id: "petiteest",
    name: "Petiteest Academy",
    pattern: "Petiteest Academy",
    test: (l, s) => /petite\s*est|petiteest/i.test(`${l} ${s || ""}`),
  },
  {
    id: "bpifrance",
    name: "BPI France",
    pattern: "BPI France",
    test: (l, s) => /bpi\s*france/i.test(`${l} ${s || ""}`),
  },
  {
    id: "alan",
    name: "Alan Assurance",
    pattern: "Alan",
    test: (l, s) => /\balan\b.*(?:assur|sante)?/i.test(`${l} ${s || ""}`),
  },
  {
    id: "helloasso",
    name: "HelloAsso",
    pattern: "HelloAsso",
    test: (l, s) => /hello\s*asso/i.test(`${l} ${s || ""}`),
  },
  {
    id: "canva",
    name: "Canva",
    pattern: "Canva",
    test: (l, s) => /\bcanva\b/i.test(`${l} ${s || ""}`),
  },
  {
    id: "adobe",
    name: "Adobe",
    pattern: "Adobe",
    test: (l, s) => /\badobe\b/i.test(`${l} ${s || ""}`),
  },
  {
    id: "apple",
    name: "Apple",
    pattern: "Apple",
    test: (l, s) => /apple\.com|apple.*store|icloud/i.test(`${l} ${s || ""}`),
  },
  {
    id: "google_one",
    name: "Google One",
    pattern: "Google One",
    test: (l, s) => /google\s*one/i.test(`${l} ${s || ""}`),
  },
  {
    id: "google_workspace",
    name: "Google Workspace",
    pattern: "Google Workspace",
    test: (l, s) => /google\s*workspace/i.test(`${l} ${s || ""}`),
  },
  {
    id: "aws",
    name: "AWS",
    pattern: "AWS",
    test: (l, s) => /\baws\b|amazon\s*web/i.test(`${l} ${s || ""}`),
  },
  {
    id: "slack",
    name: "Slack",
    pattern: "Slack",
    test: (l, s) => /\bslack\b/i.test(`${l} ${s || ""}`),
  },
  {
    id: "uber",
    name: "Uber",
    pattern: "Uber",
    test: (l, s) => /\buber\b/i.test(`${l} ${s || ""}`),
  },
  {
    id: "sncf",
    name: "SNCF",
    pattern: "SNCF",
    test: (l, s) => /\bsncf\b|trainline/i.test(`${l} ${s || ""}`),
  },
];

// Automatically detect the most accurate rule keyword pattern from a transaction
export function detectBestRulePattern(label: string, supplier?: string): string {
  if (!label) return supplier || "Opération";
  const entity = KNOWN_ENTITIES.find((e) => e.test(label, supplier));
  if (entity) return entity.pattern;

  const supp = supplier || extractSupplier(label);
  if (supp && supp !== "Opération" && supp !== "Tiers" && supp.length >= 3) {
    return supp;
  }
  const clean = cleanTxLabelForMatching(label);
  const words = clean.split(/\s+/).filter((w) => w.length >= 3).slice(0, 2).join(" ");
  return words || label.substring(0, 18);
}

// Find similar transactions in the dataset (strictly matching the same counterparty / entity)
export function findSimilarTransactions(
  targetTx: Transaction,
  allTxs: Transaction[],
  targetCategory?: string,
  targetSubCategory?: string
): Transaction[] {
  if (!targetTx || !allTxs || allTxs.length === 0) return [];

  const targetLabel = (targetTx.label || "").trim();
  const isExp = targetTx.amount < 0;
  const targetSupp = (targetTx.supplier || extractSupplier(targetLabel)).toLowerCase().trim();

  // 1. Identify if targetTx belongs to a specific known entity (e.g. Stichting Mollie, GoCardless, Enerfrance, TotalEnergies...)
  const targetEntity = KNOWN_ENTITIES.find((e) => e.test(targetLabel, targetSupp));

  // 2. Extract clean target counterparty keyword for non-standard entities
  const targetClean = cleanTxLabelForMatching(targetLabel);

  return allTxs.filter((t) => {
    // 1. Skip current transaction
    if (t.id === targetTx.id) return false;

    // 2. Must be in the same direction (both expenses or both revenues)
    const tIsExp = t.amount < 0;
    if (tIsExp !== isExp) return false;

    // 3. Status check: is candidate ALREADY completely set to the target category AND subcategory?
    if (targetCategory) {
      if (targetSubCategory) {
        // If target subcategory is defined, candidate is only already complete if BOTH match
        if (t.category === targetCategory && t.subCategory === targetSubCategory) {
          return false;
        }
      } else {
        // If no subcategory is targeted, candidate is complete if it already has the category and is verified without subcategory
        if (t.category === targetCategory && t.verified && !t.subCategory) {
          return false;
        }
      }
    }

    const tLabel = (t.label || "").trim();
    const tSupp = (t.supplier || extractSupplier(tLabel)).toLowerCase().trim();

    // CASE A: Target transaction is a known entity (e.g. Stichting Mollie, GoCardless, Enerfrance, TotalEnergies, URSSAF...)
    // STRICT RULE: Candidate MUST match that EXACT same entity and NO OTHER entity!
    if (targetEntity) {
      return targetEntity.test(tLabel, tSupp);
    }

    // CASE B: Target transaction is NOT a known entity.
    // If candidate belongs to ANY known entity (like Mollie, GoCardless, Enerfrance, etc.), reject it immediately!
    const candidateEntity = KNOWN_ENTITIES.find((e) => e.test(tLabel, tSupp));
    if (candidateEntity) {
      return false;
    }

    // Both target and candidate are other regular counterparties:
    const tClean = cleanTxLabelForMatching(tLabel);

    // b1. Exact match on cleaned counterparty name (min 3 chars)
    if (targetClean.length >= 3 && tClean.length >= 3 && targetClean === tClean) {
      return true;
    }

    // b2. Substring match on clean counterparty name if distinctive (length >= 5)
    if (targetClean.length >= 5 && tClean.length >= 5) {
      if (tClean.includes(targetClean) || targetClean.includes(tClean)) {
        return true;
      }
    }

    // b3. Non-generic supplier exact match (length >= 4)
    if (
      targetSupp.length >= 4 &&
      tSupp.length >= 4 &&
      targetSupp !== "opération" &&
      targetSupp !== "tiers" &&
      tSupp !== "opération" &&
      tSupp !== "tiers" &&
      targetSupp === tSupp
    ) {
      return true;
    }

    // b4. Multi-word phrase exact match (e.g. "cabinet martin")
    const targetWords = targetClean.split(/\s+/).filter((w) => w.length >= 3);
    if (targetWords.length >= 2) {
      const allWordsInCandidate = targetWords.every((tw) => tClean.includes(tw));
      if (allWordsInCandidate) {
        return true;
      }
    }

    return false;
  });
}

// Instant smart AI suggestion with confidence and reasoning targeting the 10 Master Categories
// Instant smart AI suggestion with confidence and reasoning targeting the 14 Master Categories and optional Subcategories
export function getAISuggestion(
  tx: Transaction,
  rules: Rule[],
  allTxs?: Transaction[]
): {
  category: string;
  subCategory?: string;
  confidence: number;
  subConfidence?: number;
  reason: string;
  ruleKeyword: string;
} {
  const lbl = tx.label || "";
  const supp = tx.supplier || extractSupplier(lbl);
  const isExp = tx.amount < 0;
  const tl = lbl.toLowerCase();

  // 1. Check custom user rules first (100% confidence)
  for (const rule of rules) {
    if (rule.p && tl.includes(rule.p.toLowerCase())) {
      const cat = normalizeCategory(rule.c);
      const sub = normalizeSubCategory(cat, rule.sc);
      return {
        category: cat,
        subCategory: sub,
        confidence: 100,
        subConfidence: sub ? 100 : 0,
        reason: sub
          ? `Règle mémorisée par vous pour « ${rule.p} » : ${cat} › ${sub}`
          : `Règle mémorisée par vous pour « ${rule.p} » : ${cat}`,
        ruleKeyword: rule.p,
      };
    }
  }

  // 2. Reuse the category and subcategory already assigned to this supplier in previous transactions!
  if (supp && supp !== "Tiers" && supp !== "Opération" && allTxs && allTxs.length > 0) {
    const suppLower = supp.toLowerCase();
    const existing = allTxs.find((t) => {
      if (t.id === tx.id || !t.category) return false;
      const tSupp = (t.supplier || extractSupplier(t.label)).toLowerCase();
      return tSupp === suppLower;
    });
    if (existing && existing.category) {
      const cat = normalizeCategory(existing.category);
      const sub = normalizeSubCategory(cat, existing.subCategory);
      return {
        category: cat,
        subCategory: sub,
        confidence: 98,
        subConfidence: sub ? 95 : 0,
        reason: sub
          ? `Catégorie et sous-catégorie déjà validées pour « ${supp} »`
          : `Catégorie principale déjà validée pour le tiers « ${supp} »`,
        ruleKeyword: supp,
      };
    }
  }

  // 3. Match against built-in AUTO_RULES with precise subcategories
  for (const [pattern, catName, subCatName] of AUTO_RULES) {
    if (pattern.test(lbl)) {
      const cat = normalizeCategory(catName);
      const sub = normalizeSubCategory(cat, subCatName);
      return {
        category: cat,
        subCategory: sub,
        confidence: 97,
        subConfidence: sub ? 94 : 0,
        reason: sub
          ? `Identifié : ${cat} › ${sub} (${supp})`
          : `Catégorie principale identifiée : ${cat} (${supp})`,
        ruleKeyword: supp || cat,
      };
    }
  }

  // 4. Positive amounts (Encaissements / Recettes / Financements)
  if (!isExp) {
    if (
      /virement.*interne|virement.*compte.*a.*compte|compte.*a.*compte|apport.*perso|depot.*capital|emprunt|pret.*bancaire|caution.*rec/i.test(
        lbl
      )
    ) {
      return {
        category: "Financement et trésorerie",
        subCategory: /apport/i.test(lbl)
          ? "Apport personnel"
          : /emprunt|pret/i.test(lbl)
          ? "Emprunt reçu"
          : "Virement entre comptes",
        confidence: 99,
        subConfidence: 95,
        reason: "Apport, prêt ou virement interne de trésorerie (hors exploitation)",
        ruleKeyword: supp || "Virement interne",
      };
    }

    if (/sponsor|partenaire/i.test(lbl)) {
      return {
        category: "Partenariats et financements reçus",
        subCategory: /sponsor/i.test(lbl) ? "Sponsoring" : "Partenariats commerciaux",
        confidence: 96,
        subConfidence: 92,
        reason: `Partenariat ou sponsoring encaissé (${supp})`,
        ruleKeyword: supp || "Partenariat",
      };
    }

    if (/subvention|aide|m[ée]c[ée]nat|don\b/i.test(lbl)) {
      return {
        category: "Partenariats et financements reçus",
        subCategory: /m[ée]c[ée]nat/i.test(lbl)
          ? "Mécénat"
          : /don\b/i.test(lbl)
          ? "Dons"
          : "Subventions publiques",
        confidence: 97,
        subConfidence: 90,
        reason: `Subvention ou aide reçue (${supp})`,
        ruleKeyword: supp || "Subvention",
      };
    }

    if (/remboursement|avoir/i.test(lbl)) {
      return {
        category: "Remboursements et autres produits",
        subCategory: /assurance/i.test(lbl)
          ? "Remboursement assurance"
          : /avoir/i.test(lbl)
          ? "Avoir fournisseur"
          : "Remboursement fournisseur",
        confidence: 95,
        subConfidence: 90,
        reason: `Remboursement ou avoir reçu (${supp})`,
        ruleKeyword: supp || "Remboursement",
      };
    }

    // Default operating income
    const isRecurring = /cotisation|abonnement|mensualit/i.test(lbl);
    return {
      category: "Ventes et prestations",
      subCategory: isRecurring ? "Abonnements clients" : undefined, // Left empty if uncertain
      confidence: 96,
      subConfidence: isRecurring ? 90 : 0,
      reason: `Encaissement d'activité (${supp})`,
      ruleKeyword: supp || "Ventes",
    };
  }

  // 5. Negative amounts / Dépenses fallback heuristics
  if (
    /virement.*interne|compte.*a.*compte|apport.*perso|emprunt|pret.*bancaire|capital.*emprunt|caution.*vers|caution.*rec|remboursement.*capital/i.test(
      lbl
    )
  ) {
    return {
      category: "Financement et trésorerie",
      subCategory: /capital|remboursement.*pret/i.test(lbl)
        ? "Remboursement de capital d’emprunt"
        : "Virement entre comptes",
      confidence: 99,
      subConfidence: 90,
      reason: "Mouvement financier interne ou remboursement d'emprunt (hors exploitation)",
      ruleKeyword: supp || "Virement interne",
    };
  }

  // Fallback par défaut pour les dépenses courantes
  return {
    category: "Achats et fonctionnement",
    subCategory: undefined, // Always leave empty when uncertain! Never invent a subcategory.
    confidence: 75,
    subConfidence: 0,
    reason: `Dépense courante de fonctionnement (${supp})`,
    ruleKeyword: supp || "Fonctionnement",
  };
}

export function applyRules(txs: Transaction[], rules: Rule[]): Transaction[] {
  return txs.map((t) => {
    const tl = (t.label || "").toLowerCase();

    // If transaction already has a category, preserve it and normalize
    if (t.category && t.category.trim() !== "") {
      const normCat = normalizeCategory(t.category);
      let sub = normalizeSubCategory(normCat, t.subCategory);
      if (!sub) {
        const matchingRule = rules.find(
          (r) => r.p && tl.includes(r.p.toLowerCase()) && normalizeCategory(r.c) === normCat
        );
        if (matchingRule?.sc) {
          sub = normalizeSubCategory(normCat, matchingRule.sc);
        }
      }
      return {
        ...t,
        category: normCat,
        subCategory: sub,
        supplier: t.supplier || extractSupplier(t.label),
      };
    }

    // 1. User learned custom rules first
    for (const rule of rules) {
      if (rule.p && tl.includes(rule.p.toLowerCase())) {
        const normCat = normalizeCategory(rule.c || "Achats et fonctionnement");
        return {
          ...t,
          category: normCat,
          subCategory: normalizeSubCategory(normCat, rule.sc),
          auto: true,
          supplier: t.supplier || extractSupplier(t.label),
        };
      }
    }

    // 2. Built-in automatic categorization patterns (AUTO_RULES)
    for (const [pattern, cat, subCat] of AUTO_RULES) {
      if (pattern.test(t.label)) {
        const normCat = normalizeCategory(cat);
        return {
          ...t,
          category: normCat,
          subCategory: normalizeSubCategory(normCat, subCat),
          auto: true,
          supplier: t.supplier || extractSupplier(t.label),
        };
      }
    }

    return {
      ...t,
      supplier: t.supplier || extractSupplier(t.label),
    };
  });
}

export function buildTxDedupKey(t: { date?: string; label?: string; amount?: number }): string {
  const d = (t.date || "").trim();
  const l = (t.label || "").trim().toLowerCase().replace(/\s+/g, " ");
  const amt = Math.abs(Number(t.amount) || 0).toFixed(2);
  const dir = (t.amount || 0) < 0 ? "D" : "C";
  return `${d}_${l}_${dir}${amt}`;
}

// Tri intelligent des opérations reçues : sépare ce qui est déjà enregistré de ce qui est nouveau
export function triageTransactions(
  existingTxs: Transaction[],
  incomingTxs: Transaction[]
): {
  newTxs: Transaction[];
  duplicateTxs: Transaction[];
  totalParsed: number;
} {
  const existingSet = new Set(existingTxs.map((t) => buildTxDedupKey(t)));
  const seenInBatch = new Set<string>();

  const newTxs: Transaction[] = [];
  const duplicateTxs: Transaction[] = [];

  for (const t of incomingTxs) {
    const key = buildTxDedupKey(t);
    if (existingSet.has(key) || seenInBatch.has(key)) {
      duplicateTxs.push(t);
    } else {
      seenInBatch.add(key);
      newTxs.push(t);
    }
  }

  return {
    newTxs,
    duplicateTxs,
    totalParsed: incomingTxs.length,
  };
}

export function mergeTxs(old: Transaction[], nw: Transaction[]): Transaction[] {
  const ex = new Set(old.map((t) => buildTxDedupKey(t)));
  const seen = new Set<string>(ex);
  const add: Transaction[] = [];

  for (const t of nw) {
    const key = buildTxDedupKey(t);
    if (!seen.has(key)) {
      seen.add(key);
      add.push(t);
    }
  }

  return [...old, ...add].sort((a, b) => b.date.localeCompare(a.date));
}

export function dlFile(content: string, name: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

// STORAGE HELPERS — localStorage (cache local, synchrone) + Firestore (cloud, par utilisateur)
// Quand un utilisateur Firebase est connecté, chaque clé "gofin_*" est aussi
// enregistrée dans Firestore sous users/{uid}/kv/{clé}. Les valeurs volumineuses
// sont découpées en plusieurs documents (limite Firestore : 1 Mo par document).

const LOCAL_ONLY_KEYS = new Set(["gofin_current_user_v4"]);
const CHUNK_SIZE = 200_000; // caractères (≈ < 1 Mo même en UTF-8 multi-octets)
const PART_SEP = "~p";
const WRITE_DEBOUNCE_MS = 400;

let cloudUid: string | null = null;
const pendingWrites = new Map<string, ReturnType<typeof setTimeout>>();

function cloudEnabledFor(k: string) {
  return !!(db && cloudUid && k.startsWith("gofin_") && !LOCAL_ONLY_KEYS.has(k));
}
function docIdFor(k: string) {
  return encodeURIComponent(k);
}

/** Active / désactive la synchro cloud pour un utilisateur Firebase. */
export function setCloudUser(uid: string | null) {
  if (uid !== cloudUid) flushPendingWrites();
  cloudUid = uid;
}

async function writeCloud(uid: string, k: string, jsonStr: string | null) {
  if (!db) return;
  const kv = collection(db, "users", uid, "kv");
  const id = docIdFor(k);
  const mainRef = doc(kv, id);
  const prev = await getDoc(mainRef).catch(() => null);
  const prevChunks: number = (prev?.exists() && (prev.data() as any).chunks) || 1;

  const batch = writeBatch(db);
  if (jsonStr === null) {
    batch.delete(mainRef);
    for (let i = 1; i < prevChunks; i++) batch.delete(doc(kv, `${id}${PART_SEP}${i}`));
  } else {
    const parts: string[] = [];
    for (let i = 0; i < jsonStr.length; i += CHUNK_SIZE) parts.push(jsonStr.slice(i, i + CHUNK_SIZE));
    if (parts.length === 0) parts.push("");
    batch.set(mainRef, { key: k, chunks: parts.length, v: parts[0], updatedAt: serverTimestamp() });
    for (let i = 1; i < parts.length; i++) {
      batch.set(doc(kv, `${id}${PART_SEP}${i}`), { key: k, part: i, v: parts[i] });
    }
    for (let i = parts.length; i < prevChunks; i++) batch.delete(doc(kv, `${id}${PART_SEP}${i}`));
  }
  await batch.commit();
}

function scheduleCloudWrite(k: string) {
  const uid = cloudUid;
  if (!uid) return;
  const existing = pendingWrites.get(k);
  if (existing) clearTimeout(existing);
  pendingWrites.set(
    k,
    setTimeout(() => {
      pendingWrites.delete(k);
      writeCloud(uid, k, localStorage.getItem(k)).catch((e) =>
        console.warn("[GO Finance] Synchro Firestore échouée pour", k, e)
      );
    }, WRITE_DEBOUNCE_MS)
  );
}

/** Envoie immédiatement les écritures en attente (changement d'utilisateur, onglet masqué). */
export function flushPendingWrites(): Promise<void> {
  const uid = cloudUid;
  if (!uid) return Promise.resolve();
  const jobs: Promise<void>[] = [];
  pendingWrites.forEach((t, k) => {
    clearTimeout(t);
    jobs.push(writeCloud(uid, k, localStorage.getItem(k)).catch(() => {}));
  });
  pendingWrites.clear();
  return Promise.all(jobs).then(() => undefined);
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushPendingWrites();
  });
}

/**
 * Récupère toutes les données de l'utilisateur depuis Firestore vers le localStorage.
 * Si le compte cloud est vide, les données locales existantes y sont migrées.
 */
export async function pullFromCloud(uid: string): Promise<{ pulled: number; migrated: number }> {
  if (!db) return { pulled: 0, migrated: 0 };
  const snap = await getDocs(collection(db, "users", uid, "kv"));

  if (snap.empty) {
    let migrated = 0;
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("gofin_") && !LOCAL_ONLY_KEYS.has(k)) keys.push(k);
    }
    for (const k of keys) {
      await writeCloud(uid, k, localStorage.getItem(k));
      migrated++;
    }
    return { pulled: 0, migrated };
  }

  const mains = new Map<string, { chunks: number; v: string }>();
  const parts = new Map<string, string[]>();
  snap.forEach((d) => {
    const data = d.data() as any;
    if (typeof data.part === "number") {
      const arr = parts.get(data.key) || [];
      arr[data.part] = data.v;
      parts.set(data.key, arr);
    } else {
      mains.set(data.key, { chunks: data.chunks || 1, v: data.v ?? "" });
    }
  });

  // Le cloud fait foi : on remplace les clés gofin_ locales (hors clés locales).
  const toRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith("gofin_") && !LOCAL_ONLY_KEYS.has(k) && !mains.has(k)) toRemove.push(k);
  }
  toRemove.forEach((k) => localStorage.removeItem(k));

  let pulled = 0;
  mains.forEach((m, k) => {
    const extra = parts.get(k) || [];
    let full = m.v;
    for (let i = 1; i < m.chunks; i++) full += extra[i] ?? "";
    try {
      localStorage.setItem(k, full);
      pulled++;
    } catch (e) {
      console.warn("[GO Finance] Impossible d'écrire en local :", k, e);
    }
  });
  return { pulled, migrated: 0 };
}

/** Vide les données GO Finance locales (à la déconnexion, pour ne pas les laisser au suivant). */
export function clearLocalAppData() {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith("gofin_")) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
}

export async function sGet(k: string) {
  try {
    const v = localStorage.getItem(k);
    if (v !== null && v !== undefined) {
      try {
        return JSON.parse(v);
      } catch {
        return v;
      }
    }
    if ((window as any).storage?.get) {
      const r = await (window as any).storage.get(k);
      return r ? JSON.parse(r.value) : null;
    }
    return null;
  } catch (e) {
    return null;
  }
}

export async function sSet(k: string, v: any) {
  try {
    const jsonStr = JSON.stringify(v);
    localStorage.setItem(k, jsonStr);
    if (cloudEnabledFor(k)) scheduleCloudWrite(k);
    if ((window as any).storage?.set) {
      await (window as any).storage.set(k, jsonStr);
    }
  } catch (e) {
    console.warn("Storage set error:", e);
  }
}

export async function sDel(k: string) {
  try {
    localStorage.removeItem(k);
    if (cloudEnabledFor(k)) scheduleCloudWrite(k);
    if ((window as any).storage?.delete) {
      await (window as any).storage.delete(k);
    }
  } catch (e) {
    console.warn("Storage del error:", e);
  }
}

// ==========================================
// STATISTICAL & REVENUE ANALYTICS HELPERS
// ==========================================

export function calcMean(numbers: number[]): number {
  if (!numbers || numbers.length === 0) return 0;
  const sum = numbers.reduce((acc, val) => acc + val, 0);
  return sum / numbers.length;
}

export function calcMedian(numbers: number[]): number {
  if (!numbers || numbers.length === 0) return 0;
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function calcStdDev(numbers: number[]): number {
  if (!numbers || numbers.length <= 1) return 0;
  const mean = calcMean(numbers);
  const variance = numbers.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / numbers.length;
  return Math.sqrt(variance);
}

/**
 * Calcule tous les indicateurs statistiques des recettes et des offres
 */
export function computeRevenueAnalytics(
  txs: Transaction[],
  offers: OfferProduct[],
  selectedMonth?: string
): RevenueStatistics {
  // Filtrer les recettes réelles (montant > 0, excluant les mouvements internes)
  const incomeTxs = txs.filter((t) => {
    if (t.amount <= 0) return false;
    const cat = (t.category || "").toLowerCase();
    if (cat.includes("mouvement") || cat.includes("financement") || cat.includes("trésorerie")) return false;
    if (selectedMonth && selectedMonth !== "all" && !t.date.startsWith(selectedMonth)) return false;
    return true;
  });

  const totalRevenue = incomeTxs.reduce((sum, t) => sum + t.amount, 0);
  const prices = incomeTxs.map((t) => Math.abs(t.amount));
  const salesCount = incomeTxs.reduce((count, t) => count + (t.quantity || 1), 0);

  // Regroupement par mois pour écart-type mensuel
  const monthlyRevenueMap: Record<string, number> = {};
  txs.forEach((t) => {
    if (t.amount > 0) {
      const cat = (t.category || "").toLowerCase();
      if (!cat.includes("mouvement") && !cat.includes("financement")) {
        const m = t.date.substring(0, 7);
        monthlyRevenueMap[m] = (monthlyRevenueMap[m] || 0) + t.amount;
      }
    }
  });
  const monthlyValues = Object.values(monthlyRevenueMap);
  const monthlyAvgRevenue = calcMean(monthlyValues);
  const monthlyRevenueStdDev = calcStdDev(monthlyValues);

  // Prix unitaire moyen, médian, min, max
  const avgBasket = prices.length > 0 ? totalRevenue / (salesCount || 1) : 0;
  const medianPrice = calcMedian(prices);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
  const priceStdDev = calcStdDev(prices);
  const priceVarianceCoeff = avgBasket > 0 ? (priceStdDev / avgBasket) * 100 : 0;

  // Stabilité du CA (si coefficient de variation mensuel < 25% -> stable)
  const monthlyCV = monthlyAvgRevenue > 0 ? (monthlyRevenueStdDev / monthlyAvgRevenue) * 100 : 0;
  const revenueStability: "stables" | "variables" = monthlyCV <= 28 ? "stables" : "variables";

  // Homogénéité des prix (si coefficient de variation des prix < 40% -> homogènes)
  const priceHomogeneity: "homogenes" | "tres_disperses" = priceVarianceCoeff <= 45 ? "homogenes" : "tres_disperses";

  // Abonnements
  let activeSubs = 0;
  let newSubs = 0;
  let renewedSubs = 0;
  let cancelledSubs = 0;
  offers.forEach((o) => {
    activeSubs += o.activeSubs || 0;
    newSubs += o.newSubs || 0;
    renewedSubs += o.renewedSubs || 0;
    cancelledSubs += o.cancelledSubs || 0;
  });
  const subscriptionsCount = activeSubs || incomeTxs.filter((t) => t.saleType === "abonnement").length;

  // Tendance mensuelle
  const sortedMonths = Object.keys(monthlyRevenueMap).sort();
  let trend: "en_hausse" | "stable" | "en_baisse" = "stable";
  let trendPct = 0;
  if (sortedMonths.length >= 2) {
    const lastM = sortedMonths[sortedMonths.length - 1];
    const prevM = sortedMonths[sortedMonths.length - 2];
    const valLast = monthlyRevenueMap[lastM] || 0;
    const valPrev = monthlyRevenueMap[prevM] || 0;
    if (valPrev > 0) {
      trendPct = ((valLast - valPrev) / valPrev) * 100;
      if (trendPct > 3) trend = "en_hausse";
      else if (trendPct < -3) trend = "en_baisse";
      else trend = "stable";
    }
  }

  return {
    totalRevenue,
    monthlyAvgRevenue,
    salesCount,
    subscriptionsCount,
    activeSubs,
    newSubs,
    renewedSubs,
    cancelledSubs,
    avgBasket,
    medianPrice,
    minPrice,
    maxPrice,
    priceStdDev,
    priceVarianceCoeff,
    monthlyRevenueStdDev,
    revenueStability,
    priceHomogeneity,
    trend,
    trendPct,
  };
}

/**
 * Détection intelligente de l'offre et du type de vente depuis le libellé et le montant
 */
export function detectOfferFromLabel(
  label: string,
  amount: number,
  offers: OfferProduct[]
): {
  offer?: OfferProduct;
  saleType: import("./types").SaleType;
  confidence: number;
  reason?: string;
} {
  const clean = (label || "").toLowerCase();

  // 1. Détection prioritaire par nom d'offre existante
  for (const offer of offers) {
    const oName = offer.name.toLowerCase();
    const keywords = oName
      .replace(/[^\w\sÀ-ÿ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4);

    if (clean.includes(oName) || keywords.filter((k) => clean.includes(k)).length >= 2) {
      return {
        offer,
        saleType: offer.saleType,
        confidence: 90,
        reason: `Correspondance avec l'offre "${offer.name}"`,
      };
    }

    // Détection par montant exact si l'offre a un prix par défaut
    if (offer.defaultPrice && Math.abs(offer.defaultPrice - Math.abs(amount)) < 0.05) {
      if (keywords.some((k) => clean.includes(k))) {
        return {
          offer,
          saleType: offer.saleType,
          confidence: 85,
          reason: `Montant exact (${offer.defaultPrice} €) et mots-clés associés`,
        };
      }
    }
  }

  // 2. Détection du type de vente générique
  if (clean.includes("abonnement") || clean.includes("mensuel") || clean.includes("sepa") || clean.includes("sdd") || clean.includes("cotisation")) {
    const subOffer = offers.find((o) => o.saleType === "abonnement" && o.active);
    return {
      offer: subOffer,
      saleType: "abonnement",
      confidence: 75,
      reason: "Prélèvement récurrent ou abonnement détecté",
    };
  }

  if (clean.includes("coaching") || clean.includes("cours") || clean.includes("seance") || clean.includes("séance") || clean.includes("pass")) {
    const coachingOffer = offers.find((o) => o.name.toLowerCase().includes("coaching") || o.name.toLowerCase().includes("pass"));
    return {
      offer: coachingOffer,
      saleType: "ponctuelle",
      confidence: 70,
      reason: "Prestation sportive ou coaching détecté",
    };
  }

  if (clean.includes("remboursement") || clean.includes("avoir") || clean.includes("restitution")) {
    return {
      saleType: "remboursement",
      confidence: 80,
      reason: "Remboursement ou avoir détecté",
    };
  }

  if (clean.includes("licence") || clean.includes("adhesion") || clean.includes("adhésion") || clean.includes("renouvellement")) {
    const licenceOffer = offers.find((o) => o.saleType === "renouvellement" || o.name.toLowerCase().includes("licence"));
    return {
      offer: licenceOffer,
      saleType: "renouvellement",
      confidence: 75,
      reason: "Adhésion ou renouvellement annuel détecté",
    };
  }

  return {
    saleType: "ponctuelle",
    confidence: 40,
  };
}
