import React, { useState } from "react";
import { useAppContext } from "../context/AppContext";
import { fmtE, fmtDate, fmtMonth } from "../utils";
import {
  ExternalLink,
  RefreshCw,
  Globe,
  CheckCircle2,
  AlertTriangle,
  UploadCloud,
  ShieldCheck,
  CreditCard,
  Lock,
  ArrowRight,
  ClipboardPaste,
  Check,
} from "lucide-react";

export default function IntegrationsView() {
  const {
    sportigoConfig,
    updateSportigoConfig,
    sportigoPayments,
    syncSportigoPayments,
    importSportigoFile,
    reconcileSportigoWithBank,
    toast,
  } = useAppContext();

  // Page URL state
  const [pageUrl, setPageUrl] = useState(
    sportigoConfig.directUrl || "https://app.sportigo.io/fr/natif-body/finance/sdd"
  );
  const [isUrlEditing, setIsUrlEditing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isReconciling, setIsReconciling] = useState(false);
  const [pastedData, setPastedData] = useState("");
  const [showPasteZone, setShowPasteZone] = useState(false);
  const [reconcileResult, setReconcileResult] = useState<{ matched: number } | null>(null);

  // Totaux simples
  const totalPaye = sportigoPayments
    .filter((p) => p.status === "paye")
    .reduce((s, p) => s + p.montant, 0);

  const totalPrevisionnel = sportigoPayments
    .filter((p) => p.status === "previsionnel" || p.status === "en_cours")
    .reduce((s, p) => s + p.montant, 0);

  const totalRejet = sportigoPayments
    .filter((p) => p.status === "rejete" || p.status === "opposition" || p.status === "echoue")
    .reduce((s, p) => s + p.montant, 0);

  const rejetsCount = sportigoPayments.filter(
    (p) => p.status === "rejete" || p.status === "opposition" || p.status === "echoue"
  ).length;

  async function handleSaveUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!pageUrl.trim()) return;
    await updateSportigoConfig({
      directUrl: pageUrl.trim(),
      connected: true,
    });
    setIsUrlEditing(false);
    toast("Adresse de la page Sportigo enregistrée !");
  }

  async function handleSyncPage() {
    setIsSyncing(true);
    try {
      await syncSportigoPayments();
      toast("Informations de la page Sportigo actualisées !");
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleReconcile() {
    setIsReconciling(true);
    try {
      const res = await reconcileSportigoWithBank();
      setReconcileResult(res);
      toast(`${res.matched} prélèvements vérifiés avec les relevés bancaires.`);
    } finally {
      setIsReconciling(false);
    }
  }

  async function handleProcessPaste() {
    if (!pastedData.trim()) return;
    try {
      // Create a virtual text/csv blob from pasted content
      const blob = new Blob([pastedData], { type: "text/plain;charset=utf-8" });
      const file = new File([blob], "sportigo-page-data.txt", { type: "text/plain" });
      const res = await importSportigoFile(file);
      toast(`${res.added + res.updated} opérations récupérées depuis le texte copié !`);
      setPastedData("");
      setShowPasteZone(false);
    } catch {
      toast("Format non reconnu. Vous pouvez utiliser le bouton 'Synchroniser'.");
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header épuré */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Globe size={18} />
            </div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Page Internet Sportigo SDD
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Connecté
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Visualisez et récupérez simplement les informations de prélèvement depuis votre espace Sportigo.
          </p>
        </div>

        {/* Bouton d'ouverture direct dans le navigateur */}
        <a
          href={pageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer self-start sm:self-auto hover:scale-102"
        >
          <ExternalLink size={14} />
          <span>Ouvrir la page Sportigo</span>
        </a>
      </div>

      {/* NAVIGATEUR INTERNET INTÉGRÉ AVEC BARRE D'ADRESSE */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
        {/* Barre d'adresse comme un vrai navigateur */}
        <div className="bg-slate-100 dark:bg-slate-800/80 p-3 border-b border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500">
            <span className="w-3 h-3 rounded-full bg-rose-400 inline-block" />
            <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
            <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" />
          </div>

          {/* Champ d'adresse URL */}
          <form onSubmit={handleSaveUrl} className="flex-1 flex items-center gap-1 min-w-0">
            <div className="flex-1 flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 shadow-2xs">
              <Lock size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <input
                type="url"
                value={pageUrl}
                onChange={(e) => {
                  setPageUrl(e.target.value);
                  setIsUrlEditing(true);
                }}
                placeholder="https://app.sportigo.io/..."
                className="w-full bg-transparent focus:outline-none font-mono text-xs text-slate-800 dark:text-slate-100"
              />
            </div>
            {isUrlEditing && (
              <button
                type="submit"
                className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold shrink-0 hover:bg-emerald-700 cursor-pointer"
              >
                Enregistrer
              </button>
            )}
          </form>

          {/* Bouton d'action Rapide : Synchroniser / Récupérer */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleSyncPage}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl shadow-2xs transition-all cursor-pointer disabled:opacity-50"
              title="Récupérer les dernières informations de la page"
            >
              <RefreshCw size={13} className={isSyncing ? "animate-spin text-indigo-600" : "text-indigo-600"} />
              <span>{isSyncing ? "Synchronisation..." : "Récupérer les informations"}</span>
            </button>

            <a
              href={pageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition-colors"
              title="Ouvrir dans un nouvel onglet"
            >
              <ExternalLink size={15} />
            </a>
          </div>
        </div>

        {/* Contenu visuel de la page */}
        <div className="p-6 bg-slate-50/50 dark:bg-slate-950/30 text-center space-y-4">
          <div className="max-w-xl mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center">
              <Globe size={24} />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Espace Natif Body connecté
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Page ciblée : <code className="bg-slate-200/60 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[11px] font-mono text-slate-800 dark:text-slate-200">{pageUrl}</code>
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <a
                href={pageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
              >
                <ExternalLink size={14} />
                <span>Consulter la page Sportigo</span>
              </a>

              <button
                type="button"
                onClick={() => setShowPasteZone(!showPasteZone)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                <ClipboardPaste size={14} className="text-indigo-500" />
                <span>Coller des données</span>
              </button>
            </div>

            {/* Zone de collage rapide si l'utilisateur souhaite coller le tableau copié */}
            {showPasteZone && (
              <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-left space-y-2 mt-4 animate-in fade-in duration-150">
                <label className="text-xs font-bold text-slate-900 dark:text-white block">
                  Collez ici le tableau ou texte copié depuis la page Sportigo :
                </label>
                <textarea
                  rows={3}
                  value={pastedData}
                  onChange={(e) => setPastedData(e.target.value)}
                  placeholder="Collez ici les lignes de prélèvements..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-xs font-mono focus:outline-none focus:border-indigo-500"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPasteZone(false)}
                    className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
                  >
                    Fermer
                  </button>
                  <button
                    type="button"
                    onClick={handleProcessPaste}
                    disabled={!pastedData.trim()}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg cursor-pointer"
                  >
                    Traiter le texte copié
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* LES INFORMATIONS CLÉS RÉCUPÉRÉES DE LA PAGE */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
            Informations extraites de la page Sportigo
          </h2>
          <span className="text-xs text-slate-500">
            {sportigoPayments.length} opérations enregistrées
          </span>
        </div>

        {/* 3 Cartes Simples */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
          {/* 1. Payé */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">
              Prélèvements Encaissés (Payé)
            </span>
            <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 block mt-1">
              {fmtE(totalPaye)}
            </span>
            <span className="text-xs text-slate-500 block mt-1">
              Argent réellement perçu
            </span>
          </div>

          {/* 2. Prévisionnel */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
              Prélèvements à venir (Prévisionnel)
            </span>
            <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 block mt-1">
              {fmtE(totalPrevisionnel)}
            </span>
            <span className="text-xs text-slate-500 block mt-1">
              Échéances programmées
            </span>
          </div>

          {/* 3. Rejets */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">
              Rejets & oppositions
            </span>
            <span className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 block mt-1">
              {fmtE(totalRejet)}
            </span>
            <span className="text-xs text-rose-500 block mt-1 font-semibold">
              {rejetsCount > 0 ? `${rejetsCount} incident${rejetsCount > 1 ? "s" : ""}` : "Aucun rejet"}
            </span>
          </div>
        </div>

        {/* Option de rapprochement en 1 clic */}
        <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <span className="font-bold text-xs text-slate-900 dark:text-white block">
                Rapprochement bancaire sans doublon
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Vérifie que les versements Sportigo correspondent exactement à vos relevés de compte sans compter deux fois les recettes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReconcile}
            disabled={isReconciling}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer shrink-0 disabled:opacity-50"
          >
            {isReconciling ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : (
              <Check size={14} />
            )}
            <span>{isReconciling ? "Vérification..." : "Vérifier le rapprochement"}</span>
          </button>
        </div>

        {/* Aperçu rapide des dernières opérations Sportigo */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Derniers prélèvements répertoriés
            </span>
            <span className="text-[11px] text-slate-500">
              {sportigoPayments.slice(0, 8).length} affichés
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {sportigoPayments.slice(0, 8).map((p) => {
              const isPaid = p.status === "paye";
              const isRejected = p.status === "rejete" || p.status === "opposition" || p.status === "echoue";
              return (
                <div key={p.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 dark:text-white block truncate">
                      {p.customerName}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                      {p.offerName} · {fmtDate(p.dateEncaissement || p.datePresentation)}
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <span className={`font-extrabold text-xs block tabular-nums ${isPaid ? "text-emerald-600 dark:text-emerald-400" : isRejected ? "text-rose-600 dark:text-rose-400" : "text-indigo-600 dark:text-indigo-400"}`}>
                      {isPaid ? "+" : ""}{fmtE(p.montant)}
                    </span>
                    <span className={`text-[10px] font-bold uppercase ${isPaid ? "text-emerald-500" : isRejected ? "text-rose-500" : "text-indigo-500"}`}>
                      {p.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
