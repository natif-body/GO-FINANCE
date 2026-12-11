import React, { useState, useRef, useEffect } from "react";
import { useAppContext } from "../context/AppContext";
import {
  Building2,
  ChevronDown,
  Plus,
  Check,
  ShieldCheck,
  Briefcase,
  Users,
  Sparkles,
} from "lucide-react";

export default function StructureSwitcher() {
  const {
    structures,
    activeStructureId,
    activeStructure,
    switchStructure,
    setShowOnboardingModal,
    currentRole,
  } = useAppContext();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "societe":
        return { label: "Société", bg: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900/50" };
      case "association":
        return { label: "Association", bg: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50" };
      case "independant":
        return { label: "Indépendant", bg: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-900/50" };
      default:
        return { label: "Structure", bg: "bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-200 dark:border-slate-800" };
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case "proprietaire":
        return "Propriétaire";
      case "administrateur":
        return "Admin";
      case "comptable":
        return "Comptable";
      case "membre":
        return "Membre";
      default:
        return role;
    }
  };

  const currentTypeBadge = getTypeBadge(activeStructure?.type || "societe");

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-left transition-all cursor-pointer group shadow-2xs"
        title="Changer d'entreprise ou ajouter une structure"
      >
        <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
          {activeStructure?.nom?.slice(0, 2).toUpperCase() || "GO"}
        </div>
        <div className="min-w-0 pr-1">
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-xs text-slate-900 dark:text-white truncate max-w-[140px] sm:max-w-[180px]">
              {activeStructure?.nom || "Structure"}
            </span>
            <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-md border ${currentTypeBadge.bg}`}>
              {currentTypeBadge.label}
            </span>
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
            <ShieldCheck size={10} className="text-emerald-500 shrink-0" />
            <span>Rôle : {getRoleLabel(currentRole)}</span>
          </p>
        </div>
        <ChevronDown
          size={14}
          className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-2 w-72 sm:w-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          <div className="p-3 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Mes structures ({structures.length})
            </span>
            <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1">
              <Sparkles size={11} />
              Données 100% isolées
            </span>
          </div>

          <div className="p-1.5 max-h-64 overflow-y-auto space-y-1">
            {structures.map((s) => {
              const isSelected = s.id === activeStructureId;
              const typeBadge = getTypeBadge(s.type);
              return (
                <button
                  key={s.id}
                  onClick={() => {
                    switchStructure(s.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200"
                      : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                        isSelected
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {s.nom.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold truncate text-slate-900 dark:text-white">
                          {s.nom}
                        </span>
                        <span className={`text-[9px] font-semibold px-1 rounded border ${typeBadge.bg}`}>
                          {typeBadge.label}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                        {s.activite || "Aucune activité spécifiée"}
                      </p>
                    </div>
                  </div>
                  {isSelected && (
                    <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Check size={12} strokeWidth={3} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900">
            <button
              onClick={() => {
                setIsOpen(false);
                setShowOnboardingModal(true);
              }}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400 text-xs font-bold border border-slate-200 dark:border-slate-700 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus size={14} />
              <span>Ajouter une nouvelle structure</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
