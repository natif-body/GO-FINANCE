import React from "react";
import { useAppContext } from "../context/AppContext";
import { fmtE, fmtMonth } from "../utils";
import StructureSwitcher from "./StructureSwitcher";
import {
  Calendar,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Undo2,
  Moon,
  Sun,
  User,
  LogOut,
  Sparkles,
} from "lucide-react";

export default function Header() {
  const {
    activeStructure,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    metrics,
    activeView,
    setActiveView,
    exportExcel,
    exportClubReport,
    resetToDemo,
    canUndo,
    undoLastAction,
    lastActionDesc,
    theme,
    setTheme,
    isDarkMode,
    currentUser,
    setShowAuthModal,
    logout,
  } = useAppContext();

  const statusBg =
    metrics.healthStatus === "green"
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
      : metrics.healthStatus === "orange"
      ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800"
      : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800";

  const StatusIcon =
    metrics.healthStatus === "green"
      ? CheckCircle2
      : metrics.healthStatus === "orange"
      ? AlertTriangle
      : AlertCircle;

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200/90 dark:border-slate-800 sticky top-0 z-30 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {/* Left: Brand + Multi-Structure Switcher */}
        <div className="flex items-center justify-between md:justify-start gap-3 sm:gap-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white font-black text-sm tracking-tight shadow-sm shrink-0">
              GO
            </div>
            <div className="hidden sm:block">
              <span className="font-black text-slate-900 dark:text-white text-base tracking-tight leading-none block">
                GO Finance
              </span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                Pilotage financier
              </span>
            </div>
          </div>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

          {/* Multi-structure dropdown switcher */}
          <StructureSwitcher />
        </div>

        {/* Right: Controls & Contextual KPIs */}
        <div className="flex items-center justify-between md:justify-end gap-2 sm:gap-2.5 flex-wrap">
          {/* Health status badge */}
          <div
            className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${statusBg}`}
            title={metrics.healthSummary}
          >
            <StatusIcon size={14} className="shrink-0" />
            <span>{metrics.healthTitle}</span>
          </div>

          {/* Month selector */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl px-2 py-1 border border-slate-200/80 dark:border-slate-700">
            <Calendar size={13} className="text-slate-500 dark:text-slate-400 mr-1.5" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="2026-all" className="dark:bg-slate-900 font-bold text-indigo-600 dark:text-indigo-400">
                Toute l'année 2026 (Annuel)
              </option>
              {availableMonths.map((m) => (
                <option key={m} value={m} className="dark:bg-slate-900">
                  {fmtMonth(m)}
                </option>
              ))}
            </select>
          </div>

          {/* Undo action button */}
          {canUndo && (
            <button
              onClick={undoLastAction}
              title={`Annuler la dernière action : ${lastActionDesc || ""} (Ctrl+Z)`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 rounded-xl text-xs font-bold shadow-2xs transition-all cursor-pointer"
            >
              <Undo2 size={13} className="text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="hidden sm:inline">Annuler</span>
            </button>
          )}

          {/* Theme Dark/Light toggle */}
          <button
            onClick={() => setTheme(isDarkMode ? "light" : "dark")}
            title={isDarkMode ? "Passer en mode clair" : "Passer en mode sombre"}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer border border-slate-200/60 dark:border-slate-700"
          >
            {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          {/* Quick Excel export */}
          <button
            onClick={exportExcel}
            title="Exporter en Excel"
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 bg-slate-100 hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer border border-slate-200/60 dark:border-slate-700 hidden sm:inline-flex"
          >
            <FileSpreadsheet size={15} />
          </button>

          {/* User Account Button & Logout */}
          {currentUser ? (
            <div className="flex items-center gap-1.5 pl-1">
              <div
                title={`Connecté : ${currentUser.email}`}
                className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl"
              >
                <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center">
                  {currentUser.name.slice(0, 2).toUpperCase()}
                </div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 hidden md:inline truncate max-w-[100px]">
                  {currentUser.name}
                </span>
              </div>

              <button
                onClick={logout}
                title="Se déconnecter et revenir à la page de connexion"
                className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer border border-slate-200/60 dark:border-slate-700"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => logout()}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              Connexion
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
