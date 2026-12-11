import React, { useState } from "react";
import { useAppContext } from "../context/AppContext";
import { UserRole } from "../types";
import {
  Users,
  UserPlus,
  ShieldCheck,
  Trash2,
  Mail,
  CheckCircle2,
  AlertTriangle,
  Info,
} from "lucide-react";

export default function TeamManagementSection() {
  const {
    activeStructure,
    inviteUser,
    updateUserRole,
    removeUser,
    currentUser,
    currentRole,
  } = useAppContext();

  const [isInviting, setIsInviting] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<UserRole>("membre");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const members = activeStructure?.members || [];
  const canManageTeam = currentRole === "proprietaire" || currentRole === "administrateur";

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setIsSubmitting(true);
    try {
      await inviteUser(email.trim(), name.trim() || email.split("@")[0], role);
      setEmail("");
      setName("");
      setRole("membre");
      setIsInviting(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRoleDetails = (r: UserRole) => {
    switch (r) {
      case "proprietaire":
        return {
          label: "Propriétaire",
          bg: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800",
          desc: "Accès total, gestion des utilisateurs, paramètres & facturation",
        };
      case "administrateur":
        return {
          label: "Administrateur",
          bg: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800",
          desc: "Accès complet aux finances, budgets, alertes et réglages",
        };
      case "comptable":
        return {
          label: "Comptable",
          bg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
          desc: "Accès aux opérations, bilans, exports Excel et documents financiers",
        };
      case "membre":
      default:
        return {
          label: "Membre",
          bg: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
          desc: "Consultation du tableau de bord et import de documents bancaires",
        };
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users size={18} className="text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Équipe & Rôles d'accès ({activeStructure?.nom})
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Gérez les accès et permissions des collaborateurs pour cette structure
          </p>
        </div>

        {canManageTeam && !isInviting && (
          <button
            onClick={() => setIsInviting(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <UserPlus size={14} />
            <span>Inviter un collaborateur</span>
          </button>
        )}
      </div>

      {/* Rôles summary info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {(["proprietaire", "administrateur", "comptable", "membre"] as UserRole[]).map((r) => {
          const info = getRoleDetails(r);
          return (
            <div
              key={r}
              className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-xs"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] border ${info.bg}`}>
                  {info.label}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {info.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* Invite Form */}
      {isInviting && (
        <form
          onSubmit={handleInvite}
          className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60 space-y-3 animate-in fade-in duration-150"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
              <UserPlus size={14} />
              <span>Nouveau collaborateur</span>
            </h4>
            <button
              type="button"
              onClick={() => setIsInviting(false)}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              Annuler
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nom ou prénom
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Sophie Martin"
                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                E-mail professionnel *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sophie@entreprise.com"
                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Rôle attribué
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="administrateur">Administrateur</option>
                <option value="comptable">Comptable</option>
                <option value="membre">Membre</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsInviting(false)}
              className="px-3 py-1.5 rounded-xl text-xs text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
            >
              Fermer
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !email.trim()}
              className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Envoi..." : "Envoyer l'invitation"}
            </button>
          </div>
        </form>
      )}

      {/* Members list */}
      <div className="space-y-2">
        {members.map((m) => {
          const isCurrentUser = m.email.toLowerCase() === currentUser?.email?.toLowerCase();
          const info = getRoleDetails(m.role);
          return (
            <div
              key={m.id}
              className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 pr-2">
                <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0">
                  {m.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {m.name}
                    </span>
                    {isCurrentUser && (
                      <span className="text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.2 rounded">
                        Vous
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">{m.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {canManageTeam && !isCurrentUser ? (
                  <select
                    value={m.role}
                    onChange={(e) => updateUserRole(m.id, e.target.value as UserRole)}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-200 px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="proprietaire">Propriétaire</option>
                    <option value="administrateur">Administrateur</option>
                    <option value="comptable">Comptable</option>
                    <option value="membre">Membre</option>
                  </select>
                ) : (
                  <span className={`px-2.5 py-1 rounded-md text-xs font-bold border ${info.bg}`}>
                    {info.label}
                  </span>
                )}

                {canManageTeam && !isCurrentUser && (
                  <button
                    onClick={() => removeUser(m.id)}
                    title="Retirer cet accès"
                    className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
