import React from "react";
import { AppProvider, useAppContext } from "./context/AppContext";
import Header from "./components/Header";
import Navbar from "./components/Navbar";
import DashboardView from "./components/DashboardView";
import ImportClassifyView from "./components/ImportClassifyView";
import TransactionsView from "./components/TransactionsView";
import ForecastView from "./components/ForecastView";
import IntegrationsView from "./components/IntegrationsView";
import SettingsView from "./components/SettingsView";
import OnboardingModal from "./components/OnboardingModal";
import { CheckCircle2, Undo2 } from "lucide-react";

function MainApp() {
  const { activeView, toastMsg, canUndo, undoLastAction, lastActionDesc } = useAppContext();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors">
      {/* Top Header */}
      <Header />

      {/* Primary Navigation */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 md:pb-8">
        {activeView === "dash" && <DashboardView />}
        {(activeView === "import" || activeView === "import_classify") && <ImportClassifyView />}
        {activeView === "transactions" && <TransactionsView />}
        {activeView === "forecast" && <ForecastView />}
        {(activeView === "sportigo" || activeView === "integrations") && <IntegrationsView />}
        {activeView === "settings" && <SettingsView />}
      </main>

      {/* 60-Second New Structure Setup Modal */}
      <OnboardingModal />

      {/* Toast Notification with Undo Action */}
      {toastMsg && (
        <div className="fixed bottom-16 md:bottom-6 right-6 z-50 bg-slate-900/95 dark:bg-slate-800/95 backdrop-blur-md text-white text-xs font-semibold px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            <span className="max-w-xs truncate">{toastMsg}</span>
          </div>

          {canUndo && (
            <button
              onClick={undoLastAction}
              title={`Annuler : ${lastActionDesc || ""} (Ctrl+Z)`}
              className="ml-1 inline-flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white text-xs font-bold px-2.5 py-1 rounded-xl transition-all hover:scale-105 cursor-pointer shrink-0"
            >
              <Undo2 size={13} className="text-amber-300" />
              <span>Annuler</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

import LoginPage from "./components/LoginPage";

function AppRoot() {
  const { currentUser, authLoading } = useAppContext();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3 text-slate-500 text-sm font-semibold">
          <div className="w-10 h-10 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin" />
          Synchronisation de vos données…
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage />;
  }

  return <MainApp />;
}

export default function App() {
  return (
    <AppProvider>
      <AppRoot />
    </AppProvider>
  );
}
