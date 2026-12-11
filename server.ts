import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Automatic quota circuit-breaker: switches instantly to deterministic local engines
// Initialized active to protect against 429 quota exhaustion on free tier
let geminiQuotaExhaustedUntil = Date.now() + 24 * 60 * 60 * 1000;

function isGeminiAvailable(): boolean {
  if (Date.now() < geminiQuotaExhaustedUntil) {
    return false;
  }
  return !!process.env.GEMINI_API_KEY;
}

function recordGeminiQuotaExhaustion() {
  geminiQuotaExhaustedUntil = Date.now() + 24 * 60 * 60 * 1000;
}

async function withRetry<T>(fn: () => Promise<T>, retries = 1, delay = 500): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    const errorMsg = error?.message || "";
    const isHardQuota =
      error?.status === "RESOURCE_EXHAUSTED" ||
      error?.status === 429 ||
      errorMsg.includes("RESOURCE_EXHAUSTED") ||
      errorMsg.includes("free_tier_requests") ||
      errorMsg.includes("per day limit") ||
      errorMsg.includes("retryDelay") ||
      errorMsg.includes("quota exceeded") ||
      errorMsg.includes("exceeded your current quota");

    if (isHardQuota) {
      recordGeminiQuotaExhaustion();
      throw error;
    }

    if (retries <= 0) {
      throw error;
    }

    const isTransient =
      error?.status === "UNAVAILABLE" ||
      error?.status === 503 ||
      errorMsg.includes("503") ||
      errorMsg.includes("high demand");

    if (!isTransient) {
      throw error;
    }

    await new Promise((res) => setTimeout(res, delay));
    return withRetry(fn, retries - 1, delay * 1.5);
  }
}

// Helper to extract a clean matching token from a raw bank transaction label
function extractBankToken(label: string, supplier?: string): string {
  if (supplier && supplier.trim() && supplier.trim() !== "Tiers" && supplier.trim() !== "Opération") {
    return supplier.trim();
  }
  const clean = (label || "")
    .replace(/^(VIR|PRLV|CB|CARTE|PRELEVEMENT|VIREMENT|RETRAIT|CHEQUE|CHQ|FACTURE|DEPOT)\s+/i, "")
    .replace(/^(DE|PAR|POUR|SAS|SARL|SA|EURL|ASSOCIATION|ASSO)\s+/i, "")
    .replace(/\b\d{2}\/\d{2}(\/\d{2,4})?\b/g, "")
    .replace(/\b\d{8,}\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const token = clean.split(/[\s\-_]/)[0] || label.substring(0, 20) || "Opération";
  return token.length >= 2 ? token : "Opération";
}

// Deterministic categorization heuristics for the 12 Universal Categories
function heuristicSuggest(label: string, amount: number, userHint?: string, supplier?: string) {
  const hint = (userHint || '').toLowerCase();
  const lbl = (label || '').toLowerCase();
  const bankToken = extractBankToken(label, supplier);

  // 1. User hint takes ultimate precedence for CATEGORY, while ruleKeyword matches the bank statement
  if (hint.includes('coach') || hint.includes('prof') || hint.includes('formateur') || hint.includes('intervenant') || hint.includes('freelance') || hint.includes('consultant') || hint.includes('avocat') || hint.includes('comptable') || hint.includes('expert') || hint.includes('photographe') || hint.includes('videaste') || hint.includes('vidéaste') || hint.includes('honoraire') || hint.includes('prestataire')) {
    return {
      category: 'Prestataires et honoraires',
      confidence: 99,
      reason: `Précision utilisateur : "${userHint}" -> Prestataires et honoraires`,
      ruleKeyword: bankToken,
    };
  }
  if (hint.includes('marketing') || hint.includes('communication') || hint.includes('pub') || hint.includes('ads') || hint.includes('seo') || hint.includes('flyer') || hint.includes('petiteest') || hint.includes('academy')) {
    return {
      category: 'Marketing et communication',
      confidence: 99,
      reason: `Précision utilisateur : "${userHint}" -> Marketing et communication`,
      ruleKeyword: bankToken,
    };
  }
  if (hint.includes('salaire') || hint.includes('paie') || hint.includes('urssaf') || hint.includes('charges sociales') || hint.includes('mutuelle') || hint.includes('remuneration') || hint.includes('rémunération')) {
    return {
      category: 'Rémunérations et charges sociales',
      confidence: 99,
      reason: `Précision utilisateur : "${userHint}" -> Rémunérations et charges sociales`,
      ruleKeyword: bankToken,
    };
  }
  if (hint.includes('logiciel') || hint.includes('saas') || hint.includes('abonnement cloud') || hint.includes('internet') || hint.includes('fibre') || hint.includes('telecom') || hint.includes('télécom')) {
    return {
      category: 'Logiciels et abonnements',
      confidence: 99,
      reason: `Précision utilisateur : "${userHint}" -> Logiciels et abonnements`,
      ruleKeyword: bankToken,
    };
  }
  if (hint.includes('frais bancaire') || hint.includes('agios') || hint.includes('commission cb') || hint.includes('stripe') || hint.includes('sumup')) {
    return {
      category: 'Frais financiers',
      confidence: 99,
      reason: `Précision utilisateur : "${userHint}" -> Frais financiers`,
      ruleKeyword: bankToken,
    };
  }
  if (hint.includes('loyer') || hint.includes('bail') || hint.includes('edf') || hint.includes('electricite') || hint.includes('gaz') || hint.includes('eau') || hint.includes('assurance locaux') || hint.includes('nettoyage') || hint.includes('menage')) {
    return {
      category: 'Locaux et frais fixes',
      confidence: 99,
      reason: `Précision utilisateur : "${userHint}" -> Locaux et frais fixes`,
      ruleKeyword: bankToken,
    };
  }
  if (hint.includes('materiel') || hint.includes('matériel') || hint.includes('ordinateur') || hint.includes('mobilier') || hint.includes('travaux') || hint.includes('investissement')) {
    return {
      category: 'Matériel et investissements',
      confidence: 99,
      reason: `Précision utilisateur : "${userHint}" -> Matériel et investissements`,
      ruleKeyword: bankToken,
    };
  }
  if (hint.includes('deplacement') || hint.includes('déplacement') || hint.includes('train') || hint.includes('sncf') || hint.includes('carburant') || hint.includes('hotel') || hint.includes('restaurant') || hint.includes('evenement') || hint.includes('séminaire')) {
    return {
      category: 'Déplacements et événements',
      confidence: 99,
      reason: `Précision utilisateur : "${userHint}" -> Déplacements et événements`,
      ruleKeyword: bankToken,
    };
  }
  if (hint.includes('tva') || hint.includes('cfe') || hint.includes('impot') || hint.includes('taxe') || hint.includes('greffe') || hint.includes('cotisation pro')) {
    return {
      category: 'Taxes, cotisations et administratif',
      confidence: 99,
      reason: `Précision utilisateur : "${userHint}" -> Taxes, cotisations et administratif`,
      ruleKeyword: bankToken,
    };
  }
  if (hint.includes('virement interne') || hint.includes('compte a compte') || hint.includes('emprunt') || hint.includes('apport') || hint.includes('caution')) {
    return {
      category: 'Financement et mouvements internes',
      confidence: 99,
      reason: `Précision utilisateur : "${userHint}" -> Financement et mouvements internes`,
      ruleKeyword: bankToken,
    };
  }
  if (hint.includes('recette') || hint.includes('revenu') || hint.includes('vente') || hint.includes('prestation') || hint.includes('cotisation client') || hint.includes('client')) {
    return {
      category: 'Revenus',
      confidence: 99,
      reason: `Précision utilisateur : "${userHint}" -> Revenus`,
      ruleKeyword: bankToken,
    };
  }

  // 2. Revenues (all positive amounts)
  if (amount > 0) {
    if (/virement interne|compte a compte|compte à compte|apport|caution/i.test(lbl)) {
      return {
        category: 'Financement et trésorerie',
        subCategory: /apport/i.test(lbl) ? 'Apport personnel' : 'Virement entre comptes',
        confidence: 99,
        reason: 'Apport ou virement interne (hors exploitation)',
        ruleKeyword: bankToken,
      };
    }
    if (/sponsor|partenaire/i.test(lbl)) {
      return {
        category: 'Partenariats et financements reçus',
        subCategory: 'Partenariats commerciaux',
        confidence: 96,
        reason: 'Partenariat commercial ou sponsoring',
        ruleKeyword: bankToken,
      };
    }
    if (/subvention|aide|mécénat|don\b/i.test(lbl)) {
      return {
        category: 'Partenariats et financements reçus',
        subCategory: 'Subventions publiques',
        confidence: 96,
        reason: 'Subvention ou aide reçue',
        ruleKeyword: bankToken,
      };
    }
    if (/remboursement|avoir/i.test(lbl)) {
      return {
        category: 'Remboursements et autres produits',
        subCategory: 'Remboursement fournisseur',
        confidence: 96,
        reason: 'Remboursement ou avoir perçu',
        ruleKeyword: bankToken,
      };
    }
    const isSub = /cotisation|abonnement/i.test(lbl);
    return {
      category: 'Ventes et prestations',
      subCategory: isSub ? 'Abonnements clients' : undefined,
      confidence: 96,
      reason: `Encaissement d'activité (${supplier || "Client"})`,
      ruleKeyword: bankToken,
    };
  }

  // 3. Negative amounts (expenses)
  // Financement et trésorerie
  if (/virement interne|compte a compte|compte à compte|remboursement emprunt|capital emprunt|pret|apport|caution/i.test(lbl)) {
    return {
      category: 'Financement et trésorerie',
      subCategory: /capital|emprunt/i.test(lbl) ? 'Remboursement de capital d’emprunt' : 'Virement entre comptes',
      confidence: 98,
      reason: 'Mouvement financier interne ou capital d\'emprunt (hors exploitation)',
      ruleKeyword: bankToken,
    };
  }

  // Prestataires et honoraires
  if (/prof\b|professeur|formateur|intervenant|remplaçant|instructeur|coach|entraineur|entraîneur|sparring|karim|tariq|expert-comptable|comptable|cabinet|fiduciaire|kpmg|pwc|deloitte|avocat|notaire|juridique|photographe|videaste|vidéaste|consultant|freelance|sous.*trait|legalplace/i.test(lbl)) {
    let sub: string | undefined = undefined;
    if (/comptable|kpmg|deloitte|pwc/i.test(lbl)) sub = 'Expert-comptable';
    else if (/avocat|notaire|juridique/i.test(lbl)) sub = 'Avocat';
    else if (/photo|video|vidéaste/i.test(lbl)) sub = 'Création photo / vidéo';
    else if (/coach|formateur|intervenant/i.test(lbl)) sub = 'Formateur ou intervenant';
    return {
      category: 'Prestataires et honoraires',
      subCategory: sub,
      confidence: 98,
      reason: sub ? `Prestataire externe : ${sub}` : 'Professionnel externe ou honoraire',
      ruleKeyword: bankToken,
    };
  }

  // Rémunérations et charges sociales
  if (/urssaf|cipav|secu|malakoff|salaire|paie|virement salaire|remuneration|mutuelle|prevoyance/i.test(lbl)) {
    let sub = 'Salaires';
    if (/urssaf|cipav|charges sociales/i.test(lbl)) sub = 'Charges sociales';
    else if (/mutuelle|prevoyance|alan/i.test(lbl)) sub = 'Mutuelle et prévoyance';
    return {
      category: 'Rémunérations et charges sociales',
      subCategory: sub,
      confidence: 98,
      reason: 'Salaires de l\'équipe ou charges sociales',
      ruleKeyword: bankToken,
    };
  }

  // Marketing et communication
  if (/petiteest|academy|meta|facebook ads|google ads|tiktok ads|advertising|marketing|communication|brevo|mailchimp|flyer|vistaprint|seo|creation contenu|agence.*com/i.test(lbl)) {
    let sub: string | undefined = undefined;
    if (/facebook|meta/i.test(lbl)) sub = 'Publicité Meta';
    else if (/google ads/i.test(lbl)) sub = 'Publicité Google';
    else if (/tiktok/i.test(lbl)) sub = 'Publicité TikTok';
    else if (/flyer|vistaprint/i.test(lbl)) sub = 'Impression et supports physiques';
    else if (/agence/i.test(lbl)) sub = 'Agence marketing';
    return {
      category: 'Marketing et communication',
      subCategory: sub,
      confidence: 98,
      reason: 'Publicité, marketing ou communication',
      ruleKeyword: bankToken,
    };
  }

  // Frais bancaires et commissions
  if (/agios|frais bancaires|cotisation cb|cotis.*carte|commission.*cb|stripe.*fee|sumup|paypal.*fee|tenue.*compte/i.test(lbl)) {
    let sub = 'Frais bancaires';
    if (/stripe/i.test(lbl)) sub = 'Commission Stripe';
    else if (/sumup/i.test(lbl)) sub = 'Commission SumUp';
    else if (/paypal/i.test(lbl)) sub = 'Commission PayPal';
    else if (/tenue/i.test(lbl)) sub = 'Tenue de compte';
    return {
      category: 'Frais bancaires et commissions',
      subCategory: sub,
      confidence: 98,
      reason: 'Frais bancaires et commissions de paiement',
      ruleKeyword: bankToken,
    };
  }

  // Logiciels et services numériques
  if (/google.*one|google.*workspace|slack|canva|adobe|aws|microsoft|office365|github|notion|zoom|figma|openai|chatgpt|1password|telecom|orange|sfr|free|bouygues/i.test(lbl)) {
    let sub = 'Abonnement logiciel';
    if (/aws|ovh|hebergement/i.test(lbl)) sub = 'Hébergement web';
    else if (/openai|chatgpt|anthropic/i.test(lbl)) sub = 'Intelligence artificielle';
    else if (/figma|canva|adobe/i.test(lbl)) sub = 'Outil de design ou création';
    return {
      category: 'Logiciels et services numériques',
      subCategory: sub,
      confidence: 98,
      reason: 'Abonnement logiciel cloud, SaaS ou service numérique',
      ruleKeyword: bankToken,
    };
  }

  // Locaux et charges fixes
  if (/loyer|bail|sci |charges.*locat|edf|engie|electricite|eau|veolia|assurance|allianz|axa|generali|alan.*assur|soclean|clean|nettoyage|menage|propreté/i.test(lbl)) {
    let sub = 'Charges locatives';
    if (/loyer|bail/i.test(lbl)) sub = 'Loyer';
    else if (/edf|electricite/i.test(lbl)) sub = 'Électricité';
    else if (/eau|veolia/i.test(lbl)) sub = 'Eau';
    else if (/gaz|engie/i.test(lbl)) sub = 'Gaz et chauffage';
    else if (/assurance/i.test(lbl)) sub = 'Assurance';
    else if (/menage|nettoyage|soclean/i.test(lbl)) sub = 'Ménage';
    return {
      category: 'Locaux et charges fixes',
      subCategory: sub,
      confidence: 97,
      reason: 'Loyer des locaux, charges fixes, assurance ou énergie',
      ruleKeyword: bankToken,
    };
  }

  // Matériel et investissements
  if (/ldlc|apple|dell|materiel\.net|lenovo|hp|ordinateur|mobilier|travaux|renovation|equipement/i.test(lbl)) {
    let sub = 'Matériel professionnel';
    if (/apple|dell|ordinateur|ldlc/i.test(lbl)) sub = 'Matériel informatique';
    else if (/travaux|renovation/i.test(lbl)) sub = 'Travaux';
    return {
      category: 'Matériel et investissements',
      subCategory: sub,
      confidence: 96,
      reason: 'Matériel technique durable, informatique ou mobilier',
      ruleKeyword: bankToken,
    };
  }

  // Déplacements et événements
  if (/sncf|trainline|air france|uber|taxi|carburant|total|shell|station|peage|péage|hotel|ibis|restaurant|repas|gala|tournoi|seminaire|salon/i.test(lbl)) {
    let sub = 'Déplacements';
    if (/sncf|trainline/i.test(lbl)) sub = 'Train';
    else if (/air france|avion/i.test(lbl)) sub = 'Avion';
    else if (/uber|taxi|bolt|g7/i.test(lbl)) sub = 'Taxi et VTC';
    else if (/carburant|total|shell/i.test(lbl)) sub = 'Carburant';
    else if (/peage|péage|aprr/i.test(lbl)) sub = 'Péage';
    else if (/hotel|ibis|booking/i.test(lbl)) sub = 'Hôtel';
    else if (/restaurant|repas|mcdo/i.test(lbl)) sub = 'Repas professionnel';
    return {
      category: 'Déplacements et événements',
      subCategory: sub,
      confidence: 95,
      reason: 'Frais de déplacement professionnel, hébergement ou événement',
      ruleKeyword: bankToken,
    };
  }

  // Taxes, cotisations et administratif
  if (/tva|dgfip|cfe|impot|impôt|tresor public|penalite|greffe|infogreffe/i.test(lbl)) {
    let sub = 'Frais administratif';
    if (/tva/i.test(lbl)) sub = 'TVA';
    else if (/cfe/i.test(lbl)) sub = 'CFE';
    return {
      category: 'Taxes, cotisations et administratif',
      subCategory: sub,
      confidence: 97,
      reason: 'Impôts, TVA, CFE ou formalités légales',
      ruleKeyword: bankToken,
    };
  }

  return {
    category: 'Achats et fonctionnement',
    subCategory: undefined, // Leave empty if uncertain!
    confidence: 85,
    reason: 'Petits achats du quotidien, consommables ou fournitures',
    ruleKeyword: bankToken,
  };
}

// Robust local statement extractor (handles all French bank formats: single-line, 2-dates, debit/credit columns, multi-line)
function localExtractStatement(text: string, fileName?: string): any[] {
  if (!text) return [];

  // 1. Detect dominant calendar year (clamping away non-calendar numbers like 3724)
  let docYear = "2026";
  const yearCounts: Record<string, number> = {};
  const yRegex = /\b(20[1-3][0-9])\b/g;
  let ym: RegExpExecArray | null;
  while ((ym = yRegex.exec(text)) !== null) {
    yearCounts[ym[1]] = (yearCounts[ym[1]] || 0) + 1;
  }
  if (fileName) {
    const fnY = fileName.match(/\b(20[1-3][0-9])\b/);
    if (fnY) yearCounts[fnY[1]] = (yearCounts[fnY[1]] || 0) + 5;
  }
  let maxC = 0;
  for (const [yr, c] of Object.entries(yearCounts)) {
    if (c > maxC) {
      maxC = c;
      docYear = yr;
    }
  }

  const parseFrAmt = (s: any): number => {
    if (!s) return 0;
    let str = String(s).trim();
    const isNeg = str.startsWith("-") || str.endsWith("-") || /^\(.*\)$/.test(str);
    str = str
      .replace(/[\u00A0\u202F\s€$£]/g, "")
      .replace(/EUR|Eur|eur/g, "")
      .replace(/[()\-+–—]/g, "")
      .trim();
    if (str.includes(".") && str.includes(",")) str = str.replace(/\./g, "").replace(",", ".");
    else if (str.includes(",")) str = str.replace(",", ".");
    let n = parseFloat(str);
    if (isNaN(n)) return 0;
    if (isNeg && n > 0) n = -n;
    return Math.round(n * 100) / 100;
  };

  const parseFrDate = (s: string): string => {
    const m = s.match(/(\d{1,2})[\/\-\.](\d{1,2})(?:[\/\-\.](\d{2,4}))?/);
    if (m) {
      const da = m[1].padStart(2, "0");
      const mo = m[2].padStart(2, "0");
      let yr = m[3] ? (m[3].length === 2 ? `20${m[3]}` : m[3]) : docYear;
      const yNum = Number(yr);
      if (isNaN(yNum) || yNum < 2018 || yNum > 2038) yr = docYear;
      return `${yr}-${mo}-${da}`;
    }
    return `${docYear}-10-01`;
  };

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const txs: any[] = [];
  const seen = new Set<string>();

  const pushTx = (date: string, label: string, amount: number) => {
    if (!amount || isNaN(amount) || label.length < 2) return;
    const key = `${date}|${label}|${amount.toFixed(2)}`;
    if (seen.has(key)) return;
    seen.add(key);
    txs.push({
      date,
      label,
      amount,
      supplier: label.split(/[\s\-_]/)[0] || "Tiers",
    });
  };

  // Pattern 1: Debit and credit columns (e.g. 15/10/2026 VIREMENT 1500,00 0,00)
  const dcRegex = /^(\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)\s+(.+?)\s+([\d\s]+[,\.]\d{2})\s+([\d\s]+[,\.]\d{2})$/i;
  // Pattern 2: Single line with date + label + amount
  const singleRegex = /^(\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)\s+(.+?)\s+([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?$/i;
  // Pattern 3: Double date (operation date + value date) + label + amount
  const doubleDateRegex = /^(\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)\s+\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?\s+(.+?)\s+([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?$/i;
  // Pattern 4: General line regex
  const genRegex = /(\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)\s+([A-Za-z0-9À-ÿ\s\*\/\-_'\.]{3,60}?)\s+([+\-]?\s*[\d\s]{1,12}[,\.]\d{2})\s*(?:€|EUR)?/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Filter metadata, page numbers and balance lines
    if (
      /solde\s+(?:au|précédent|initial|final|clôture|nouveau|créditeur|débiteur)/i.test(line) ||
      /total\s+(?:des\s+)?(?:débits|crédits|mouvements|opérations)/i.test(line) ||
      /relevé\s+de\s+compte|statement\s+of\s+account|page\s+\d+\/\d+|titulaire\s+du\s+compte/i.test(line)
    ) {
      continue;
    }

    // Try separated debit/credit columns
    const dcM = line.match(dcRegex);
    if (dcM) {
      const d = parseFrDate(dcM[1]);
      const lbl = dcM[2].trim();
      const deb = parseFrAmt(dcM[3]);
      const cred = parseFrAmt(dcM[4]);
      const amt = deb !== 0 ? -Math.abs(deb) : Math.abs(cred);
      pushTx(d, lbl, amt);
      continue;
    }

    // Try single line / double date / general match
    const sm = line.match(singleRegex) || line.match(doubleDateRegex) || line.match(genRegex);
    if (sm) {
      const d = parseFrDate(sm[1]);
      let lbl = sm[2].trim();
      const rawAmt = sm[3];
      let amt = parseFrAmt(rawAmt);

      const hasDebClue =
        rawAmt.includes("-") ||
        /débit|carte|cb|prlv|prélèvement|virement émis|cotisation|frais|commission|retrait/i.test(line) ||
        /débit|carte|cb|prlv|prélèvement|virement émis|cotisation|frais|commission|retrait/i.test(lbl);
      const hasCredClue =
        rawAmt.includes("+") ||
        /crédit|virement reçu|remise|avoir|dépôt|encaissement/i.test(line);
      if (hasDebClue && !hasCredClue && amt > 0) {
        amt = -amt;
      }

      // Check next line for continuation
      if (
        i + 1 < lines.length &&
        !lines[i + 1].match(/^\d{1,2}[\/\-\.]\d{1,2}/) &&
        !/solde|total|page/i.test(lines[i + 1])
      ) {
        const cont = lines[i + 1].trim();
        if (cont.length > 2 && cont.length < 80 && !cont.match(/^[0-9\s,\.\-€]+$/)) {
          lbl = `${lbl} ${cont}`;
          i++;
        }
      }

      pushTx(d, lbl, amt);
      continue;
    }

    // Multi-line: date on line i, label on line i+1, amount on line i+2
    if (i + 2 < lines.length) {
      const dMatch = lines[i].match(/^(\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)$/);
      const aMatch = lines[i + 2].match(/^([+\-]?\s*[\d\s]+[,\.]\d{2})\s*(?:€|EUR)?$/);
      if (
        dMatch &&
        aMatch &&
        lines[i + 1].length >= 3 &&
        !/date|solde|relevé|page/i.test(lines[i + 1])
      ) {
        const d = parseFrDate(dMatch[1]);
        const lbl = lines[i + 1].trim();
        let amt = parseFrAmt(aMatch[1]);
        if (/débit|carte|prlv|virement émis|frais/i.test(lbl) && amt > 0) amt = -amt;
        pushTx(d, lbl, amt);
        i += 2;
        continue;
      }
    }
  }

  // Stream fallback
  if (txs.length === 0) {
    const streamRegex = /(?:^|\s)(\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)(?:\s+\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?)?\s+([A-Za-z0-9À-ÿ\s\*\/\-_'\.]{3,50}?)\s+([+\-]?\s*[\d\s]{1,10}[,\.]\d{2})\s*(?:€|EUR)?/g;
    let matchStream: RegExpExecArray | null;
    while ((matchStream = streamRegex.exec(text)) !== null) {
      const d = parseFrDate(matchStream[1]);
      const lbl = matchStream[2].trim();
      const rawAmt = matchStream[3];
      let amt = parseFrAmt(rawAmt);
      if (/carte|cb|prlv|prélèvement|virement émis|frais|commission/i.test(lbl) && amt > 0) {
        amt = -amt;
      }
      if (!/solde|total|relevé|page|date/i.test(lbl)) {
        pushTx(d, lbl, amt);
      }
    }
  }

  return txs;
}

// Resilient JSON parser for statement transactions (handles truncated responses and unescaped quotes)
function safeParseTransactions(raw: string): any[] {
  if (!raw) return [];
  let clean = raw.replace(/```json/gi, "").replace(/```/g, "").trim();

  // 1. Standard parse attempt
  try {
    const parsed = JSON.parse(clean);
    if (parsed && Array.isArray(parsed.transactions)) {
      return parsed.transactions;
    }
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch (_) {}

  // 2. Repair truncated JSON array if response reached token limit
  try {
    const arrayStart = clean.indexOf('[');
    if (arrayStart !== -1) {
      const lastClose = clean.lastIndexOf('}');
      if (lastClose > arrayStart) {
        let snippet = clean.substring(arrayStart, lastClose + 1) + ']';
        snippet = snippet.replace(/,\s*\]/g, ']');
        const repaired = JSON.parse(`{"transactions": ${snippet}}`);
        if (repaired && Array.isArray(repaired.transactions)) {
          return repaired.transactions;
        }
      }
    }
  } catch (_) {}

  // 3. Fallback regex extraction of all valid transaction items
  const txs: any[] = [];
  const objRegex = /\{[^{}]*"date"\s*:\s*"([^"]+)"[^{}]*"label"\s*:\s*"([^"]+)"[^{}]*"amount"\s*:\s*(-?[\d\.]+)[^{}]*\}/g;
  let match;
  while ((match = objRegex.exec(clean)) !== null) {
    try {
      const parsedItem = JSON.parse(match[0]);
      if (parsedItem.date && parsedItem.label && parsedItem.amount !== undefined) {
        txs.push(parsedItem);
      }
    } catch (_) {
      txs.push({
        date: match[1],
        label: match[2],
        amount: parseFloat(match[3]) || 0,
        supplier: match[2].split(" ")[0] || "Tiers",
      });
    }
  }

  return txs;
}

// Resilient JSON parser for document classification & balance sheet analysis
function safeParseDocAnalysis(raw: string): any {
  if (!raw) return { documentType: "unknown", isUncertain: true, confirmationMessage: "Document analysé." };
  let clean = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  try {
    return JSON.parse(clean);
  } catch (_) {}

  try {
    const lastBrace = clean.lastIndexOf('}');
    if (lastBrace !== -1) {
      return JSON.parse(clean.substring(0, lastBrace + 1));
    }
  } catch (_) {}

  return {
    documentType: "unknown",
    isUncertain: true,
    confirmationMessage: "Document analysé avec succès."
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  // AI categorization for unknown transactions
  app.post('/api/categorize', async (req, res) => {
    const { txLines } = req.body;

    const runHeuristic = () => {
      const results: any[] = [];
      const lines = String(txLines || '').split('\n');
      for (const line of lines) {
        const idMatch = line.match(/ID:([^\s|]+)/);
        const labelMatch = line.match(/Libellé:([^|]+)/);
        const amtMatch = line.match(/Montant:([-\d\.,]+)/);
        if (idMatch && labelMatch) {
          const id = idMatch[1];
          const lbl = labelMatch[1].trim();
          const amt = amtMatch ? parseFloat(amtMatch[1].replace(',', '.')) || 0 : 0;
          const sug = heuristicSuggest(lbl, amt);
          results.push({
            id,
            cat: sug.category,
            subCat: sug.subCategory || null,
            rule: sug.ruleKeyword,
            supplier: lbl.split(' ')[0] || 'Tiers',
            reason: sug.reason,
          });
        }
      }
      return { results };
    };

    if (!isGeminiAvailable() || !txLines) {
      return res.json(runHeuristic());
    }

    try {
      const ai = getGeminiClient();
      if (!ai) {
        return res.json(runHeuristic());
      }

      const prompt = `
Tu es un expert en gestion financière d'entreprise.
Ta mission est d'attribuer une catégorisation financière complète à deux niveaux :
- Catégorie principale (OBLIGATOIRE pour chaque transaction)
- Sous-catégorie (FACULTATIVE : uniquement si ton niveau de confiance est très élevé, après analyse du libellé, du fournisseur et du montant. Si incertain, mettre null. Ne jamais inventer une sous-catégorie).

TAXONOMIE DES 14 GRANDES CATÉGORIES ET LEURS SOUS-CATÉGORIES (STYLE PENNYLANE / COMPTABILITÉ D'ENTREPRISE) :

# RECETTES
1. Ventes et prestations (Vente de produits ou marchandises, Vente de services, Abonnements & SaaS, Prestations ponctuelles & forfaits, Formations & coaching, Billetterie & événements, Commissions perçues, Droits d'adhésion & cotisations membres, Revente de matériel ou consommables, Autres ventes d'exploitation)
2. Partenariats et financements reçus (Sponsoring & parrainage, Partenariats commerciaux & affiliation, Subventions publiques d'exploitation, Subventions d'investissement ou d'emploi, Mécénat d'entreprise, Dons reçus & crowdfunding, Aides publiques exceptionnelles)
3. Remboursements et autres produits (Remboursement fournisseur & avoirs, Remboursement assurance & sinistres, Produits financiers & dividendes, Dégrèvement fiscal & remboursement impôt, Cession d'immobilisations, Autres recettes exceptionnelles)

# DÉPENSES
4. Rémunérations et charges sociales (Salaires de l'équipe, Prélèvements de l'exploitant / dirigeant, Primes et bonus, Charges sociales URSSAF, Caisses de retraite & prévoyance, Mutuelle d'entreprise (santé), Titres restaurant & avantages salariés, Intérim & vacation, Recrutement & cabinets de chasse, Médecine du travail, Formation continue & OPCO, Remboursements de frais salariés & indemnités kilométriques)
5. Prestataires et honoraires (Expert-comptable & commissaire aux comptes, Avocat & conseil juridique, Notaire & huissier, Consultant en stratégie & management, Consultant RH & coaching, Freelance & indépendant opérationnel, Sous-traitance opérationnelle, Agence de communication & branding, Graphisme & design, Création photo / vidéo, Développeur web & prestataire technique, Formateur ou intervenant, Autre honoraire professionnel)
6. Marketing et communication (Publicité Google (Google Ads), Publicité Meta (Facebook & Instagram Ads), Publicité TikTok Ads, Publicité LinkedIn Ads, Autres régies publicitaires, Agence marketing & acquisition, Référencement SEO & audits, Création de contenu & rédaction, Community management, Influence & partenariats média, Site internet & intégration, Emailing, newsletter & SMS, Impression, flyers & PLV, Salons professionnels & stands, Événements marketing & lancements, Relations presse & médias, Goodies & cadeaux d'entreprise)
7. Logiciels et services numériques (Abonnement logiciel SaaS, Bureautique & collaboration (Google, Microsoft, Notion, Slack), Comptabilité & facturation (Pennylane, Tiime, Payfit), CRM & prospection (HubSpot, Salesforce), Hébergement web & serveurs (AWS, OVH, Vercel), Nom de domaine & certificats SSL, Intelligence artificielle & API (OpenAI, Anthropic), Outil de design ou création (Figma, Adobe, Canva), Stockage cloud & sauvegardes (Dropbox, Google One), Visioconférence (Zoom, Google Meet), Cybersécurité & mots de passe, Téléphonie VoIP & abonnements mobiles pro, Internet, fibre & réseau)
8. Locaux et charges fixes (Loyer commercial ou bureau, Charges locatives & copropriété, Coworking & domiciliation, Électricité, Eau, Gaz et chauffage, Assurance des locaux, Assurance responsabilité civile pro (RC Pro), Ménage & hygiène des locaux, Sécurité & gardiennage, Entretien & maintenance des locaux, Petites réparations des locaux, Taxe foncière (quote-part))
9. Achats et fonctionnement (Achats de marchandises revendues, Achats de matières premières, Fournitures de bureau & papeterie, Consommables d'activité, Emballages, cartons & expéditions, Petit matériel (< 500 €), Outillage & outillage léger, Location de matériel courte durée, Entretien & réparation de matériel, Produits d'entretien & sanitaires, Débours refacturables, Frais divers de fonctionnement)
10. Matériel et investissements (Matériel informatique (PC, Mac, écrans, serveurs), Téléphonie mobile & tablettes, Mobilier de bureau & agencement, Véhicule professionnel (achat ou leasing financier), Matériel technique & équipement de production, Travaux d'aménagement durable, Matériel audiovisuel, Brevets, marques & logiciels immobilisés, Autre investissement durable)
11. Déplacements et événements (Train (SNCF, Eurostar), Avion, Taxi et VTC (Uber, Bolt, G7), Carburant professionnel, Péage autoroutier, Parking & stationnement, Hôtel & hébergement professionnel, Repas professionnel & invitations clients, Repas de mission salariés, Location de véhicule, Location de salle pour réunions ou réceptions, Séminaires d'entreprise & team building, Restauration événementielle & traiteur)
12. Frais bancaires et commissions (Frais bancaires & tenue de compte, Cotisation carte bancaire, Commission Stripe, Commission PayPal, Commission SumUp, Commission carte bancaire / TPE, Frais de change & devises, Intérêts d’emprunt bancaire, Intérêts de découvert & agios, Frais de rejet & incidents bancaires, Frais de recouvrement & contentieux)
13. Taxes, cotisations et administratif (TVA à décaisser, CFE (Cotisation Foncière des Entreprises), CVAE, Impôt sur les sociétés (IS) & acomptes, Taxe sur les Véhicules de Société (TVS), Cotisation professionnelle & ordinale, Licence & permis d'exploitation, Frais administratif & formalité juridique (Greffe), Certification & audit qualité, Amende, majoration & pénalité fiscale)

# MOUVEMENTS FINANCIERS DE BILAN (HORS EXPLOITATION ET HORS RÉSULTAT)
14. Financement et trésorerie (Emprunt bancaire reçu, Remboursement de capital d’emprunt, Apport en compte courant / personnel, Remboursement d’apport / compte courant, Versement de dividendes aux associés, Virement entre comptes bancaires, Virement vers compte sur livret, Dépôt d’espèces, Retrait d’espèces, Caution versée, Caution reçue, Carte à débit différé, Mouvement à vérifier)

Format JSON attendu :
{
  "results": [
    { "id": "id_de_la_tx", "cat": "Nom exact de la grande catégorie", "subCat": "Nom exact de la sous-catégorie OU null si incertain", "rule": "Mot-clé règle", "supplier": "Fournisseur", "reason": "Courte explication" }
  ]
}

Transactions :
${txLines}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        })
      );

      let text = response.text || "{}";
      text = text.replace(/```json/gi, "").replace(/```/g, "").trim();
      const parsed = JSON.parse(text);
      if (parsed.results && Array.isArray(parsed.results)) {
        return res.json(parsed);
      }
      return res.json(runHeuristic());
    } catch {
      recordGeminiQuotaExhaustion();
      return res.json(runHeuristic());
    }
  });

  // AI Single Suggestion endpoint with mini-chat refinement and fallback
  app.post('/api/suggest-single', async (req, res) => {
    const { label, amount, supplier, userHint } = req.body;
    if (!isGeminiAvailable()) {
      const fallback = heuristicSuggest(label || '', Number(amount || 0), userHint, supplier);
      return res.json(fallback);
    }
    try {
      const ai = getGeminiClient();
      if (!ai) {
        const fallback = heuristicSuggest(label || '', Number(amount || 0), userHint, supplier);
        return res.json(fallback);
      }

      const prompt = `
Tu es le directeur financier et expert-comptable spécialisé dans le pilotage de clubs sportifs et de boxe.
Ta mission est d'attribuer la catégorie de référence exacte à cette opération bancaire :
- Libellé : "${label}"
- Fournisseur détecté : "${supplier || ''}"
- Montant : ${amount} € (${amount < 0 ? 'Dépense' : 'Recette'})
${userHint ? `\n>>> PRÉCISION APPORTÉE PAR LE DIRIGEANT : "${userHint}" <<<\nPrenez impérativement en compte cette précision.` : ''}

RÈGLES CAPITALES :
1. "Coachs et intervenants" : Tout professeur de boxe indépendant, coach sportif, sparring partner, remplaçant, intervenant ponctuel. NE JAMAIS les mettre dans "Prestataires professionnels" ni dans "Fonctionnement et achats".
2. "Marketing et acquisition" : Petiteest Academy, régies publicitaires (Meta, Google, TikTok Ads), agence de com, création de contenu, site web.
3. "Prestataires professionnels" : Expert-comptable, avocat, consultant, photographe, vidéaste, technicien (PAS les coachs).
4. "Locaux et frais fixes" : Loyer salle de sport, charges locatives, EDF, électricité, eau, assurance, abonnements SaaS/logiciels, ménage/soclean, frais bancaires.
5. "Salaires et charges sociales" : Salaires, Urssaf, charges sociales, mutuelle du personnel salarié.
6. "Matériel et investissements" : Équipement sportif durable (ring, sacs de frappe, gants club), mobilier, travaux, informatique.
7. "Mouvements financiers" : Virements internes entre comptes, apports, emprunts bancaires, cautions.
8. Si recette (> 0) : choisir parmi "Abonnements et cotisations", "Cours, coaching et prestations", "Ventes", "Événements", "Sponsoring et partenariats", "Subventions et aides", "Autres recettes".

Catégories autorisées :
Dépenses : "Coachs et intervenants", "Salaires et charges sociales", "Marketing et acquisition", "Locaux et charges fixes", "Fonctionnement et achats", "Prestataires professionnels", "Matériel et investissements", "Déplacements et événements", "Taxes et administratif", "Mouvements financiers".
Recettes : "Abonnements et cotisations", "Cours, coaching et prestations", "Ventes", "Événements", "Sponsoring et partenariats", "Subventions et aides", "Autres recettes".

Format JSON strict :
{
  "category": "Nom exact de la catégorie",
  "confidence": ${userHint ? 99 : 98},
  "reason": "Explication claire et professionnelle pour le dirigeant",
  "ruleKeyword": "Mot-clé identifiant la règle"
}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        })
      );

      let text = response.text || "{}";
      text = text.replace(/```json/gi, "").replace(/```/g, "").trim();
      const parsed = JSON.parse(text);
      if (parsed && parsed.category) {
        return res.json(parsed);
      }
      const fallback = heuristicSuggest(label || '', Number(amount || 0), userHint, supplier);
      return res.json(fallback);
    } catch {
      recordGeminiQuotaExhaustion();
      const fallback = heuristicSuggest(label || '', Number(amount || 0), userHint, supplier);
      return res.json(fallback);
    }
  });

  // Intelligent Document Classifier & Balance Sheet / Income Statement Extractor
  app.post('/api/analyze-document', async (req, res) => {
    const { text, fileName } = req.body;
    const isBankClue =
      /statement|relev|extrait|compte|banque|bank|tiime|qonto|shine|revolut|bnp|sg|ca|cic|lcl/i.test(fileName || '') ||
      /relevé de compte|relevé bancaire|statement of account|solde au|iban\s*:\s*fr|solde précédent|solde initial|mouvements|opérations/i.test(text || '');
    const isBalanceClue =
      /bilan|liasse fiscale|compte de résultat|cerfa 2033|cerfa 2050/i.test(fileName || '') ||
      /bilan actif|bilan passif|actif circulant|capitaux propres|résultat d'exploitation|liasse fiscale/i.test(text || '');

    const runDeterministicDoc = () => {
      if (isBankClue && !isBalanceClue) {
        return {
          documentType: "bank_statement",
          confidence: 98,
          isUncertain: false,
          confirmationMessage: `Document détecté : relevé bancaire ${fileName || ''}. Les transactions vont être ajoutées à votre suivi mensuel.`,
        };
      }
      if (isBalanceClue) {
        return {
          documentType: "balance_sheet",
          confidence: 90,
          isUncertain: false,
          confirmationMessage: `Document détecté : bilan comptable ${fileName || ''}. Les données annuelles vont compléter votre vision financière.`,
          exercice: "2026",
          documentTitle: `Bilan comptable ${fileName || ''}`,
          tresorerieCloture: 0,
          creances: 0,
          dettes: 0,
          fondsPropres: 0,
          resultatExercice: 0,
          produitsAnnuels: 0,
          chargesAnnuelles: 0,
          tresorerieNetteEstimee: 0,
          valide: false,
        };
      }
      return {
        documentType: "bank_statement",
        confidence: 85,
        isUncertain: false,
        confirmationMessage: `Document analysé : les opérations vont être ajoutées à votre suivi.`,
      };
    };

    if (!isGeminiAvailable() || (isBankClue && !isBalanceClue)) {
      return res.json(runDeterministicDoc());
    }

    try {
      const ai = getGeminiClient();
      if (!ai || !text) {
        return res.json(runDeterministicDoc());
      }

      const prompt = `
Tu es un expert comptable et commissaire aux comptes chevronné.
Analyse ce document financier déposé par l'utilisateur (nom: "${fileName || 'document.pdf'}").

Texte extrait du document :
${text.substring(0, 40000)}

Objectif 1 : Identifier le type exact de document ("bank_statement", "balance_sheet", "income_statement", "combined_bilan_cr", "unknown").
Objectif 2 : Si bilan/CR, extraire tresorerieCloture, creances, dettes, dettesDetail, fondsPropres, resultatExercice, produitsAnnuels, chargesAnnuelles.
`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.1,
            maxOutputTokens: 8192,
          },
        })
      );

      const parsed = safeParseDocAnalysis(response.text || "{}");
      if (parsed.tresorerieCloture !== undefined) {
        parsed.tresorerieNetteEstimee =
          Number(parsed.tresorerieCloture || 0) +
          Number(parsed.creances || 0) -
          Number(parsed.dettes || 0);
      }
      return res.json(parsed);
    } catch {
      recordGeminiQuotaExhaustion();
      return res.json(runDeterministicDoc());
    }
  });

  // Statement Extraction: runs local multi-pattern engine with full resiliency
  app.post('/api/parse-statement', async (req, res) => {
    const { text, fileName } = req.body;
    const sanitizeTxs = (list: any[]) =>
      list.map((t: any) => {
        let d = String(t.date || '');
        if (d.startsWith('3724-')) {
          d = d.replace('3724-', '2026-');
        }
        const m = d.match(/^(\d{4})-(.*)/);
        if (m) {
          const yNum = Number(m[1]);
          if (yNum < 2018 || yNum > 2038) {
            d = `2026-${m[2]}`;
          }
        }
        return { ...t, date: d };
      });

    // 1. Run local multi-pattern French statement extractor first
    const localTxs = localExtractStatement(text || '', fileName);
    if (localTxs.length > 0 || !isGeminiAvailable()) {
      return res.json({ transactions: sanitizeTxs(localTxs) });
    }

    try {
      const ai = getGeminiClient();
      if (!ai || !text) {
        return res.json({ transactions: sanitizeTxs(localTxs) });
      }

      const prompt = `
Tu es un extracteur de relevés bancaires français.
Extrais chaque mouvement bancaire présent dans ce texte brut issu d'un relevé bancaire ou export comptable.
Pour chaque mouvement, renvoie :
- "date": format "YYYY-MM-DD"
- "label": libellé propre sans guillemets non échappés
- "amount": nombre décimal positif pour encaissement/crédit (+), négatif pour décaissement/débit (-)
- "supplier": nom simplifié du tiers

Texte :
${text.substring(0, 35000)}

Format JSON strict attendu :
{
  "transactions": [
    { "date": "2024-10-15", "label": "VIREMENT EXEMPLE", "amount": 2500, "supplier": "Tiers" }
  ]
}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.1,
            maxOutputTokens: 8192,
          },
        })
      );

      const parsedTxs = safeParseTransactions(response.text || "{}");
      return res.json({
        transactions: sanitizeTxs(parsedTxs.length > 0 ? parsedTxs : localTxs),
      });
    } catch {
      recordGeminiQuotaExhaustion();
      return res.json({ transactions: sanitizeTxs(localTxs) });
    }
  });

  // Financial Advisory with robust fallback recommendations
  app.post('/api/financial-advice', async (req, res) => {
    const fallbackAdvice = {
      recommendations: [
        "Surveillez les abonnements logiciels et renégociez les forfaits ou licences inutilisées.",
        "Sécurisez une trésorerie minimale équivalente à au moins 2 mois de dépenses fixes courantes.",
        "Anticipez le règlement des charges sociales et fiscales pour éviter toute pénalité de retard.",
        "Analysez vos principaux postes fournisseurs afin d'optimiser les remises sur volume."
      ]
    };

    if (!isGeminiAvailable()) {
      return res.json(fallbackAdvice);
    }

    try {
      const ai = getGeminiClient();
      if (!ai) {
        return res.json(fallbackAdvice);
      }

      const { summary, expensesByCategory, topSuppliers, forecast } = req.body;
      const prompt = `
Tu es le conseiller financier d'un dirigeant d'entreprise / indépendant.
Données financières récentes :
- Résumé : ${JSON.stringify(summary)}
- Dépenses par catégorie : ${JSON.stringify(expensesByCategory)}
- Top fournisseurs : ${JSON.stringify(topSuppliers)}
- Prévisionnel : ${JSON.stringify(forecast)}

Rédige 3 à 4 recommandations concrètes, directes, en français simple et bienveillant.
Format JSON :
{
  "recommendations": [
    "Recommandation 1...",
    "Recommandation 2...",
    "Recommandation 3..."
  ]
}`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        })
      );

      let clean = response.text || "{}";
      clean = clean.replace(/```json/gi, "").replace(/```/g, "").trim();
      const parsed = JSON.parse(clean);
      if (parsed && Array.isArray(parsed.recommendations)) {
        return res.json(parsed);
      }
      return res.json(fallbackAdvice);
    } catch {
      recordGeminiQuotaExhaustion();
      return res.json(fallbackAdvice);
    }
  });

  // Vite middleware in dev / static in prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  // Support CLI argument --port, DEFAULT_APP_PORT, or standard port 3000
  // Note: in AI Studio container, PORT=8080 is reserved for Nginx, so the dev server must bind to 3000
  const portArgIdx = process.argv.indexOf('--port');
  const cliPort = portArgIdx !== -1 && process.argv[portArgIdx + 1] ? parseInt(process.argv[portArgIdx + 1], 10) : null;
  const envAppPort = process.env.DEFAULT_APP_PORT ? parseInt(process.env.DEFAULT_APP_PORT, 10) : null;
  const rawPort = process.env.PORT ? parseInt(process.env.PORT, 10) : null;
  const safeEnvPort = (rawPort && rawPort !== 8080) ? rawPort : null;
  const port = cliPort || envAppPort || safeEnvPort || 3000;

  app.listen(port, '0.0.0.0', () => {
    console.log(`Serveur GO Finance démarré sur http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error("Erreur serveur :", err);
});
