import React from "react";
import { useAppContext } from "../context/AppContext";
import {
  LayoutDashboard,
  UploadCloud,
  ArrowLeftRight,
  TrendingUp,
  Settings,
  Globe,
} from "lucide-react";

export default function Navbar() {
  const { activeView, setActiveView, metrics, sportigoConfig, sportigoPayments } = useAppContext();

  // Alert indicator if sportigo has any rejected/opposed payments
  const hasPaymentAlerts = sportigoPayments.some(
    (p) => p.status === "rejete" || p.status === "opposition" || p.status === "echoue"
  );

  const navItems = [
    {
      id: "dash",
      label: "Tableau de bord",
      icon: LayoutDashboard,
    },
    {
      id: "transactions",
      label: "Transactions",
      icon: ArrowLeftRight,
    },
    {
      id: "forecast",
      label: "Prévisionnel",
      icon: TrendingUp,
    },
    {
      id: "sportigo",
      label: "Sportigo",
      icon: Globe,
      badge: hasPaymentAlerts ? "!" : undefined,
      badgeColor: "bg-rose-500",
    },
    {
      id: "import",
      label: "Importer",
      icon: UploadCloud,
      badge: metrics.unclassifiedTxs.length > 0 ? String(metrics.unclassifiedTxs.length) : undefined,
      badgeColor: "bg-amber-500",
    },
    {
      id: "settings",
      label: "Paramètres",
      icon: Settings,
    },
  ];

  const currentTab = activeView === "import_classify" ? "import" : activeView;

  return (
    <>
      {/* Desktop Navigation Bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200/90 dark:border-slate-800 hidden md:block transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-2 lg:space-x-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`flex items-center gap-2 py-3 px-3.5 border-b-2 font-bold text-xs lg:text-sm transition-all cursor-pointer ${
                    isActive
                      ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/40 dark:bg-indigo-950/30"
                      : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <Icon
                    size={17}
                    className={isActive ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 dark:text-slate-500"}
                  />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className={`ml-1 px-1.5 py-0.2 text-[10px] font-black text-white rounded-full ${item.badgeColor || "bg-amber-500"}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Mobile Sticky Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 z-40 px-2 py-1.5 flex justify-around shadow-lg transition-colors">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl relative text-[10px] font-bold transition-colors ${
                isActive
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-300"
              }`}
            >
              <Icon size={19} className={isActive ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400"} />
              <span className="mt-0.5 truncate max-w-[64px] text-center">{item.label}</span>
              {item.badge !== undefined && (
                <span className={`absolute top-0 right-1 w-4 h-4 text-white text-[9px] font-black rounded-full flex items-center justify-center ${item.badgeColor || "bg-amber-500"}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
