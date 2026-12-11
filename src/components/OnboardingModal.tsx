import React, { useState } from "react";
import { useAppContext } from "../context/AppContext";
import {
  X,
  Building2,
  Briefcase,
  Calendar,
  Coins,
  ArrowRight,
  Upload,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { StructureType } from "../types";

export default function OnboardingModal() {
  const {
    showOnboardingModal,
    setShowOnboardingModal,
    createStructure,
    setActiveView,
    currentUser,
  } = useAppContext();

  const [nom, setNom] = useState("");
  const [type, setType] = useState<StructureType>("societe");
  const [activite, setActivite] = useState("");
  const [siren, setSiren] = useState("");
  const [devise, setDevise] = useState("EUR");
  const [debutExercice, setDebutExercice] = useState("01");
  const [soldeInitial, setSoldeInitial] = useState<number>(10000);
  const [startAction, setStartAction] = useState<"import" | "demo">("import");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!showOnboardingModal) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom.trim()) return;
    setIsSubmitting(true);
    try {
      const newId = await createStructure({
        nom: nom.trim(),
        type,
        activite: activite.trim() || undefined,
        siren: siren.trim() || undefined,
        devise,
        symboleDevise: devise === "USD" ? "$" : devise === "GBP" ? "£" : devise === "CHF" ? "CHF" : "€",
        debutExercice,
        soldeInitial: soldeInitial || 0,
        seuilCritique: Math.max(Math.round(soldeInitial * 0.2), 2000),
        alerteDepenseInhabituelle: 1000,
        members: [
          {
            id: `mem_${Date.now()}`,
            name: currentUser?.name || "Dirigeant",
            email: currentUser?.email || "dirigeant@entreprise.com",
            role: "proprietaire",
            addedAt: new Date().toISOString(),
          },
        ],
      });

      setShowOnboardingModal(false);
      if (startAction === "import") {
        setActiveView("import");
      } else {
        setActiveView("dash");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Building2 size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Ajouter une nouvelle structure
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Société, association, indépendant ou filiale
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowOnboardingModal(false)}
            className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Nom */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Nom de la structure *
            </label>
            <input
              type="text"
              required
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Ex: ACME Studio SAS, Boxing Club Paris, Consulting..."
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Type de structure */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Forme juridique
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "societe", label: "Société", desc: "SAS, SARL, SA..." },
                { id: "association", label: "Association", desc: "Loi 1901" },
                { id: "independant", label: "Indépendant", desc: "Freelance, libéral" },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setType(opt.id as any)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    type === opt.id
                      ? "border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 shadow-2xs"
                      : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="font-bold text-xs">{opt.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Activité & SIREN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Secteur / Activité (facultatif)
              </label>
              <input
                type="text"
                value={activite}
                onChange={(e) => setActivite(e.target.value)}
                placeholder="Ex: SaaS, Sport, Restauration..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Numéro SIREN / RNA (facultatif)
              </label>
              <input
                type="text"
                value={siren}
                onChange={(e) => setSiren(e.target.value)}
                placeholder="9 chiffres ou W..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Devise & Début d'exercice */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Devise
              </label>
              <select
                value={devise}
                onChange={(e) => setDevise(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="EUR">Euro (€)</option>
                <option value="USD">Dollar ($)</option>
                <option value="GBP">Livre (£)</option>
                <option value="CHF">Franc suisse (CHF)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Début d'exercice
              </label>
              <select
                value={debutExercice}
                onChange={(e) => setDebutExercice(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="01">Janvier</option>
                <option value="04">Avril</option>
                <option value="07">Juillet</option>
                <option value="09">Septembre</option>
                <option value="10">Octobre</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Solde initial
              </label>
              <input
                type="number"
                value={soldeInitial}
                onChange={(e) => setSoldeInitial(parseFloat(e.target.value) || 0)}
                placeholder="10000"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Démarrage */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Première étape recommandée
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStartAction("import")}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  startAction === "import"
                    ? "border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 shadow-2xs"
                    : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <Upload size={16} className="text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Importer un relevé ou bilan</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">PDF ou CSV de ma banque</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setStartAction("demo")}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  startAction === "demo"
                    ? "border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 shadow-2xs"
                    : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <Sparkles size={16} className="text-amber-500 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Exemples réalistes</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Explorer immédiatement</div>
                </div>
              </button>
            </div>
          </div>

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting || !nom.trim()}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <span>{isSubmitting ? "Création en cours..." : "Créer et activer la structure"}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
