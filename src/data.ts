import {
  Category,
  Rule,
  CompanyProfile,
  CategoryGroup,
  ExpenseCategoryName,
  IncomeCategoryName,
  MainCategoryName,
  Structure,
  UserAccount,
  TeamMember,
  BankStatement,
  FecDocumentData,
  FecEntry,
  OfferProduct,
  SportigoPayment,
  SportigoConfig,
} from "./types";

export const DEFAULT_USER_ACCOUNT: UserAccount = {
  id: "usr_thomas",
  name: "Thomas",
  email: "thomas@natif-body.fr",
  createdAt: "2024-01-01",
};

export const DEFAULT_PASSWORD_THOMAS = "Gotenks6695!";

export const DEFAULT_STRUCTURES: Structure[] = [
  {
    id: "struct_natif_body",
    nom: "Natif Body",
    type: "societe",
    activite: "Club de sport, Boxe & Préparation physique",
    devise: "EUR",
    symboleDevise: "€",
    debutExercice: "01",
    soldeInitial: 28400,
    seuilCritique: 6000,
    alerteDepenseInhabituelle: 900,
    members: [
      { id: "m1", name: "Thomas", email: "thomas@natif-body.fr", role: "proprietaire", addedAt: "2024-01-15" },
      { id: "m2", name: "Claire Dupont", email: "claire@natif-body.fr", role: "administrateur", addedAt: "2024-03-10" },
      { id: "m3", name: "Cabinet Expertise & Compta", email: "cabinet@compta-idf.fr", role: "comptable", addedAt: "2024-04-01" },
    ],
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "struct_apex_studio",
    nom: "Apex Digital Studio",
    type: "societe",
    siren: "893 421 908",
    activite: "Studio Produit Web, Design & SaaS",
    devise: "EUR",
    symboleDevise: "€",
    debutExercice: "01",
    soldeInitial: 52400,
    seuilCritique: 12000,
    alerteDepenseInhabituelle: 1500,
    members: [
      { id: "m1", name: "Karim Natif", email: "bodynatif@gmail.com", role: "proprietaire", addedAt: "2024-01-15" },
      { id: "m4", name: "Lucas Moreau", email: "lucas@apexdigital.io", role: "administrateur", addedAt: "2024-02-01" },
      { id: "m5", name: "Cabinet KPMG", email: "expert@kpmg.fr", role: "comptable", addedAt: "2024-05-15" },
    ],
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "struct_natif_consulting",
    nom: "Natif Consulting",
    type: "independant",
    activite: "Direction financière & Conseil stratégique",
    devise: "EUR",
    symboleDevise: "€",
    debutExercice: "01",
    soldeInitial: 16800,
    seuilCritique: 3500,
    alerteDepenseInhabituelle: 800,
    members: [
      { id: "m1", name: "Karim Natif", email: "bodynatif@gmail.com", role: "proprietaire", addedAt: "2024-01-15" },
    ],
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
  },
];

export interface GroupConfig {
  name: CategoryGroup;
  color: string;
  dotColor: string;
  badgeBg: string;
  badgeText: string;
  description: string;
  examples: string[];
}

// CONFIGURATION DES SOUS-CATÉGORIES OFFICIELLES (NIVEAU 2) - STYLE PENNYLANE / COMPTABILITÉ D'ENTREPRISE
export const CATEGORY_SUBCATEGORIES_CONFIG: Record<string, string[]> = {
  // RECETTES
  "Ventes et prestations": [
    "Vente de produits ou marchandises",
    "Vente de services",
    "Abonnements & SaaS",
    "Prestations ponctuelles & forfaits",
    "Formations & coaching",
    "Billetterie & événements",
    "Commissions perçues",
    "Droits d'adhésion & cotisations membres",
    "Revente de matériel ou consommables",
    "Autres ventes d'exploitation",
  ],
  "Partenariats et financements reçus": [
    "Sponsoring & parrainage",
    "Partenariats commerciaux & affiliation",
    "Subventions publiques d'exploitation",
    "Subventions d'investissement ou d'emploi",
    "Mécénat d'entreprise",
    "Dons reçus & crowdfunding",
    "Aides publiques exceptionnelles",
  ],
  "Remboursements et autres produits": [
    "Remboursement fournisseur & avoirs",
    "Remboursement assurance & sinistres",
    "Produits financiers & dividendes",
    "Dégrèvement fiscal & remboursement impôt",
    "Cession d'immobilisations",
    "Autres recettes exceptionnelles",
  ],

  // DÉPENSES
  "Rémunérations et charges sociales": [
    "Salaires de l'équipe",
    "Prélèvements de l'exploitant / dirigeant",
    "Primes et bonus",
    "Charges sociales URSSAF",
    "Caisses de retraite & prévoyance",
    "Mutuelle d'entreprise (santé)",
    "Titres restaurant & avantages salariés",
    "Intérim & vacation",
    "Recrutement & cabinets de chasse",
    "Médecine du travail",
    "Formation continue & OPCO",
    "Remboursements de frais salariés & indemnités kilométriques",
  ],
  "Prestataires et honoraires": [
    "Expert-comptable & commissaire aux comptes",
    "Avocat & conseil juridique",
    "Notaire & huissier",
    "Consultant en stratégie & management",
    "Consultant RH & coaching",
    "Freelance & indépendant opérationnel",
    "Sous-traitance opérationnelle",
    "Agence de communication & branding",
    "Graphisme & design",
    "Création photo / vidéo",
    "Développeur web & prestataire technique",
    "Formateur ou intervenant",
    "Autre honoraire professionnel",
  ],
  "Marketing et communication": [
    "Publicité Google (Google Ads)",
    "Publicité Meta (Facebook & Instagram Ads)",
    "Publicité TikTok Ads",
    "Publicité LinkedIn Ads",
    "Autres régies publicitaires",
    "Agence marketing & acquisition",
    "Référencement SEO & audits",
    "Création de contenu & rédaction",
    "Community management",
    "Influence & partenariats média",
    "Site internet & intégration",
    "Emailing, newsletter & SMS",
    "Impression, flyers & PLV",
    "Salons professionnels & stands",
    "Événements marketing & lancements",
    "Relations presse & médias",
    "Goodies & cadeaux d'entreprise",
  ],
  "Logiciels et services numériques": [
    "Abonnement logiciel SaaS",
    "Bureautique & collaboration (Google, Microsoft, Notion, Slack)",
    "Comptabilité & facturation (Pennylane, Tiime, Payfit)",
    "CRM & prospection (HubSpot, Salesforce)",
    "Hébergement web & serveurs (AWS, OVH, Vercel)",
    "Nom de domaine & certificats SSL",
    "Intelligence artificielle & API (OpenAI, Anthropic)",
    "Outil de design ou création (Figma, Adobe, Canva)",
    "Stockage cloud & sauvegardes (Dropbox, Google One)",
    "Visioconférence (Zoom, Google Meet)",
    "Cybersécurité & mots de passe",
    "Téléphonie VoIP & abonnements mobiles pro",
    "Internet, fibre & réseau",
  ],
  "Locaux et charges fixes": [
    "Loyer commercial ou bureau",
    "Charges locatives & copropriété",
    "Coworking & domiciliation",
    "Électricité",
    "Eau",
    "Gaz et chauffage",
    "Assurance des locaux",
    "Assurance responsabilité civile pro (RC Pro)",
    "Ménage & hygiène des locaux",
    "Sécurité & gardiennage",
    "Entretien & maintenance des locaux",
    "Petites réparations des locaux",
    "Taxe foncière (quote-part)",
  ],
  "Achats et fonctionnement": [
    "Achats de marchandises revendues",
    "Achats de matières premières",
    "Fournitures de bureau & papeterie",
    "Consommables d'activité",
    "Emballages, cartons & expéditions",
    "Petit matériel (< 500 €)",
    "Outillage & outillage léger",
    "Location de matériel courte durée",
    "Entretien & réparation de matériel",
    "Produits d'entretien & sanitaires",
    "Débours refacturables",
    "Frais divers de fonctionnement",
  ],
  "Matériel et investissements": [
    "Matériel informatique (PC, Mac, écrans, serveurs)",
    "Téléphonie mobile & tablettes",
    "Mobilier de bureau & agencement",
    "Véhicule professionnel (achat ou leasing financier)",
    "Matériel technique & équipement de production",
    "Travaux d'aménagement durable",
    "Matériel audiovisuel",
    "Brevets, marques & logiciels immobilisés",
    "Autre investissement durable",
  ],
  "Déplacements et événements": [
    "Train (SNCF, Eurostar)",
    "Avion",
    "Taxi et VTC (Uber, Bolt, G7)",
    "Carburant professionnel",
    "Péage autoroutier",
    "Parking & stationnement",
    "Hôtel & hébergement professionnel",
    "Repas professionnel & invitations clients",
    "Repas de mission salariés",
    "Location de véhicule",
    "Location de salle pour réunions ou réceptions",
    "Séminaires d'entreprise & team building",
    "Restauration événementielle & traiteur",
  ],
  "Frais bancaires et commissions": [
    "Frais bancaires & tenue de compte",
    "Cotisation carte bancaire",
    "Commission Stripe",
    "Commission PayPal",
    "Commission SumUp",
    "Commission carte bancaire / TPE",
    "Frais de change & devises",
    "Intérêts d’emprunt bancaire",
    "Intérêts de découvert & agios",
    "Frais de rejet & incidents bancaires",
    "Frais de recouvrement & contentieux",
  ],
  "Taxes, cotisations et administratif": [
    "TVA à décaisser",
    "CFE (Cotisation Foncière des Entreprises)",
    "CVAE",
    "Impôt sur les sociétés (IS) & acomptes",
    "Taxe sur les Véhicules de Société (TVS)",
    "Cotisation professionnelle & ordinale",
    "Licence & permis d'exploitation",
    "Frais administratif & formalité juridique (Greffe)",
    "Certification & audit qualité",
    "Amende, majoration & pénalité fiscale",
  ],

  // MOUVEMENTS FINANCIERS DE BILAN (HORS EXPLOITATION / HORS RÉSULTAT)
  "Financement et trésorerie": [
    "Emprunt bancaire reçu",
    "Remboursement de capital d’emprunt",
    "Apport en compte courant / personnel",
    "Remboursement d’apport / compte courant",
    "Versement de dividendes aux associés",
    "Virement entre comptes bancaires",
    "Virement vers compte sur livret",
    "Dépôt d’espèces",
    "Retrait d’espèces",
    "Caution versée",
    "Caution reçue",
    "Carte à débit différé",
    "Mouvement à vérifier",
  ],
};

// 10 GRANDES CATÉGORIES DE DÉPENSES
export const EXPENSE_CATEGORIES: Category[] = [
  {
    id: "remunerations_charges",
    name: "Rémunérations et charges sociales",
    group: "Rémunérations et charges sociales",
    type: "expense",
    nature: "fixe",
    color: "#EF4444", // Red
    icon: "BadgeCheck",
    budgetMonthly: 4200,
    description: "Salaires, prélèvements dirigeant, cotisations Urssaf, caisses de retraite, mutuelle et prévoyance.",
    examples: ["Salaires", "Prélèvements dirigeant", "Urssaf", "Charges sociales", "Mutuelle & prévoyance"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Rémunérations et charges sociales"],
  },
  {
    id: "prestataires_honoraires",
    name: "Prestataires et honoraires",
    group: "Prestataires et honoraires",
    type: "expense",
    nature: "variable",
    color: "#8B5CF6", // Purple
    icon: "Users",
    budgetMonthly: 3500,
    description: "Tous professionnels externes : consultants, freelances, sous-traitance, agences, experts-comptables, avocats.",
    examples: ["Consultants & freelances", "Sous-traitance", "Expert-comptable", "Avocat", "Intervenants & formateurs"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Prestataires et honoraires"],
  },
  {
    id: "marketing_communication",
    name: "Marketing et communication",
    group: "Marketing et communication",
    type: "expense",
    nature: "variable",
    color: "#F59E0B", // Amber
    icon: "Megaphone",
    budgetMonthly: 3000,
    description: "Publicité Meta, Google, TikTok, LinkedIn, création de contenu, site web, référencement, impression et événements.",
    examples: ["Publicité Meta & Google", "Agence marketing", "Création de contenu", "Site internet & SEO"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Marketing et communication"],
  },
  {
    id: "logiciels_services_numeriques",
    name: "Logiciels et services numériques",
    group: "Logiciels et services numériques",
    type: "expense",
    nature: "fixe",
    color: "#3B82F6", // Blue
    icon: "Laptop",
    budgetMonthly: 600,
    description: "Abonnements SaaS, CRM, comptabilité, visioconférence, hébergement web, stockage cloud, IA et cybersécurité.",
    examples: ["Abonnement logiciel SaaS", "CRM & facturation", "Hébergement web", "Stockage cloud", "Intelligence artificielle"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Logiciels et services numériques"],
  },
  {
    id: "locaux_charges_fixes",
    name: "Locaux et charges fixes",
    group: "Locaux et charges fixes",
    type: "expense",
    nature: "fixe",
    color: "#EC4899", // Pink
    icon: "Home",
    budgetMonthly: 4500,
    description: "Loyers, charges locatives, électricité, eau, gaz, internet, téléphonie, assurance, ménage et entretien.",
    examples: ["Loyer commercial", "Charges locatives", "Électricité & eau", "Internet & téléphonie", "Assurance"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Locaux et charges fixes"],
  },
  {
    id: "achats_fonctionnement",
    name: "Achats et fonctionnement",
    group: "Achats et fonctionnement",
    type: "expense",
    nature: "variable",
    color: "#0284C7", // Sky
    icon: "ShoppingBag",
    budgetMonthly: 800,
    description: "Achats de marchandises, matières premières, fournitures, consommables, petit matériel et entretien.",
    examples: ["Achats marchandises", "Matières premières", "Fournitures de bureau", "Consommables"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Achats et fonctionnement"],
  },
  {
    id: "materiel_investissements",
    name: "Matériel et investissements",
    group: "Matériel et investissements",
    type: "expense",
    nature: "variable",
    color: "#6366F1", // Indigo
    icon: "Wrench",
    budgetMonthly: 1200,
    description: "Matériel professionnel, matériel informatique, mobilier, véhicules, travaux et équipements durables.",
    examples: ["Matériel informatique", "Matériel pro", "Mobilier", "Véhicule", "Travaux d'aménagement"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Matériel et investissements"],
  },
  {
    id: "deplacements_evenements",
    name: "Déplacements et événements",
    group: "Déplacements et événements",
    type: "expense",
    nature: "variable",
    color: "#0D9488", // Teal
    icon: "Navigation",
    budgetMonthly: 700,
    description: "Carburant, péage, parking, train, avion, taxi, hôtel, repas professionnels et location de salle.",
    examples: ["Train & avion", "Carburant & péages", "Hôtel", "Repas professionnel", "Location de salle"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Déplacements et événements"],
  },
  {
    id: "frais_bancaires_commissions",
    name: "Frais bancaires et commissions",
    group: "Frais bancaires et commissions",
    type: "expense",
    nature: "variable",
    color: "#D97706", // Amber-Brown
    icon: "CreditCard",
    budgetMonthly: 150,
    description: "Frais bancaires, tenue de compte, commissions carte, Stripe, PayPal, SumUp, intérêts de découvert.",
    examples: ["Frais bancaires", "Tenue de compte", "Commissions Stripe & CB", "Intérêts d'emprunt"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Frais bancaires et commissions"],
  },
  {
    id: "taxes_cotisations_administratif",
    name: "Taxes, cotisations et administratif",
    group: "Taxes, cotisations et administratif",
    type: "expense",
    nature: "fixe",
    color: "#DC2626", // Crimson
    icon: "Landmark",
    budgetMonthly: 900,
    description: "TVA, impôts et taxes, CFE, cotisations professionnelles, licences, adhésions, formalités juridiques.",
    examples: ["TVA", "CFE & impôt sur les sociétés", "Cotisations professionnelles", "Formalités juridiques"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Taxes, cotisations et administratif"],
  },
];

// 3 GRANDES CATÉGORIES DE RECETTES
export const INCOME_CATEGORIES: Category[] = [
  {
    id: "ventes_prestations",
    name: "Ventes et prestations",
    group: "Ventes et prestations",
    type: "income",
    nature: "variable",
    color: "#10B981", // Emerald
    icon: "TrendingUp",
    budgetMonthly: 22000,
    description: "Vente de produits, services, prestations ponctuelles, abonnements clients, revenus récurrents et commissions.",
    examples: ["Vente de produits", "Vente de services", "Abonnements clients", "Prestations", "Commissions"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Ventes et prestations"],
  },
  {
    id: "partenariats_financements",
    name: "Partenariats et financements reçus",
    group: "Partenariats et financements reçus",
    type: "income",
    nature: "variable",
    color: "#059669", // Dark Emerald
    icon: "Users",
    budgetMonthly: 3000,
    description: "Sponsoring, partenariats commerciaux, subventions publiques ou privées, dons, mécénat et financement participatif.",
    examples: ["Sponsoring", "Partenariats commerciaux", "Subventions publiques", "Dons & mécénat"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Partenariats et financements reçus"],
  },
  {
    id: "remboursements_autres_produits",
    name: "Remboursements et autres produits",
    group: "Remboursements et autres produits",
    type: "income",
    nature: "variable",
    color: "#14B8A6", // Teal
    icon: "RotateCcw",
    budgetMonthly: 500,
    description: "Remboursements fournisseurs ou assurance, avoirs, indemnités reçues et produits financiers.",
    examples: ["Remboursement fournisseur", "Avoir fournisseur", "Remboursement assurance", "Indemnité reçue"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Remboursements et autres produits"],
  },
];

// 1 CATÉGORIE DE MOUVEMENTS FINANCIERS (HORS EXPLOITATION / HORS RÉSULTAT)
export const TRANSFER_CATEGORIES: Category[] = [
  {
    id: "financement_tresorerie",
    name: "Financement et trésorerie",
    group: "Financement et trésorerie",
    type: "transfer", // Strictly excluded from revenues, expenses, result and break-even
    nature: "variable",
    color: "#64748B", // Slate
    icon: "Repeat",
    budgetMonthly: 0,
    description: "Emprunts, remboursement de capital, apports personnels, virements entre comptes, dépôts/retraits et cautions.",
    examples: ["Emprunt reçu", "Remboursement capital emprunt", "Apport personnel", "Virement entre comptes", "Caution"],
    subCategories: CATEGORY_SUBCATEGORIES_CONFIG["Financement et trésorerie"],
  },
];

export const MASTER_CATEGORIES: Category[] = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES,
  ...TRANSFER_CATEGORIES,
];

export const INITIAL_CATEGORIES: Category[] = MASTER_CATEGORIES;
export const DEFAULT_EXPENSE_CATEGORIES = EXPENSE_CATEGORIES;
export const DEFAULT_INCOME_CATEGORIES = INCOME_CATEGORIES;
export const DEFAULT_TRANSFER_CATEGORIES = TRANSFER_CATEGORIES;

export const CATEGORY_GROUPS_CONFIG: Record<CategoryGroup, GroupConfig> = {
  // DÉPENSES
  "Rémunérations et charges sociales": {
    name: "Rémunérations et charges sociales",
    color: "#EF4444",
    dotColor: "bg-red-500",
    badgeBg: "bg-red-50 border-red-200",
    badgeText: "text-red-700",
    description: "Salaires, prélèvements dirigeant, Urssaf, charges sociales et mutuelle",
    examples: ["Salaires", "Prélèvements dirigeant", "Urssaf", "Charges sociales", "Mutuelle & prévoyance"],
  },
  "Prestataires et honoraires": {
    name: "Prestataires et honoraires",
    color: "#8B5CF6",
    dotColor: "bg-purple-500",
    badgeBg: "bg-purple-50 border-purple-200",
    badgeText: "text-purple-700",
    description: "Consultants, freelances, sous-traitance, agences, experts-comptables, avocats",
    examples: ["Consultants & freelances", "Sous-traitance", "Expert-comptable", "Avocat", "Formateurs & intervenants"],
  },
  "Marketing et communication": {
    name: "Marketing et communication",
    color: "#F59E0B",
    dotColor: "bg-amber-500",
    badgeBg: "bg-amber-50 border-amber-200",
    badgeText: "text-amber-700",
    description: "Publicités en ligne (Meta, Google, TikTok), agences, site web, création de contenu et SEO",
    examples: ["Publicité Meta & Google", "Agence marketing", "Création de contenu", "Site internet & SEO"],
  },
  "Logiciels et services numériques": {
    name: "Logiciels et services numériques",
    color: "#3B82F6",
    dotColor: "bg-blue-500",
    badgeBg: "bg-blue-50 border-blue-200",
    badgeText: "text-blue-700",
    description: "Abonnements SaaS, CRM, facturation, hébergement, stockage cloud, IA et visioconférence",
    examples: ["Abonnement logiciel SaaS", "CRM & facturation", "Hébergement web", "Stockage cloud", "Intelligence artificielle"],
  },
  "Locaux et charges fixes": {
    name: "Locaux et charges fixes",
    color: "#EC4899",
    dotColor: "bg-pink-500",
    badgeBg: "bg-pink-50 border-pink-200",
    badgeText: "text-pink-700",
    description: "Loyers, charges locatives, électricité, eau, gaz, internet, téléphonie, assurance et ménage",
    examples: ["Loyer", "Charges locatives", "Électricité & eau", "Internet & téléphonie", "Assurance"],
  },
  "Achats et fonctionnement": {
    name: "Achats et fonctionnement",
    color: "#0284C7",
    dotColor: "bg-sky-500",
    badgeBg: "bg-sky-50 border-sky-200",
    badgeText: "text-sky-700",
    description: "Marchandises, matières premières, fournitures de bureau, consommables et entretien",
    examples: ["Achats marchandises", "Fournitures de bureau", "Consommables", "Entretien de matériel"],
  },
  "Matériel et investissements": {
    name: "Matériel et investissements",
    color: "#6366F1",
    dotColor: "bg-indigo-500",
    badgeBg: "bg-indigo-50 border-indigo-200",
    badgeText: "text-indigo-700",
    description: "Matériel professionnel, matériel informatique, mobilier, véhicules et travaux durables",
    examples: ["Matériel informatique", "Matériel pro", "Mobilier", "Véhicule", "Travaux d'aménagement"],
  },
  "Déplacements et événements": {
    name: "Déplacements et événements",
    color: "#0D9488",
    dotColor: "bg-teal-500",
    badgeBg: "bg-teal-50 border-teal-200",
    badgeText: "text-teal-700",
    description: "Carburant, péage, parking, train, avion, taxi, hôtel, repas professionnel et événements",
    examples: ["Train & avion", "Carburant & péages", "Hôtel", "Repas professionnel", "Location de salle"],
  },
  "Frais bancaires et commissions": {
    name: "Frais bancaires et commissions",
    color: "#D97706",
    dotColor: "bg-amber-600",
    badgeBg: "bg-amber-50 border-amber-300",
    badgeText: "text-amber-800",
    description: "Frais de compte, commissions de paiement (Stripe, CB, PayPal, SumUp) et intérêts",
    examples: ["Frais bancaires", "Tenue de compte", "Commissions Stripe & CB", "Intérêts d'emprunt"],
  },
  "Taxes, cotisations et administratif": {
    name: "Taxes, cotisations et administratif",
    color: "#DC2626",
    dotColor: "bg-rose-500",
    badgeBg: "bg-rose-50 border-rose-200",
    badgeText: "text-rose-700",
    description: "TVA, CFE, impôts et taxes, cotisations professionnelles, licences et formalités",
    examples: ["TVA", "CFE & impôt sur les sociétés", "Cotisations professionnelles", "Formalités juridiques"],
  },

  // RECETTES
  "Ventes et prestations": {
    name: "Ventes et prestations",
    color: "#10B981",
    dotColor: "bg-emerald-500",
    badgeBg: "bg-emerald-50 border-emerald-200",
    badgeText: "text-emerald-700",
    description: "Ventes de produits, services, prestations, abonnements clients, revenus récurrents et commissions",
    examples: ["Vente de produits", "Vente de services", "Abonnements clients", "Prestations", "Commissions"],
  },
  "Partenariats et financements reçus": {
    name: "Partenariats et financements reçus",
    color: "#059669",
    dotColor: "bg-emerald-600",
    badgeBg: "bg-emerald-50 border-emerald-300",
    badgeText: "text-emerald-800",
    description: "Sponsoring, partenariats commerciaux, subventions publiques ou privées, dons et mécénat",
    examples: ["Sponsoring", "Partenariats commerciaux", "Subventions publiques", "Dons & mécénat"],
  },
  "Remboursements et autres produits": {
    name: "Remboursements et autres produits",
    color: "#14B8A6",
    dotColor: "bg-teal-500",
    badgeBg: "bg-teal-50 border-teal-200",
    badgeText: "text-teal-700",
    description: "Remboursements fournisseurs ou assurance, avoirs, indemnités reçues et produits financiers",
    examples: ["Remboursement fournisseur", "Avoir fournisseur", "Remboursement assurance", "Indemnité reçue"],
  },

  // MOUVEMENTS FINANCIERS
  "Financement et trésorerie": {
    name: "Financement et trésorerie",
    color: "#64748B",
    dotColor: "bg-slate-500",
    badgeBg: "bg-slate-100 border-slate-300",
    badgeText: "text-slate-700",
    description: "Virements internes, apports personnels, souscription/remboursement capital emprunt et cautions",
    examples: ["Emprunt reçu", "Remboursement capital emprunt", "Apport personnel", "Virement entre comptes", "Caution"],
  },

  // Rétrocompatibilité alias
  "Fonctionnement et achats": {
    name: "Achats et fonctionnement",
    color: "#0284C7",
    dotColor: "bg-sky-500",
    badgeBg: "bg-sky-50 border-sky-200",
    badgeText: "text-sky-700",
    description: "Fournitures, consommables et entretien",
    examples: ["Fournitures", "Consommables"],
  },
  "Locaux et frais fixes": {
    name: "Locaux et charges fixes",
    color: "#EC4899",
    dotColor: "bg-pink-500",
    badgeBg: "bg-pink-50 border-pink-200",
    badgeText: "text-pink-700",
    description: "Loyers et charges",
    examples: ["Loyer"],
  },
  "Logiciels et abonnements": {
    name: "Logiciels et services numériques",
    color: "#3B82F6",
    dotColor: "bg-blue-500",
    badgeBg: "bg-blue-50 border-blue-200",
    badgeText: "text-blue-700",
    description: "Logiciels et SaaS",
    examples: ["SaaS"],
  },
  "Frais financiers": {
    name: "Frais bancaires et commissions",
    color: "#D97706",
    dotColor: "bg-amber-600",
    badgeBg: "bg-amber-50 border-amber-300",
    badgeText: "text-amber-800",
    description: "Frais bancaires",
    examples: ["Frais bancaires"],
  },
  "Financement et mouvements internes": {
    name: "Financement et trésorerie",
    color: "#64748B",
    dotColor: "bg-slate-500",
    badgeBg: "bg-slate-100 border-slate-300",
    badgeText: "text-slate-700",
    description: "Trésorerie interne",
    examples: ["Virement interne"],
  },
  "Revenus": {
    name: "Ventes et prestations",
    color: "#10B981",
    dotColor: "bg-emerald-500",
    badgeBg: "bg-emerald-50 border-emerald-200",
    badgeText: "text-emerald-700",
    description: "Recettes d'activité",
    examples: ["Ventes"],
  },
};

// Normalize any category string (including legacy categories) to one of the 14 official categories
export function normalizeCategory(cat?: string): string {
  if (!cat || typeof cat !== "string") return "";
  const c = cat.trim();
  if (!c) return "";

  // Direct match against master categories
  const exact = MASTER_CATEGORIES.find((m) => m.name.toLowerCase() === c.toLowerCase());
  if (exact) return exact.name;

  // 1. Prestataires et honoraires
  if (
    /coach|prof\b|professeur|formateur|intervenant|rempla|entraineur|entraîneur|moniteur|instructeur|freelance|sous.*trait|prestataire.*pro|prestataire.*tech|prestataire|expert.*compt|comptable|cabinet.*compt|fiduciaire|kpmg|pwc|deloitte|ey\b|avocat|notaire|juridique|barreau|consultant|photographe|vid[ée]aste|developpeur|graphiste/i.test(
      c
    )
  ) {
    return "Prestataires et honoraires";
  }

  // 2. Rémunérations et charges sociales
  if (/salaire|paie|urssaf|charge.*social|mutuelle|alan|prevoyance|prévoyance|personnel|salari[ée]|r[ée]mun[ée]ration|pr[ée]l[èe]vement.*dirigeant/i.test(c)) {
    return "Rémunérations et charges sociales";
  }

  // 3. Marketing et communication
  if (
    /marketing|communication|pub\b|publicit|ads\b|meta|facebook|instagram|tiktok|google\s*ads|adwords|r[ée]seaux|flyer|seo|r[ée]f[ée]rencement|cr[ée]ation.*contenu|petiteest|academy|agence.*com|agence.*market|influence|presse/i.test(
      c
    )
  ) {
    return "Marketing et communication";
  }

  // 4. Logiciels et services numériques
  if (
    /logiciel|services.*num[ée]riques|saas|abonnement.*logiciel|google.*workspace|google.*one|microsoft|office365|slack|notion|figma|canva|adobe|zoom|openai|chatgpt|github|aws|ovh|1password|internet|fibre|orange|sfr|free|bouygues|t[ée]l[ée]com|visioconf[ée]rence|cloud|h[ée]bergement|crm/i.test(
      c
    )
  ) {
    return "Logiciels et services numériques";
  }

  // 5. Frais bancaires et commissions
  if (
    /frais.*bancaire|commissions|tenue.*compte|cotisation.*carte|frais.*carte|commission.*cb|stripe.*fee|sumup|paypal.*fee|agios|int[ée]r[êe]t.*bancaire|int[ée]r[êe]t.*emprunt|change.*devise|recouvrement/i.test(
      c
    )
  ) {
    return "Frais bancaires et commissions";
  }

  // 6. Locaux et charges fixes
  if (
    /loyer|locati|bail|charges.*locat|locaux|eau|gaz|electr|énergie|[ée]lectricit[ée]|edf|engie|veolia|suez|assurance.*locaux|assurance.*pro|rc.*pro|s[ée]curit[ée]|gardiennage|m[ée]nage|entretien.*locaux|coworking|wework/i.test(
      c
    )
  ) {
    return "Locaux et charges fixes";
  }

  // 7. Matériel et investissements
  if (
    /matériel.*invest|mat[ée]riel|equipement|[ée]quipement|mobilier|ordinateur|informatique|hardware|travaux|renovation|r[ée]novation|agencement|immobilisation|v[ée]hicule/i.test(
      c
    )
  ) {
    return "Matériel et investissements";
  }

  // 8. Déplacements et événements
  if (
    /d[ée]placement|transport|train|sncf|avion|air.*france|carburant|essence|total|shell|p[ée]age|autoroute|parking|stationnement|hotel|h[ôo]tel|booking|airbnb|repas|restaurant|reception|r[ée]ception|s[ée]minaire|salon|gala|tournoi|[ée]v[ée]nement|evenement|location.*salle/i.test(
      c
    )
  ) {
    return "Déplacements et événements";
  }

  // 9. Taxes, cotisations et administratif
  if (/tva|cfe|cvae|impot|imp[ôo]t|taxe|tresor.*public|greffe|infogreffe|legalplace|licence|cotisation.*pro|cotisation.*ordinale|p[ée]nalit[ée]|amende|certification/i.test(c)) {
    return "Taxes, cotisations et administratif";
  }

  // 10. Financement et trésorerie (exclus de l'exploitation)
  if (
    /mouvements.*financiers|financement|tr[ée]sorerie|emprunt|capital.*emprunt|apport.*perso|apport.*associ[ée]|compte.*courant|virement.*interne|compte.*a.*compte|compte.*à.*compte|caution/i.test(
      c
    )
  ) {
    return "Financement et trésorerie";
  }

  // 11. Partenariats et financements reçus (Recette)
  if (/sponsoring|sponsor|partenariat|m[ée]c[ée]nat|subvention|aide.*exceptionnelle|financement.*participatif|don\b|dons\b/i.test(c)) {
    return "Partenariats et financements reçus";
  }

  // 12. Remboursements et autres produits (Recette)
  if (/remboursement|avoir.*fournisseur|indemnit[ée]|produit.*financier/i.test(c)) {
    return "Remboursements et autres produits";
  }

  // 13. Ventes et prestations (Recette générale)
  if (/vente|prestation|abonnement|revenu|recette|encaissement|facturation|client|commission.*per[çc]ue|revente/i.test(c)) {
    return "Ventes et prestations";
  }

  // 14. Achats et fonctionnement (Dépenses courantes)
  if (
    /fonctionnement|achats|fourniture|papeterie|amazon|bureau.*vall[ée]e|office.*depot|lyreco|metro|consommable|petit.*mat[ée]riel|emballage|d[ée]bours/i.test(
      c
    )
  ) {
    return "Achats et fonctionnement";
  }

  // Fallback default
  return "Achats et fonctionnement";
}

// Normalize subcategory: checks known configuration and preserves user custom subcategories
export function normalizeSubCategory(mainCat?: string, subCat?: string): string | undefined {
  if (!subCat || typeof subCat !== "string" || !subCat.trim()) return undefined;
  if (!mainCat || typeof mainCat !== "string" || !mainCat.trim()) return undefined;

  const validMain = normalizeCategory(mainCat);
  const cleanSub = subCat.trim();
  const cleanSubLower = cleanSub.toLowerCase();

  const knownSubCats = CATEGORY_SUBCATEGORIES_CONFIG[validMain];
  if (knownSubCats && knownSubCats.length > 0) {
    const match = knownSubCats.find((s) => s.toLowerCase() === cleanSubLower);
    if (match) return match;

    // Flexible partial match if very close
    const partial = knownSubCats.find(
      (s) => s.toLowerCase().includes(cleanSubLower) || cleanSubLower.includes(s.toLowerCase())
    );
    if (partial) return partial;
  }

  // Preserve user custom subcategories (e.g. added in Settings or customized on the fly)
  if (cleanSub.length >= 2) {
    return cleanSub;
  }

  return undefined;
}

// Automatic rules matching bank statement lines to the 14 universal categories and confident sub-categories
export const AUTO_RULES: [RegExp, MainCategoryName, string?][] = [
  // 1. Prestataires et honoraires
  [/EXPERT COMPTABLE|COMPTABLE|KPMG|PWC|DELOITTE|FIDUCIAIRE|CABINET COMPTA/i, "Prestataires et honoraires", "Expert-comptable & commissaire aux comptes"],
  [/AVOCAT|JURIDIQUE|NOTAIRE|BARREAU|HUISSIER/i, "Prestataires et honoraires", "Avocat & conseil juridique"],
  [/PHOTOGRAPHE|VIDEASTE|SHOOTING|STUDIO PHOTO/i, "Prestataires et honoraires", "Création photo / vidéo"],
  [/GRAPHISTE|DESIGNER|UI UX|DA CREA/i, "Prestataires et honoraires", "Graphisme & design"],
  [/CONSULTANT STRATEGIQUE|CONSEIL STRAT/i, "Prestataires et honoraires", "Consultant en stratégie & management"],
  [/COACH|PROF|FORMATEUR|INTERVENANT|REMPLAC|TARIQ|KARIM/i, "Prestataires et honoraires", "Formateur ou intervenant"],
  [/FREELANCE|CONSULTANT|SOUS TRAIT/i, "Prestataires et honoraires"], // Main category confident, subcategory left undefined if uncertain

  // 2. Rémunérations et charges sociales
  [/SALAIRE|VIREMENT SALAIRE|PAIE/i, "Rémunérations et charges sociales", "Salaires de l'équipe"],
  [/URSSAF|MALAKOFF|CIPAV|CHARGES SOCIALES/i, "Rémunérations et charges sociales", "Charges sociales URSSAF"],
  [/ALAN MUTUELLE|MUTUELLE PRO|PREVOYANCE/i, "Rémunérations et charges sociales", "Mutuelle d'entreprise (santé)"],
  [/PRELEVEMENT DIRIGEANT|REMUNERATION GERANT/i, "Rémunérations et charges sociales", "Prélèvements de l'exploitant / dirigeant"],

  // 3. Marketing et communication
  [/META ADS|FACEBOOK ADS|INSTAGRAM ADS/i, "Marketing et communication", "Publicité Meta (Facebook & Instagram Ads)"],
  [/GOOGLE ADS|ADWORDS/i, "Marketing et communication", "Publicité Google (Google Ads)"],
  [/TIKTOK ADS/i, "Marketing et communication", "Publicité TikTok Ads"],
  [/LINKEDIN ADS/i, "Marketing et communication", "Publicité LinkedIn Ads"],
  [/PETITEEST|ACADEMY|AGENCE MARKETING|AGENCE COM/i, "Marketing et communication", "Agence marketing & acquisition"],
  [/VISTAPRINT|IMPRESSION|FLYER/i, "Marketing et communication", "Impression, flyers & PLV"],
  [/BREVO|MAILCHIMP|NEWSLETTER/i, "Marketing et communication", "Emailing, newsletter & SMS"],
  [/CRITEO|COMMUNICATION/i, "Marketing et communication"],

  // 4. Logiciels et services numériques
  [/GOOGLE WORKSPACE|MICROSOFT 365|OFFICE365|NOTION|SLACK|ZOOM|1PASSWORD/i, "Logiciels et services numériques", "Bureautique & collaboration (Google, Microsoft, Notion, Slack)"],
  [/PENNYLANE|TIIME|PAYFIT|SILAE/i, "Logiciels et services numériques", "Comptabilité & facturation (Pennylane, Tiime, Payfit)"],
  [/HUBSPOT|SALESFORCE|PIPEDRIVE/i, "Logiciels et services numériques", "CRM & prospection (HubSpot, Salesforce)"],
  [/AWS|AMAZON WEB|OVH|VERCEL|SUPABASE/i, "Logiciels et services numériques", "Hébergement web & serveurs (AWS, OVH, Vercel)"],
  [/OPENAI|CHATGPT|ANTHROPIC|MIDJOURNEY/i, "Logiciels et services numériques", "Intelligence artificielle & API (OpenAI, Anthropic)"],
  [/FIGMA|CANVA|ADOBE/i, "Logiciels et services numériques", "Outil de design ou création (Figma, Adobe, Canva)"],
  [/DROPBOX|GOOGLE ONE|GOOGLE DRIVE|ONEDRIVE/i, "Logiciels et services numériques", "Stockage cloud & sauvegardes (Dropbox, Google One)"],
  [/DECIPLUS|RESAMANIA/i, "Logiciels et services numériques", "Abonnement logiciel SaaS"],

  // 5. Frais bancaires et commissions
  [/STRIPE/i, "Frais bancaires et commissions", "Commission Stripe"],
  [/GOCARDLESS/i, "Frais bancaires et commissions", "Frais bancaires & tenue de compte"],
  [/SUMUP/i, "Frais bancaires et commissions", "Commission SumUp"],
  [/PAYPAL/i, "Frais bancaires et commissions", "Commission PayPal"],
  [/FRAIS DE TENUE DE COMPTE|COTISATION CARTE/i, "Frais bancaires et commissions", "Frais bancaires & tenue de compte"],
  [/AGIOS|INTERET/i, "Frais bancaires et commissions", "Intérêts de découvert & agios"],
  [/COMMISSION TPE|COMMISSION CB/i, "Frais bancaires et commissions", "Commission carte bancaire / TPE"],

  // 6. Locaux et charges fixes
  [/LOYER|BAIL COMMERCIAL|SCI /i, "Locaux et charges fixes", "Loyer commercial ou bureau"],
  [/ENERFRANCE|EDF|ELECTRICITE/i, "Locaux et charges fixes", "Électricité"],
  [/TOTALENERGIES|TOTAL ENERGIES/i, "Locaux et charges fixes", "Électricité"],
  [/ENGIE|GAZ/i, "Locaux et charges fixes", "Gaz et chauffage"],
  [/VEOLIA|SUEZ|EAU/i, "Locaux et charges fixes", "Eau"],
  [/ORANGE|SFR|FREE|BOUYGUES|FIBRE|INTERNET/i, "Locaux et charges fixes", "Internet, fibre & réseau"],
  [/AXA ASSURANCE|ALLIANZ|GENERALI|RC PRO/i, "Locaux et charges fixes", "Assurance des locaux"],
  [/SOCLEAN|NETTOYAGE|MENAGE/i, "Locaux et charges fixes", "Ménage & hygiène des locaux"],

  // 7. Matériel et investissements
  [/APPLE STORE|APPLE\.COM|DELL|LDLC|LENOVO/i, "Matériel et investissements", "Matériel informatique (PC, Mac, écrans, serveurs)"],
  [/COMMAND SPORT|METAL BOXE|VENUM|EQUIPEMENT DURABLE/i, "Matériel et investissements", "Matériel technique & équipement de production"],
  [/TRAVAUX|RENOVATION/i, "Matériel et investissements", "Travaux d'aménagement durable"],

  // 8. Déplacements et événements
  [/SNCF|TRAINLINE|EUROSTAR/i, "Déplacements et événements", "Train (SNCF, Eurostar)"],
  [/AIR FRANCE|EASYJET|RYANAIR/i, "Déplacements et événements", "Avion"],
  [/UBER|BOLT|G7|TAXI/i, "Déplacements et événements", "Taxi et VTC (Uber, Bolt, G7)"],
  [/TOTAL|BP |SHELL|ESSO|CARBURANT|ESSENCE/i, "Déplacements et événements", "Carburant professionnel"],
  [/PEAGE|APRR|SANEF|VINCI/i, "Déplacements et événements", "Péage autoroutier"],
  [/IBIS|NOVOTEL|BOOKING|HOTEL/i, "Déplacements et événements", "Hôtel & hébergement professionnel"],
  [/REST|RESTAURANT|BISTROT|BRACERIE|MCDO|BURGER|MEAL/i, "Déplacements et événements", "Repas professionnel & invitations clients"],

  // 9. Taxes, cotisations et administratif
  [/TVA|DGFIP.*TVA/i, "Taxes, cotisations et administratif", "TVA à décaisser"],
  [/CFE/i, "Taxes, cotisations et administratif", "CFE (Cotisation Foncière des Entreprises)"],
  [/INFOGREFFE|GREFFE|LEGALPLACE/i, "Taxes, cotisations et administratif", "Frais administratif & formalité juridique (Greffe)"],
  [/FFBOXE|FEDERATION|LICENCE/i, "Taxes, cotisations et administratif", "Licence & permis d'exploitation"],

  // 10. Achats et fonctionnement
  [/METRO/i, "Achats et fonctionnement", "Achats de marchandises revendues"],
  [/BUREAU VALLEE|OFFICE DEPOT|LYRECO/i, "Achats et fonctionnement", "Fournitures de bureau & papeterie"],
  [/LA POSTE|CHRONOPOST|DHL/i, "Achats et fonctionnement", "Emballages, cartons & expéditions"],
  [/AMAZON/i, "Achats et fonctionnement"],

  // 11. Financement et trésorerie (exclus du résultat)
  [/VIREMENT COMPTE A COMPTE|VIREMENT LIVRET|VIREMENT INTERNE/i, "Financement et trésorerie", "Virement entre comptes bancaires"],
  [/APPORT PERSONNEL|APPORT ASSOCIE/i, "Financement et trésorerie", "Apport en compte courant / personnel"],
  [/EMPRUNT BANCAIRE|REMBOURSEMENT CAPITAL/i, "Financement et trésorerie", "Remboursement de capital d’emprunt"],
  [/CAUTION/i, "Financement et trésorerie"],
];

export const CLUB_RULES_AUTO = AUTO_RULES;

// Rich, realistic seed data adapted to multi-structure types
export function generateSeedData(structureId?: string): {
  profile: CompanyProfile;
  categories: Category[];
  rules: Rule[];
  transactions: any[];
} {
  const isApex = structureId === "struct_apex_studio";
  const isConsulting = structureId === "struct_natif_consulting";

  const profile: CompanyProfile = isApex
    ? {
        id: "struct_apex_studio",
        nom: "Apex Digital Studio",
        type: "societe",
        siren: "893 421 908",
        activite: "Studio Produit Web, Design & SaaS",
        email: "contact@apexdigital.io",
        responsable: "Karim Natif (Fondateur)",
        soldeInitial: 52400,
        dateInitial: "2024-01-01",
        seuilCritique: 12000,
        alerteDepenseInhabituelle: 1500,
        rappelActif: true,
        jourRappel: 1,
        devise: "EUR",
        debutExercice: "01",
      }
    : isConsulting
    ? {
        id: "struct_natif_consulting",
        nom: "Natif Consulting",
        type: "independant",
        activite: "Direction financière & Conseil stratégique",
        email: "karim@natif-consulting.fr",
        responsable: "Karim Natif (Consultant)",
        soldeInitial: 16800,
        dateInitial: "2024-01-01",
        seuilCritique: 3500,
        alerteDepenseInhabituelle: 800,
        rappelActif: true,
        jourRappel: 5,
        devise: "EUR",
        debutExercice: "01",
      }
    : {
        id: "struct_natif_body",
        nom: "Natif Body",
        type: "societe",
        activite: "Sport, Boxe & Préparation physique",
        email: "thomas@natif-body.fr",
        responsable: "Thomas (Fondateur & Dirigeant)",
        soldeInitial: 28400,
        dateInitial: "2024-01-01",
        seuilCritique: 7500,
        alerteDepenseInhabituelle: 1200,
        rappelActif: true,
        jourRappel: 5,
        devise: "EUR",
        debutExercice: "01",
      };

  const categories = [...MASTER_CATEGORIES];

  const rules: Rule[] = isApex
    ? [
        { id: "ra1", p: "AWS|Amazon Web", c: "Logiciels et abonnements" },
        { id: "ra2", p: "Vercel|Supabase", c: "Logiciels et abonnements" },
        { id: "ra3", p: "WeWork|Coworking", c: "Locaux et frais fixes" },
        { id: "ra4", p: "Urssaf|Charges", c: "Rémunérations et charges sociales" },
        { id: "ra5", p: "Google Ads|Meta", c: "Marketing et communication" },
        { id: "ra6", p: "Freelance|UI UX", c: "Prestataires et honoraires" },
        { id: "ra7", p: "KPMG|Comptable", c: "Prestataires et honoraires" },
        { id: "ra8", p: "Abonnement SaaS", c: "Logiciels et abonnements" },
      ]
    : isConsulting
    ? [
        { id: "rc1", p: "SNCF|Train", c: "Déplacements et événements" },
        { id: "rc2", p: "Hôtel|Accor", c: "Déplacements et événements" },
        { id: "rc3", p: "Notion|Google", c: "Logiciels et abonnements" },
        { id: "rc4", p: "Urssaf", c: "Rémunérations et charges sociales" },
        { id: "rc5", p: "Honoraires", c: "Prestataires et honoraires" },
      ]
    : [
        { id: "r1", p: "Petiteest Academy", c: "Marketing et communication" },
        { id: "r2", p: "Karim", c: "Prestataires et honoraires" },
        { id: "r3", p: "Tariq", c: "Prestataires et honoraires" },
        { id: "r4", p: "Urssaf", c: "Rémunérations et charges sociales" },
        { id: "r5", p: "Loyer Salle", c: "Locaux et frais fixes" },
        { id: "r6", p: "Meta Ads", c: "Marketing et communication" },
        { id: "r7", p: "Cabinet Comptable", c: "Prestataires et honoraires" },
        { id: "r8", p: "FFBoxe", c: "Taxes, cotisations et administratif" },
      ];

  const now = new Date();
  const txs: any[] = [];
  let idCounter = 1;

  if (isApex) {
    for (let m = 11; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const yr = d.getFullYear();
      const mo = String(d.getMonth() + 1).padStart(2, "0");

      // Recettes
      txs.push({
        id: `apex_${idCounter++}`,
        date: `${yr}-${mo}-05`,
        label: "VIR CLIENT ACME CORP ABONNEMENT ANNUEL SAAS",
        amount: 14500,
        category: "Abonnements et cotisations",
        supplier: "ACME Corp",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `apex_${idCounter++}`,
        date: `${yr}-${mo}-14`,
        label: "VIR FACTURE PROJET DESIGN SYSTEM FINTECH SAS",
        amount: 8900 + (m % 3) * 600,
        category: "Cours, coaching et prestations",
        supplier: "Fintech SAS",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `apex_${idCounter++}`,
        date: `${yr}-${mo}-25`,
        label: "VIR CONTRAT MAINTENANCE ET SUPPORT APEX CLOUD",
        amount: 3200,
        category: "Cours, coaching et prestations",
        supplier: "Clients Maintenance",
        auto: true,
        verified: true,
      });

      // Dépenses
      txs.push({
        id: `apex_${idCounter++}`,
        date: `${yr}-${mo}-04`,
        label: "VIR SALAIRES EQUIPE TECHNIQUE & DESIGN",
        amount: -9800,
        category: "Salaires et charges sociales",
        supplier: "Équipe Salariée",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `apex_${idCounter++}`,
        date: `${yr}-${mo}-06`,
        label: "PRLV URSSAF COTISATIONS EMPLOYEUR",
        amount: -4200,
        category: "Salaires et charges sociales",
        supplier: "URSSAF",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `apex_${idCounter++}`,
        date: `${yr}-${mo}-10`,
        label: "CB WEWORK BUREAUX PARIS MARAIS",
        amount: -2100,
        category: "Locaux et frais fixes",
        supplier: "WeWork France",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `apex_${idCounter++}`,
        date: `${yr}-${mo}-12`,
        label: "CB AMAZON WEB SERVICES CLOUD INFRASTRUCTURE",
        amount: -1450,
        category: "Locaux et frais fixes",
        supplier: "Amazon Web Services",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `apex_${idCounter++}`,
        date: `${yr}-${mo}-18`,
        label: "CB GOOGLE ADS ACQUISITION CLIENTS B2B",
        amount: -2200,
        category: "Marketing et communication",
        supplier: "Google Ads",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `apex_${idCounter++}`,
        date: `${yr}-${mo}-22`,
        label: "VIR PRESTATION FREELANCE SENIOR UI/UX",
        amount: -2800,
        category: "Prestataires et honoraires",
        supplier: "Alexandre Dev Freelance",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `apex_${idCounter++}`,
        date: `${yr}-${mo}-27`,
        label: "VIR HONORAIRES EXPERT COMPTABLE CABINET KPMG",
        amount: -650,
        category: "Prestataires et honoraires",
        supplier: "Cabinet KPMG",
        auto: true,
        verified: true,
      });
    }

    return {
      profile,
      categories,
      rules,
      transactions: txs.map((t) => ({ ...t, category: normalizeCategory(t.category) })),
    };
  }

  if (isConsulting) {
    for (let m = 11; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const yr = d.getFullYear();
      const mo = String(d.getMonth() + 1).padStart(2, "0");

      // Recettes
      txs.push({
        id: `cst_${idCounter++}`,
        date: `${yr}-${mo}-10`,
        label: "VIR CLIENT HOLDING MISSION CFO PART-TIME",
        amount: 7500,
        category: "Revenus",
        supplier: "Groupe Holding Alpha",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `cst_${idCounter++}`,
        date: `${yr}-${mo}-24`,
        label: "VIR MISSION CONSEIL EN STRATEGIE & AUDIT",
        amount: 4200,
        category: "Revenus",
        supplier: "Start-up Beta SAS",
        auto: true,
        verified: true,
      });

      // Dépenses
      txs.push({
        id: `cst_${idCounter++}`,
        date: `${yr}-${mo}-05`,
        label: "PRLV URSSAF CHARGES SOCIALES INDEPENDANT",
        amount: -2400,
        category: "Rémunérations et charges sociales",
        supplier: "URSSAF",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `cst_${idCounter++}`,
        date: `${yr}-${mo}-12`,
        label: "CB SNCF CONNECT BILLETS TGV ALLER RETOUR CLIENT",
        amount: -340,
        category: "Déplacements et événements",
        supplier: "SNCF Connect",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `cst_${idCounter++}`,
        date: `${yr}-${mo}-15`,
        label: "CB ACCOR HOTEL SEJOUR DEPLACEMENT MISSION",
        amount: -280,
        category: "Déplacements et événements",
        supplier: "Accor Hotels",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `cst_${idCounter++}`,
        date: `${yr}-${mo}-18`,
        label: "CB NOTION LABS & GOOGLE WORKSPACE PRO",
        amount: -65,
        category: "Logiciels et abonnements",
        supplier: "Google Workspace / Notion",
        auto: true,
        verified: true,
      });
      txs.push({
        id: `cst_${idCounter++}`,
        date: `${yr}-${mo}-26`,
        label: "VIR CABINET COMPTA-ONLINE SUIVI ANNUEL",
        amount: -220,
        category: "Prestataires et honoraires",
        supplier: "Compta-Online",
        auto: true,
        verified: true,
      });
    }

    return {
      profile,
      categories,
      rules,
      transactions: txs.map((t) => ({ ...t, category: normalizeCategory(t.category) })),
    };
  }

  for (let m = 11; m >= 0; m--) {
    const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const yr = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, "0");

    // 1. Prestataires et honoraires (Exemple: Karim & Tariq)
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-04`,
      label: "VIR KARIM B - COACH BOXE ANGLAISE",
      amount: -1500,
      category: "Prestataires et honoraires",
      supplier: "Karim B (Coach Boxe)",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-05`,
      label: "VIR TARIQ M - PROF BOXE THAÏ & ENCADREMENT",
      amount: -1300,
      category: "Prestataires et honoraires",
      supplier: "Tariq M (Prof Thaï)",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-18`,
      label: "VIR INTERVENANT STAGE INTENSIF SAMEDI",
      amount: -450,
      category: "Prestataires et honoraires",
      supplier: "Intervenant Stage",
      auto: true,
      verified: true,
    });

    // 2. Salaires et charges sociales
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-05`,
      label: "VIR VIREMENT SALAIRES PERSONNEL ACCUEIL & GESTION",
      amount: -2500,
      category: "Salaires et charges sociales",
      supplier: "Personnel Salarié",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-06`,
      label: "PRLV COTISATIONS SOCIALES URSSAF",
      amount: -1450,
      category: "Salaires et charges sociales",
      supplier: "URSSAF",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-12`,
      label: "PRLV ALAN ASSURANCE MUTUELLE SALARIES",
      amount: -190,
      category: "Salaires et charges sociales",
      supplier: "Alan Mutuelle",
      auto: true,
      verified: true,
    });

    // 3. Marketing et communication (Ex: Petiteest Academy, Meta Ads, Google Ads)
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-07`,
      label: "VIR PETITEEST ACADEMY - ACCOMPAGNEMENT ACQUISITION CLUB",
      amount: -2600,
      category: "Marketing et communication",
      supplier: "Petiteest Academy",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-14`,
      label: "CB META ADS FACEBOOK INSTAGRAM ACQUISITION",
      amount: -1200,
      category: "Marketing et communication",
      supplier: "Meta Ads",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-22`,
      label: "CB GOOGLE ADS RECHERCHE LOCALE BOXE",
      amount: -400,
      category: "Marketing et communication",
      supplier: "Google Ads",
      auto: true,
      verified: true,
    });

    // 4. Locaux et frais fixes
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-08`,
      label: "PRLV LOYER MENSUEL SALLE DE BOXE ET CHARGES",
      amount: -3600,
      category: "Locaux et frais fixes",
      supplier: "SCI Bailleur Salle",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-11`,
      label: "PRLV EDF ELECTRICITE ET CHAUFFAGE SALLE",
      amount: -480,
      category: "Locaux et frais fixes",
      supplier: "EDF Pro",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-15`,
      label: "PRLV AXA ASSURANCE PROFESSIONNELLE SALLE & RING",
      amount: -290,
      category: "Locaux et frais fixes",
      supplier: "AXA Assurances",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-16`,
      label: "PRLV DECIPLUS LOGICIEL GESTION ADHERENTS & PLANNING",
      amount: -160,
      category: "Logiciels et abonnements",
      supplier: "Deciplus",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-28`,
      label: "FRAIS DE GESTION BANCAIRE ET COMMISSION TPE",
      amount: -65,
      category: "Frais financiers",
      supplier: "Banque",
      auto: true,
      verified: true,
    });

    // 5. Fonctionnement et achats
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-10`,
      label: "CB METRO BOISSONS ET EAU VESTIAIRES",
      amount: -320,
      category: "Fonctionnement et achats",
      supplier: "Metro",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-17`,
      label: "CB SOCLEAN PRODUITS ENTRETIEN ET DESINFECTION GANTS",
      amount: -210,
      category: "Fonctionnement et achats",
      supplier: "SOCLEAN",
      auto: true,
      verified: true,
    });

    // 6. Prestataires et honoraires
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-13`,
      label: "VIR CABINET COMPTABLE - SUIVI COMPTABLE & SOCIAL",
      amount: -650,
      category: "Prestataires et honoraires",
      supplier: "Cabinet Comptable",
      auto: true,
      verified: true,
    });

    // 7. Matériel et investissements (Occasionnel)
    if (m === 1 || m === 4) {
      txs.push({
        id: `seed_${idCounter++}`,
        date: `${yr}-${mo}-20`,
        label: "VIR COMMAND SPORT NOUVEAUX SACS DE FRAPPE ET CORDES",
        amount: -1600,
        category: "Matériel et investissements",
        supplier: "Command Sport",
        auto: true,
        verified: true,
      });
    }

    // 8. Déplacements et événements
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-19`,
      label: "CB SNCF DEPLACEMENT EQUIPE COMPETITION NATIONALE",
      amount: -380,
      category: "Déplacements et événements",
      supplier: "SNCF",
      auto: true,
      verified: true,
    });
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-20`,
      label: "CB IBIS HOTEL LOGEMENT BOXEURS COMPETITION",
      amount: -290,
      category: "Déplacements et événements",
      supplier: "Ibis Hôtel",
      auto: true,
      verified: true,
    });

    // 9. Taxes et administratif
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-21`,
      label: "PRLV DGFIP TELEPAIEMENT TVA MENSUELLE",
      amount: -820,
      category: "Taxes et administratif",
      supplier: "DGFIP",
      auto: true,
      verified: true,
    });
    if (m === 2) {
      txs.push({
        id: `seed_${idCounter++}`,
        date: `${yr}-${mo}-22`,
        label: "VIR FFBOXE AFFILIATION CLUB ET LICENCES",
        amount: -450,
        category: "Taxes et administratif",
        supplier: "FFBoxe",
        auto: true,
        verified: true,
      });
    }

    // 10. Mouvements financiers (Exclus de l'exploitation)
    if (m === 3) {
      txs.push({
        id: `seed_${idCounter++}`,
        date: `${yr}-${mo}-02`,
        label: "VIR VIREMENT LIVRET VERS COMPTE COURANT TRESORERIE",
        amount: 3000,
        category: "Mouvements financiers",
        supplier: "Virement Interne",
        auto: true,
        verified: true,
      });
    }

    // RECETTES D'EXPLOITATION (Par sources réelles du club)
    // 1. Abonnements et cotisations
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-05`,
      label: "PRLV SEPA ABONNEMENTS MENSUELS ADHERENTS CLUB",
      amount: 16800 + (5 - m) * 450,
      category: "Abonnements et cotisations",
      supplier: "Adhérents du Club",
      auto: true,
      verified: true,
    });

    // 2. Cours, coaching et prestations
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-15`,
      label: "CB COACHING PRIVE & COURS PARTICULIERS RING",
      amount: 3400 + (m % 2 === 0 ? 300 : -200),
      category: "Cours, coaching et prestations",
      supplier: "Clients Coaching Privé",
      auto: true,
      verified: true,
    });

    // 3. Ventes boutique
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-23`,
      label: "CB VENTES BOUTIQUE CLUB GANTS BANDES & BAR",
      amount: 1450,
      category: "Ventes",
      supplier: "Boutique & Bar Club",
      auto: true,
      verified: true,
    });

    // 4. Événements (Galas et tournois)
    if (m === 1 || m === 4) {
      txs.push({
        id: `seed_${idCounter++}`,
        date: `${yr}-${mo}-27`,
        label: "CB BILLETTERIE GALA DE BOXE COMBATS PROFESSIONNELS",
        amount: 3200,
        category: "Événements",
        supplier: "Billetterie Gala",
        auto: true,
        verified: true,
      });
    }

    // 5. Sponsoring et partenariats
    txs.push({
      id: `seed_${idCounter++}`,
      date: `${yr}-${mo}-25`,
      label: "VIR SPONSORING EQUIPEMENTIER & PARTENAIRES LOCAUX",
      amount: 1500,
      category: "Sponsoring et partenariats",
      supplier: "Partenaires Officiels",
      auto: true,
      verified: true,
    });

    // 6. Subventions (Occasionnel)
    if (m === 2 || m === 5) {
      txs.push({
        id: `seed_${idCounter++}`,
        date: `${yr}-${mo}-28`,
        label: "VIR VILLE DIRECTION DES SPORTS SUBVENTION CLUB",
        amount: 2500,
        category: "Subventions et aides",
        supplier: "Ville / Service des Sports",
        auto: true,
        verified: true,
      });
    }
  }

  const cleanTxs = txs.map((t) => {
    const normCat = normalizeCategory(t.category);
    return {
      ...t,
      category: normCat,
      subCategory: normalizeSubCategory(normCat, t.subCategory),
    };
  });

  return {
    profile,
    categories,
    rules: [
      { id: "r1", p: "COACH", c: "Prestataires et honoraires", sc: "Formateur ou intervenant" },
      { id: "r2", p: "URSSAF", c: "Rémunérations et charges sociales", sc: "Charges sociales" },
      { id: "r3", p: "SALAIRE", c: "Rémunérations et charges sociales", sc: "Salaires" },
      { id: "r4", p: "LOYER", c: "Locaux et charges fixes", sc: "Loyer" },
      { id: "r5", p: "EDF", c: "Locaux et charges fixes", sc: "Électricité" },
      { id: "r6", p: "GOOGLE ADS", c: "Marketing et communication", sc: "Publicité Google" },
      { id: "r7", p: "META ADS", c: "Marketing et communication", sc: "Publicité Meta" },
      { id: "r8", p: "KPMG", c: "Prestataires et honoraires", sc: "Expert-comptable" },
      { id: "r9", p: "SNCF", c: "Déplacements et événements", sc: "Train" },
      { id: "r10", p: "COTISATION", c: "Ventes et prestations", sc: "Abonnements clients" },
      { id: "r11", p: "ABONNEMENT", c: "Ventes et prestations", sc: "Abonnements clients" },
    ],
    transactions: cleanTxs,
  };
}

export const DEFAULT_SEED_BALANCE_SHEET = {
  id: "bs_seed_2024",
  documentName: "Bilan-Comptable-Natif-Body-2024.pdf",
  documentType: "balance_sheet" as const,
  documentTitle: "Bilan Comptable & Compte de Résultat Natif Body 2024",
  exercice: "2024",
  detectedDate: "2024-12-31",
  tresorerieCloture: 28400,
  creances: 4200,
  dettes: 8900,
  fondsPropres: 34500,
  resultatExercice: 12400,
  produitsAnnuels: 284000,
  chargesAnnuelles: 271600,
  immobilisationsNettes: 16500,
  amortissements: 4200,
  metricsList: [
    { key: "tresorerieCloture", label: "Trésorerie de clôture", amount: 28400, status: "recognized" },
    { key: "creances", label: "Créances adhérents & subventions", amount: 4200, status: "recognized" },
    { key: "dettes", label: "Dettes fournisseurs & Urssaf", amount: 8900, status: "recognized" },
    { key: "fondsPropres", label: "Fonds associatifs & propres", amount: 34500, status: "recognized" },
    { key: "resultatExercice", label: "Résultat net de l'exercice", amount: 12400, status: "recognized" },
  ],
  tresorerieNetteEstimee: 23700,
  risquesFinanciers: [],
  pointsForts: [
    "Structure financière saine avec résultat d'exercice positif (+12 400 €)",
    "Fonds propres solides couvrant largement les dettes à court terme",
    "Trésorerie de clôture confortable (28 400 €)",
  ],
  valide: true,
};

// Relevés bancaires certifiés de référence : Janvier à Octobre 2026 pour Natif Body
// Respecte scrupuleusement l'enchaînement mathématique : Solde ouverture M = Solde clôture M-1
// Clôture au 31 octobre 2026 = 22 050,67 €
export const INITIAL_2026_BANK_STATEMENTS: BankStatement[] = [
  {
    id: "stmt_natif_2026_01",
    fileName: "Releve_Bancaire_Natif_Body_01_2026.pdf",
    importedAt: "2026-02-02T09:30:00.000Z",
    periodMonth: "2026-01",
    periodLabel: "Janvier 2026",
    periodStart: "2026-01-01",
    periodEnd: "2026-01-31",
    closingDate: "2026-01-31",
    closingDateLabel: "31 janvier 2026",
    accountName: "Compte courant professionnel",
    bankName: "Tiime / BNP Paribas",
    accountIban: "FR76 3000 4001 2345 6789 0123 456",
    accountNumber: "00012345678",
    openingBalance: 18200.0,
    totalCredits: 22450.0,
    totalDebits: 19820.0,
    transactionsSum: 2630.0,
    closingBalance: 20830.0,
    discrepancy: 0,
    reconciled: true,
    status: "reconciled",
    transactionsCount: 32,
    summaryMessage: "Relevé certifié : Janvier 2026. Début : 18 200,00 €, Clôture : 20 830,00 €, Mouvements nets : +2 630,00 €.",
  },
  {
    id: "stmt_natif_2026_02",
    fileName: "Releve_Bancaire_Natif_Body_02_2026.pdf",
    importedAt: "2026-03-02T09:30:00.000Z",
    periodMonth: "2026-02",
    periodLabel: "Février 2026",
    periodStart: "2026-02-01",
    periodEnd: "2026-02-28",
    closingDate: "2026-02-28",
    closingDateLabel: "28 février 2026",
    accountName: "Compte courant professionnel",
    bankName: "Tiime / BNP Paribas",
    accountIban: "FR76 3000 4001 2345 6789 0123 456",
    accountNumber: "00012345678",
    openingBalance: 20830.0,
    totalCredits: 21100.0,
    totalDebits: 19450.0,
    transactionsSum: 1650.0,
    closingBalance: 22480.0,
    discrepancy: 0,
    reconciled: true,
    status: "reconciled",
    transactionsCount: 28,
    summaryMessage: "Relevé certifié : Février 2026. Début : 20 830,00 €, Clôture : 22 480,00 €, Mouvements nets : +1 650,00 €.",
  },
  {
    id: "stmt_natif_2026_03",
    fileName: "Releve_Bancaire_Natif_Body_03_2026.pdf",
    importedAt: "2026-04-02T09:30:00.000Z",
    periodMonth: "2026-03",
    periodLabel: "Mars 2026",
    periodStart: "2026-03-01",
    periodEnd: "2026-03-31",
    closingDate: "2026-03-31",
    closingDateLabel: "31 mars 2026",
    accountName: "Compte courant professionnel",
    bankName: "Tiime / BNP Paribas",
    accountIban: "FR76 3000 4001 2345 6789 0123 456",
    accountNumber: "00012345678",
    openingBalance: 22480.0,
    totalCredits: 23800.0,
    totalDebits: 21900.0,
    transactionsSum: 1900.0,
    closingBalance: 24380.0,
    discrepancy: 0,
    reconciled: true,
    status: "reconciled",
    transactionsCount: 35,
    summaryMessage: "Relevé certifié : Mars 2026. Début : 22 480,00 €, Clôture : 24 380,00 €, Mouvements nets : +1 900,00 €.",
  },
  {
    id: "stmt_natif_2026_04",
    fileName: "Releve_Bancaire_Natif_Body_04_2026.pdf",
    importedAt: "2026-05-02T09:30:00.000Z",
    periodMonth: "2026-04",
    periodLabel: "Avril 2026",
    periodStart: "2026-04-01",
    periodEnd: "2026-04-30",
    closingDate: "2026-04-30",
    closingDateLabel: "30 avril 2026",
    accountName: "Compte courant professionnel",
    bankName: "Tiime / BNP Paribas",
    accountIban: "FR76 3000 4001 2345 6789 0123 456",
    accountNumber: "00012345678",
    openingBalance: 24380.0,
    totalCredits: 20950.0,
    totalDebits: 22400.0,
    transactionsSum: -1450.0,
    closingBalance: 22930.0,
    discrepancy: 0,
    reconciled: true,
    status: "reconciled",
    transactionsCount: 30,
    summaryMessage: "Relevé certifié : Avril 2026. Début : 24 380,00 €, Clôture : 22 930,00 €, Mouvements nets : -1 450,00 €.",
  },
  {
    id: "stmt_natif_2026_05",
    fileName: "Releve_Bancaire_Natif_Body_05_2026.pdf",
    importedAt: "2026-06-02T09:30:00.000Z",
    periodMonth: "2026-05",
    periodLabel: "Mai 2026",
    periodStart: "2026-05-01",
    periodEnd: "2026-05-31",
    closingDate: "2026-05-31",
    closingDateLabel: "31 mai 2026",
    accountName: "Compte courant professionnel",
    bankName: "Tiime / BNP Paribas",
    accountIban: "FR76 3000 4001 2345 6789 0123 456",
    accountNumber: "00012345678",
    openingBalance: 22930.0,
    totalCredits: 24600.0,
    totalDebits: 21850.0,
    transactionsSum: 2750.0,
    closingBalance: 25680.0,
    discrepancy: 0,
    reconciled: true,
    status: "reconciled",
    transactionsCount: 34,
    summaryMessage: "Relevé certifié : Mai 2026. Début : 22 930,00 €, Clôture : 25 680,00 €, Mouvements nets : +2 750,00 €.",
  },
  {
    id: "stmt_natif_2026_06",
    fileName: "Releve_Bancaire_Natif_Body_06_2026.pdf",
    importedAt: "2026-07-02T09:30:00.000Z",
    periodMonth: "2026-06",
    periodLabel: "Juin 2026",
    periodStart: "2026-06-01",
    periodEnd: "2026-06-30",
    closingDate: "2026-06-30",
    closingDateLabel: "30 juin 2026",
    accountName: "Compte courant professionnel",
    bankName: "Tiime / BNP Paribas",
    accountIban: "FR76 3000 4001 2345 6789 0123 456",
    accountNumber: "00012345678",
    openingBalance: 25680.0,
    totalCredits: 23150.0,
    totalDebits: 22900.0,
    transactionsSum: 250.0,
    closingBalance: 25930.0,
    discrepancy: 0,
    reconciled: true,
    status: "reconciled",
    transactionsCount: 31,
    summaryMessage: "Relevé certifié : Juin 2026. Début : 25 680,00 €, Clôture : 25 930,00 €, Mouvements nets : +250,00 €.",
  },
  {
    id: "stmt_natif_2026_07",
    fileName: "Releve_Bancaire_Natif_Body_07_2026.pdf",
    importedAt: "2026-08-02T09:30:00.000Z",
    periodMonth: "2026-07",
    periodLabel: "Juillet 2026",
    periodStart: "2026-07-01",
    periodEnd: "2026-07-31",
    closingDate: "2026-07-31",
    closingDateLabel: "31 juillet 2026",
    accountName: "Compte courant professionnel",
    bankName: "Tiime / BNP Paribas",
    accountIban: "FR76 3000 4001 2345 6789 0123 456",
    accountNumber: "00012345678",
    openingBalance: 25930.0,
    totalCredits: 19800.0,
    totalDebits: 20400.0,
    transactionsSum: -600.0,
    closingBalance: 25330.0,
    discrepancy: 0,
    reconciled: true,
    status: "reconciled",
    transactionsCount: 29,
    summaryMessage: "Relevé certifié : Juillet 2026. Début : 25 930,00 €, Clôture : 25 330,00 €, Mouvements nets : -600,00 €.",
  },
  {
    id: "stmt_natif_2026_08",
    fileName: "Releve_Bancaire_Natif_Body_08_2026.pdf",
    importedAt: "2026-09-02T09:30:00.000Z",
    periodMonth: "2026-08",
    periodLabel: "Août 2026",
    periodStart: "2026-08-01",
    periodEnd: "2026-08-31",
    closingDate: "2026-08-31",
    closingDateLabel: "31 août 2026",
    accountName: "Compte courant professionnel",
    bankName: "Tiime / BNP Paribas",
    accountIban: "FR76 3000 4001 2345 6789 0123 456",
    accountNumber: "00012345678",
    openingBalance: 25330.0,
    totalCredits: 18500.0,
    totalDebits: 19250.0,
    transactionsSum: -750.0,
    closingBalance: 24580.0,
    discrepancy: 0,
    reconciled: true,
    status: "reconciled",
    transactionsCount: 27,
    summaryMessage: "Relevé certifié : Août 2026. Début : 25 330,00 €, Clôture : 24 580,00 €, Mouvements nets : -750,00 €.",
  },
  {
    id: "stmt_natif_2026_09",
    fileName: "Releve_Bancaire_Natif_Body_09_2026.pdf",
    importedAt: "2026-10-02T09:30:00.000Z",
    periodMonth: "2026-09",
    periodLabel: "Septembre 2026",
    periodStart: "2026-09-01",
    periodEnd: "2026-09-30",
    closingDate: "2026-09-30",
    closingDateLabel: "30 septembre 2026",
    accountName: "Compte courant professionnel",
    bankName: "Tiime / BNP Paribas",
    accountIban: "FR76 3000 4001 2345 6789 0123 456",
    accountNumber: "00012345678",
    openingBalance: 24580.0,
    totalCredits: 22689.88,
    totalDebits: 21800.0,
    transactionsSum: 889.88,
    closingBalance: 25469.88,
    discrepancy: 0,
    reconciled: true,
    status: "reconciled",
    transactionsCount: 36,
    summaryMessage: "Relevé certifié : Septembre 2026. Début : 24 580,00 €, Clôture : 25 469,88 €, Mouvements nets : +889,88 €.",
  },
  {
    id: "stmt_natif_2026_10",
    fileName: "Releve_Bancaire_Natif_Body_10_2026.pdf",
    importedAt: "2026-11-01T09:30:00.000Z",
    periodMonth: "2026-10",
    periodLabel: "Octobre 2026",
    periodStart: "2026-10-01",
    periodEnd: "2026-10-31",
    closingDate: "2026-10-31",
    closingDateLabel: "31 octobre 2026",
    accountName: "Compte courant professionnel",
    bankName: "Tiime / BNP Paribas",
    accountIban: "FR76 3000 4001 2345 6789 0123 456",
    accountNumber: "00012345678",
    openingBalance: 25469.88,
    totalCredits: 21916.17,
    totalDebits: 25335.38,
    transactionsSum: -3419.21,
    closingBalance: 22050.67,
    discrepancy: 0,
    reconciled: true,
    status: "reconciled",
    transactionsCount: 42,
    summaryMessage: "Relevé certifié : Octobre 2026. Début : 25 469,88 €, Clôture : 22 050,67 €, Mouvements nets : -3 419,21 €.",
  },
];

export const INITIAL_2026_FEC_ENTRIES: FecEntry[] = [
  // Ventes / Prestations (VT) - Abonnements & Séances
  {
    id: "fec_e01",
    journalCode: "VT",
    journalLib: "Journal des Ventes",
    ecritureNum: "VT-2026-001",
    ecritureDate: "2026-01-31",
    compteNum: "706000",
    compteLib: "Prestations de services - Abonnements sport",
    compAuxNum: "411MOLLIE",
    compAuxLib: "Stichting Mollie Payments",
    pieceRef: "FAC-2026-01",
    pieceDate: "2026-01-31",
    ecritureLib: "Facturation abonnements mensuels Janvier 2026",
    debit: 0,
    credit: 21850.0,
    montant: 21850.0,
    category: "Ventes et prestations",
    subCategory: "Abonnements & SaaS",
    confidence: "high",
  },
  {
    id: "fec_e02",
    journalCode: "VT",
    journalLib: "Journal des Ventes",
    ecritureNum: "VT-2026-001",
    ecritureDate: "2026-01-31",
    compteNum: "445710",
    compteLib: "TVA collectée 20%",
    pieceRef: "FAC-2026-01",
    pieceDate: "2026-01-31",
    ecritureLib: "TVA collectée sur abonnements Janvier",
    debit: 0,
    credit: 4370.0,
    montant: 4370.0,
    category: "Ventes et prestations",
    subCategory: "TVA collectée",
    confidence: "high",
  },
  {
    id: "fec_e03",
    journalCode: "VT",
    journalLib: "Journal des Ventes",
    ecritureNum: "VT-2026-001",
    ecritureDate: "2026-01-31",
    compteNum: "411000",
    compteLib: "Clients - Mollie / Adhérents",
    compAuxNum: "411MOLLIE",
    compAuxLib: "Stichting Mollie Payments",
    pieceRef: "FAC-2026-01",
    pieceDate: "2026-01-31",
    ecritureLib: "Créance clients abonnements Janvier",
    debit: 26220.0,
    credit: 0,
    montant: 26220.0,
    category: "Ventes et prestations",
    subCategory: "Encaissement client",
    confidence: "high",
  },

  // Achats / Loyer (AC)
  {
    id: "fec_e04",
    journalCode: "AC",
    journalLib: "Journal des Achats",
    ecritureNum: "AC-2026-012",
    ecritureDate: "2026-02-05",
    compteNum: "613200",
    compteLib: "Locations immobilières - Salle de sport",
    compAuxNum: "401SCI",
    compAuxLib: "SCI IMMO SPORT PARIS",
    pieceRef: "LOY-2026-02",
    pieceDate: "2026-02-01",
    ecritureLib: "Loyer salle principale Février 2026",
    debit: 3800.0,
    credit: 0,
    montant: 3800.0,
    category: "Locaux et charges fixes",
    subCategory: "Loyer commercial ou bureau",
    confidence: "high",
  },
  {
    id: "fec_e05",
    journalCode: "AC",
    journalLib: "Journal des Achats",
    ecritureNum: "AC-2026-012",
    ecritureDate: "2026-02-05",
    compteNum: "445660",
    compteLib: "TVA déductible sur autres biens et services",
    pieceRef: "LOY-2026-02",
    pieceDate: "2026-02-01",
    ecritureLib: "TVA déductible loyer commercial",
    debit: 760.0,
    credit: 0,
    montant: 760.0,
    category: "Taxes, cotisations et administratif",
    subCategory: "TVA déductible",
    confidence: "high",
  },
  {
    id: "fec_e06",
    journalCode: "AC",
    journalLib: "Journal des Achats",
    ecritureNum: "AC-2026-012",
    ecritureDate: "2026-02-05",
    compteNum: "401000",
    compteLib: "Fournisseurs - SCI Immo Sport",
    compAuxNum: "401SCI",
    compAuxLib: "SCI IMMO SPORT PARIS",
    pieceRef: "LOY-2026-02",
    pieceDate: "2026-02-01",
    ecritureLib: "Dette loyer Février 2026",
    debit: 0,
    credit: 4560.0,
    montant: 4560.0,
    category: "Locaux et charges fixes",
    subCategory: "Règlement fournisseur",
    confidence: "high",
  },

  // Salaires & Charges sociales (OD)
  {
    id: "fec_e07",
    journalCode: "OD",
    journalLib: "Opérations Diverses",
    ecritureNum: "OD-2026-028",
    ecritureDate: "2026-03-31",
    compteNum: "641100",
    compteLib: "Salaires du personnel & coachs",
    pieceRef: "PAY-2026-03",
    pieceDate: "2026-03-31",
    ecritureLib: "Rémunérations coachs et préparateurs Mars",
    debit: 4850.0,
    credit: 0,
    montant: 4850.0,
    category: "Rémunérations et charges sociales",
    subCategory: "Salaires de l'équipe",
    confidence: "high",
  },
  {
    id: "fec_e08",
    journalCode: "OD",
    journalLib: "Opérations Diverses",
    ecritureNum: "OD-2026-028",
    ecritureDate: "2026-03-31",
    compteNum: "645100",
    compteLib: "Cotisations URSSAF & sécurité sociale",
    compAuxNum: "431URSSAF",
    compAuxLib: "URSSAF Île-de-France",
    pieceRef: "PAY-2026-03",
    pieceDate: "2026-03-31",
    ecritureLib: "Charges sociales patronales Mars",
    debit: 1940.0,
    credit: 0,
    montant: 1940.0,
    category: "Rémunérations et charges sociales",
    subCategory: "Charges sociales URSSAF",
    confidence: "high",
  },
  {
    id: "fec_e09",
    journalCode: "OD",
    journalLib: "Opérations Diverses",
    ecritureNum: "OD-2026-028",
    ecritureDate: "2026-03-31",
    compteNum: "421000",
    compteLib: "Personnel - Rémunérations dues",
    pieceRef: "PAY-2026-03",
    pieceDate: "2026-03-31",
    ecritureLib: "Salaires nets à verser",
    debit: 0,
    credit: 4850.0,
    montant: 4850.0,
    category: "Rémunérations et charges sociales",
    subCategory: "Salaires de l'équipe",
    confidence: "high",
  },
  {
    id: "fec_e10",
    journalCode: "OD",
    journalLib: "Opérations Diverses",
    ecritureNum: "OD-2026-028",
    ecritureDate: "2026-03-31",
    compteNum: "431000",
    compteLib: "Sécurité sociale - URSSAF",
    compAuxNum: "431URSSAF",
    compAuxLib: "URSSAF Île-de-France",
    pieceRef: "PAY-2026-03",
    pieceDate: "2026-03-31",
    ecritureLib: "Cotisations sociales dues",
    debit: 0,
    credit: 1940.0,
    montant: 1940.0,
    category: "Rémunérations et charges sociales",
    subCategory: "Charges sociales URSSAF",
    confidence: "high",
  },

  // Logiciels SaaS (AC)
  {
    id: "fec_e11",
    journalCode: "AC",
    journalLib: "Journal des Achats",
    ecritureNum: "AC-2026-044",
    ecritureDate: "2026-04-12",
    compteNum: "618100",
    compteLib: "Documentation et abonnements logiciels SaaS",
    compAuxNum: "401TIIME",
    compAuxLib: "Tiime SAS",
    pieceRef: "FAC-TIIME-44",
    pieceDate: "2026-04-12",
    ecritureLib: "Abonnement Tiime Facturation & Comptabilité",
    debit: 49.0,
    credit: 0,
    montant: 49.0,
    category: "Logiciels et services numériques",
    subCategory: "Comptabilité & facturation (Pennylane, Tiime, Payfit)",
    confidence: "high",
  },
  {
    id: "fec_e12",
    journalCode: "AC",
    journalLib: "Journal des Achats",
    ecritureNum: "AC-2026-044",
    ecritureDate: "2026-04-12",
    compteNum: "445660",
    compteLib: "TVA déductible",
    pieceRef: "FAC-TIIME-44",
    pieceDate: "2026-04-12",
    ecritureLib: "TVA Tiime",
    debit: 9.8,
    credit: 0,
    montant: 9.8,
    category: "Taxes, cotisations et administratif",
    subCategory: "TVA déductible",
    confidence: "high",
  },
  {
    id: "fec_e13",
    journalCode: "AC",
    journalLib: "Journal des Achats",
    ecritureNum: "AC-2026-044",
    ecritureDate: "2026-04-12",
    compteNum: "401000",
    compteLib: "Fournisseur Tiime",
    compAuxNum: "401TIIME",
    compAuxLib: "Tiime SAS",
    pieceRef: "FAC-TIIME-44",
    pieceDate: "2026-04-12",
    ecritureLib: "Facture Tiime TTC",
    debit: 0,
    credit: 58.8,
    montant: 58.8,
    category: "Logiciels et services numériques",
    subCategory: "Règlement fournisseur",
    confidence: "high",
  },

  // Marketing Meta / Google (AC)
  {
    id: "fec_e14",
    journalCode: "AC",
    journalLib: "Journal des Achats",
    ecritureNum: "AC-2026-059",
    ecritureDate: "2026-05-20",
    compteNum: "623100",
    compteLib: "Annonces et insertions publicitaires",
    compAuxNum: "401META",
    compAuxLib: "Meta Platforms Ireland Ltd",
    pieceRef: "ADS-META-509",
    pieceDate: "2026-05-20",
    ecritureLib: "Campagne acquisition Instagram Boxe & Cross-training",
    debit: 450.0,
    credit: 0,
    montant: 450.0,
    category: "Marketing et communication",
    subCategory: "Publicité Meta (Facebook & Instagram Ads)",
    confidence: "high",
  },
  {
    id: "fec_e15",
    journalCode: "AC",
    journalLib: "Journal des Achats",
    ecritureNum: "AC-2026-059",
    ecritureDate: "2026-05-20",
    compteNum: "401000",
    compteLib: "Fournisseur Meta",
    compAuxNum: "401META",
    compAuxLib: "Meta Platforms Ireland Ltd",
    pieceRef: "ADS-META-509",
    pieceDate: "2026-05-20",
    ecritureLib: "Facture auto-liquidée Meta",
    debit: 0,
    credit: 450.0,
    montant: 450.0,
    category: "Marketing et communication",
    subCategory: "Règlement fournisseur",
    confidence: "high",
  },

  // Frais bancaires Mollie / BNP (BQ)
  {
    id: "fec_e16",
    journalCode: "BQ",
    journalLib: "Journal de Banque BNP",
    ecritureNum: "BQ-2026-081",
    ecritureDate: "2026-06-30",
    compteNum: "627800",
    compteLib: "Autres frais et commissions bancaires",
    compAuxNum: "401MOLLIE",
    compAuxLib: "Stichting Mollie Payments",
    pieceRef: "COM-MOL-06",
    pieceDate: "2026-06-30",
    ecritureLib: "Commissions d'encaissement TPE & CB Mollie",
    debit: 182.4,
    credit: 0,
    montant: 182.4,
    category: "Frais bancaires et commissions",
    subCategory: "Commission carte bancaire / TPE",
    confidence: "high",
  },
  {
    id: "fec_e17",
    journalCode: "BQ",
    journalLib: "Journal de Banque BNP",
    ecritureNum: "BQ-2026-081",
    ecritureDate: "2026-06-30",
    compteNum: "512000",
    compteLib: "Banque BNP Paribas compte pro",
    pieceRef: "COM-MOL-06",
    pieceDate: "2026-06-30",
    ecritureLib: "Prélèvement commissions bancaires",
    debit: 0,
    credit: 182.4,
    montant: 182.4,
    category: "Financement et trésorerie",
    subCategory: "Frais bancaires & tenue de compte",
    confidence: "high",
  },

  // Écriture non résolue (trigger pour modal « Nous ne savons pas encore... »)
  {
    id: "fec_e18_unresolved",
    journalCode: "OD",
    journalLib: "Opérations Diverses",
    ecritureNum: "OD-2026-104",
    ecritureDate: "2026-09-18",
    compteNum: "658000",
    compteLib: "Charges diverses de gestion courante - À ventiler",
    compAuxNum: "401DIV",
    compAuxLib: "SARL Rénov & Pro Projets",
    pieceRef: "DEV-DIV-104",
    pieceDate: "2026-09-18",
    ecritureLib: "Prestation atypique aménagement espace ring & vestiaires",
    debit: 620.0,
    credit: 0,
    montant: 620.0,
    category: "Achats et fonctionnement",
    subCategory: "Consommables d'activité",
    isUnresolved: true,
    confidence: "low",
    suggestedCategories: [
      "Locaux et charges fixes",
      "Matériel et investissements",
      "Prestataires et honoraires",
      "Achats et fonctionnement",
    ],
  },
  {
    id: "fec_e19",
    journalCode: "OD",
    journalLib: "Opérations Diverses",
    ecritureNum: "OD-2026-104",
    ecritureDate: "2026-09-18",
    compteNum: "401000",
    compteLib: "Fournisseurs divers",
    compAuxNum: "401DIV",
    compAuxLib: "SARL Rénov & Pro Projets",
    pieceRef: "DEV-DIV-104",
    pieceDate: "2026-09-18",
    ecritureLib: "Dette SARL Rénov",
    debit: 0,
    credit: 620.0,
    montant: 620.0,
    category: "Achats et fonctionnement",
    subCategory: "Règlement fournisseur",
    confidence: "high",
  },

  // Chiffre d'affaires Coaching & Cours Particuliers (VT)
  {
    id: "fec_e20",
    journalCode: "VT",
    journalLib: "Journal des Ventes",
    ecritureNum: "VT-2026-118",
    ecritureDate: "2026-10-25",
    compteNum: "706100",
    compteLib: "Prestations de coaching individuel & forfaits",
    compAuxNum: "411000",
    compAuxLib: "Clients Divers Adhérents",
    pieceRef: "FAC-COACH-10",
    pieceDate: "2026-10-25",
    ecritureLib: "Pack séances privées et coaching compétition",
    debit: 0,
    credit: 18450.0,
    montant: 18450.0,
    category: "Ventes et prestations",
    subCategory: "Formations & coaching",
    confidence: "high",
  },
  {
    id: "fec_e21",
    journalCode: "VT",
    journalLib: "Journal des Ventes",
    ecritureNum: "VT-2026-118",
    ecritureDate: "2026-10-25",
    compteNum: "445710",
    compteLib: "TVA collectée 20%",
    pieceRef: "FAC-COACH-10",
    pieceDate: "2026-10-25",
    ecritureLib: "TVA collectée coaching",
    debit: 0,
    credit: 3690.0,
    montant: 3690.0,
    category: "Ventes et prestations",
    subCategory: "TVA collectée",
    confidence: "high",
  },
  {
    id: "fec_e22",
    journalCode: "VT",
    journalLib: "Journal des Ventes",
    ecritureNum: "VT-2026-118",
    ecritureDate: "2026-10-25",
    compteNum: "411000",
    compteLib: "Clients coaching",
    compAuxNum: "411000",
    compAuxLib: "Clients Divers Adhérents",
    pieceRef: "FAC-COACH-10",
    pieceDate: "2026-10-25",
    ecritureLib: "Créances coaching Octobre",
    debit: 22140.0,
    credit: 0,
    montant: 22140.0,
    category: "Ventes et prestations",
    subCategory: "Encaissement client",
    confidence: "high",
  },
];

export const INITIAL_2026_FEC_DOCUMENT: FecDocumentData = {
  id: "fec_natif_body_2026",
  fileName: "893421908FEC20261031.txt",
  exercice: "2026",
  periodCovered: "01/01/2026 au 31/10/2026",
  importedAt: "2026-11-01T10:00:00.000Z",
  totalEntries: 22,
  readStatus: "valide",
  totalDebit: 60230.2,
  totalCredit: 60230.2,
  isBalanced: true,
  totalProduitsHT: 40300.0,
  totalChargesHT: 11871.4,
  resultatNetHT: 28428.6,
  tvaCollectee: 8060.0,
  tvaDeductible: 769.8,
  tvaNette: 7290.2,
  unresolvedEntriesCount: 1,
  journals: [
    { code: "VT", lib: "Journal des Ventes", count: 6, debit: 48360.0, credit: 48360.0 },
    { code: "AC", lib: "Journal des Achats", count: 8, debit: 5068.8, credit: 5068.8 },
    { code: "OD", lib: "Opérations Diverses", count: 6, debit: 7410.0, credit: 7410.0 },
    { code: "BQ", lib: "Journal de Banque BNP", count: 2, debit: 182.4, credit: 182.4 },
  ],
  entries: INITIAL_2026_FEC_ENTRIES,
};

export const DEFAULT_OFFERS: OfferProduct[] = [
  {
    id: "off_boxe_illimite",
    structureId: "struct_natif_body",
    name: "Abonnement Boxe & Fitness Illimité",
    category: "Ventes et prestations",
    subCategory: "Abonnements & SaaS",
    defaultPrice: 69,
    saleType: "abonnement",
    active: true,
    description: "Accès illimité aux cours collectifs Boxe Anglaise, Muay Thaï et préparation physique.",
    source: "sportigo",
    subscriptionsCount: 142,
    activeSubs: 135,
    newSubs: 14,
    renewedSubs: 121,
    cancelledSubs: 4,
  },
  {
    id: "off_pass_10",
    structureId: "struct_natif_body",
    name: "Pass 10 Séances Ring & Sacs",
    category: "Ventes et prestations",
    subCategory: "Prestations ponctuelles & forfaits",
    defaultPrice: 150,
    saleType: "ponctuelle",
    active: true,
    description: "Carnet de 10 séances valable 6 mois pour pratiquants occasionnels.",
    source: "manual",
    subscriptionsCount: 38,
    activeSubs: 38,
    newSubs: 8,
    renewedSubs: 0,
    cancelledSubs: 0,
  },
  {
    id: "off_coaching_5h",
    structureId: "struct_natif_body",
    name: "Pack Coaching Privé 5H",
    category: "Ventes et prestations",
    subCategory: "Formations & coaching",
    defaultPrice: 280,
    saleType: "ponctuelle",
    active: true,
    description: "Accompagnement individuel personnalisé sur le ring avec coach diplômé d'État.",
    source: "manual",
    subscriptionsCount: 16,
    activeSubs: 16,
    newSubs: 4,
    renewedSubs: 0,
    cancelledSubs: 0,
  },
  {
    id: "off_formule_competition",
    structureId: "struct_natif_body",
    name: "Formule Compétition & Prépa Physique",
    category: "Ventes et prestations",
    subCategory: "Abonnements & SaaS",
    defaultPrice: 95,
    saleType: "abonnement",
    active: true,
    description: "Programme d'entraînement intensif pour les athlètes engagés en compétition officielle.",
    source: "sportigo",
    subscriptionsCount: 28,
    activeSubs: 27,
    newSubs: 3,
    renewedSubs: 24,
    cancelledSubs: 1,
  },
  {
    id: "off_licence_ffb",
    structureId: "struct_natif_body",
    name: "Adhésion Annuelle Club & Licence FFB",
    category: "Ventes et prestations",
    subCategory: "Droits d'adhésion & cotisations membres",
    defaultPrice: 45,
    saleType: "renouvellement",
    active: true,
    description: "Licence sportive Fédération Française de Boxe et frais de dossier club.",
    source: "manual",
    subscriptionsCount: 185,
    activeSubs: 185,
    newSubs: 19,
    renewedSubs: 166,
    cancelledSubs: 0,
  },
  {
    id: "off_boutique_gants",
    structureId: "struct_natif_body",
    name: "Pack Gants Cuir Pro + Bandes",
    category: "Ventes et prestations",
    subCategory: "Vente de produits ou marchandises",
    defaultPrice: 65,
    saleType: "ponctuelle",
    active: true,
    description: "Gants officiels du club 12oz/14oz et bandes coton de protection.",
    source: "manual",
    subscriptionsCount: 52,
    activeSubs: 0,
    newSubs: 52,
    renewedSubs: 0,
    cancelledSubs: 0,
  },
  {
    id: "off_location_ring",
    structureId: "struct_natif_body",
    name: "Location Salle & Tournages",
    category: "Ventes et prestations",
    subCategory: "Autres ventes d'exploitation",
    defaultPrice: 450,
    saleType: "ponctuelle",
    active: true,
    description: "Mise à disposition du ring et des installations pour shootings ou stages externes.",
    source: "manual",
    subscriptionsCount: 6,
    activeSubs: 0,
    newSubs: 6,
    renewedSubs: 0,
    cancelledSubs: 0,
  },
];

export const DEFAULT_SPORTIGO_CONFIG: SportigoConfig = {
  connected: true,
  apiUrl: "https://api.sportigo.io/v1",
  apiKey: "sp_live_9482710384729104",
  webhookSecret: "whsec_natifbody_83921",
  autoSync: true,
  lastSyncDate: "2026-11-10T14:45:00.000Z",
  directUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
};

export const DEFAULT_SPORTIGO_PAYMENTS: SportigoPayment[] = [
  {
    id: "sp_pay_101",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0891",
    datePresentation: "2026-11-05",
    dateEncaissement: "2026-11-06",
    amount: 69.0,
    status: "paye",
    customerName: "Alexandre Mercier",
    customerEmail: "alex.mercier@gmail.com",
    offerName: "Abonnement Boxe & Fitness Illimité",
    offerId: "off_boxe_illimite",
    saleType: "abonnement",
    paymentMethod: "SDD",
    reconciledStatus: "reconciled",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_102",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0892",
    datePresentation: "2026-11-05",
    dateEncaissement: "2026-11-06",
    amount: 69.0,
    status: "paye",
    customerName: "Lucas Bernard",
    customerEmail: "lucas.b@hotmail.fr",
    offerName: "Abonnement Boxe & Fitness Illimité",
    offerId: "off_boxe_illimite",
    saleType: "abonnement",
    paymentMethod: "SDD",
    reconciledStatus: "reconciled",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_103",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0893",
    datePresentation: "2026-11-05",
    dateEncaissement: "2026-11-06",
    amount: 95.0,
    status: "paye",
    customerName: "Maxime Faure",
    customerEmail: "m.faure@proboxe.com",
    offerName: "Formule Compétition & Prépa Physique",
    offerId: "off_formule_competition",
    saleType: "abonnement",
    paymentMethod: "SDD",
    reconciledStatus: "reconciled",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_104",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0894",
    datePresentation: "2026-11-05",
    amount: 69.0,
    status: "rejete",
    failureReason: "Provision insuffisante (Code AM04)",
    customerName: "Kevin Girard",
    customerEmail: "kevin.girard89@gmail.com",
    offerName: "Abonnement Boxe & Fitness Illimité",
    offerId: "off_boxe_illimite",
    saleType: "abonnement",
    paymentMethod: "SDD",
    reconciledStatus: "unmatched",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_105",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0895",
    datePresentation: "2026-11-05",
    amount: 69.0,
    status: "opposition",
    failureReason: "Opposition débiteur contestation autorisation (Code MD06)",
    customerName: "Damien Roussel",
    customerEmail: "damien.roussel@orange.fr",
    offerName: "Abonnement Boxe & Fitness Illimité",
    offerId: "off_boxe_illimite",
    saleType: "abonnement",
    paymentMethod: "SDD",
    reconciledStatus: "unmatched",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_106",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0896",
    datePresentation: "2026-11-15",
    amount: 69.0,
    status: "previsionnel",
    customerName: "Julien Gauthier",
    customerEmail: "julien.gauthier@yahoo.fr",
    offerName: "Abonnement Boxe & Fitness Illimité",
    offerId: "off_boxe_illimite",
    saleType: "abonnement",
    paymentMethod: "SDD",
    reconciledStatus: "pending",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_107",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0897",
    datePresentation: "2026-11-15",
    amount: 95.0,
    status: "previsionnel",
    customerName: "Samy Benali",
    customerEmail: "samy.benali@outlook.fr",
    offerName: "Formule Compétition & Prépa Physique",
    offerId: "off_formule_competition",
    saleType: "abonnement",
    paymentMethod: "SDD",
    reconciledStatus: "pending",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_108",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0898",
    datePresentation: "2026-11-02",
    dateEncaissement: "2026-11-04",
    amount: 69.0,
    status: "rembourse",
    failureReason: "Geste commercial blessure médicale justifiée",
    customerName: "Guillaume Lemaire",
    customerEmail: "g.lemaire@free.fr",
    offerName: "Abonnement Boxe & Fitness Illimité",
    offerId: "off_boxe_illimite",
    saleType: "remboursement",
    paymentMethod: "SDD",
    reconciledStatus: "reconciled",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_109",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0899",
    datePresentation: "2026-11-08",
    amount: 150.0,
    status: "en_cours",
    customerName: "Nicolas Petit",
    customerEmail: "nicolas.petit@gmail.com",
    offerName: "Pass 10 Séances Ring & Sacs",
    offerId: "off_pass_10",
    saleType: "ponctuelle",
    paymentMethod: "CB",
    reconciledStatus: "pending",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_110",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0801",
    datePresentation: "2026-10-05",
    dateEncaissement: "2026-10-06",
    amount: 69.0,
    status: "paye",
    customerName: "Yassine Mansour",
    customerEmail: "yassine.m@gmail.com",
    offerName: "Abonnement Boxe & Fitness Illimité",
    offerId: "off_boxe_illimite",
    saleType: "abonnement",
    paymentMethod: "SDD",
    reconciledStatus: "reconciled",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_111",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0802",
    datePresentation: "2026-10-05",
    dateEncaissement: "2026-10-06",
    amount: 69.0,
    status: "paye",
    customerName: "Camille Vasseur",
    customerEmail: "camille.v@laposte.net",
    offerName: "Abonnement Boxe & Fitness Illimité",
    offerId: "off_boxe_illimite",
    saleType: "abonnement",
    paymentMethod: "SDD",
    reconciledStatus: "reconciled",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_112",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0803",
    datePresentation: "2026-10-05",
    dateEncaissement: "2026-10-06",
    amount: 95.0,
    status: "paye",
    customerName: "Mehdi Cherif",
    customerEmail: "m.cherif@gmail.com",
    offerName: "Formule Compétition & Prépa Physique",
    offerId: "off_formule_competition",
    saleType: "abonnement",
    paymentMethod: "SDD",
    reconciledStatus: "reconciled",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_113",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0804",
    datePresentation: "2026-10-05",
    amount: 69.0,
    status: "echoue",
    failureReason: "Compte clôturé / coordonnées bancaires invalides (Code AC04)",
    customerName: "Romain Blanc",
    customerEmail: "romain.blanc@gmail.com",
    offerName: "Abonnement Boxe & Fitness Illimité",
    offerId: "off_boxe_illimite",
    saleType: "abonnement",
    paymentMethod: "SDD",
    reconciledStatus: "unmatched",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_114",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0805",
    datePresentation: "2026-10-15",
    dateEncaissement: "2026-10-16",
    amount: 280.0,
    status: "paye",
    customerName: "Benoît Collet",
    customerEmail: "b.collet@orange.fr",
    offerName: "Pack Coaching Privé 5H",
    offerId: "off_coaching_5h",
    saleType: "ponctuelle",
    paymentMethod: "CB",
    reconciledStatus: "reconciled",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
  {
    id: "sp_pay_115",
    structureId: "struct_natif_body",
    mandateRef: "SDD-NB-2026-0806",
    datePresentation: "2026-10-22",
    dateEncaissement: "2026-10-23",
    amount: 150.0,
    status: "paye",
    customerName: "Franck Moreau",
    customerEmail: "fmoreau@gmail.com",
    offerName: "Pass 10 Séances Ring & Sacs",
    offerId: "off_pass_10",
    saleType: "ponctuelle",
    paymentMethod: "CB",
    reconciledStatus: "reconciled",
    sourceUrl: "https://app.sportigo.io/fr/natif-body/finance/sdd",
  },
];


