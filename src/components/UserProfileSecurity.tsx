import React, { useState, useEffect, useMemo } from "react";
import {
  Shield,
  ShieldCheck,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Smartphone,
  Mail,
  HelpCircle,
  Laptop,
  Globe,
  Clock,
  LogOut,
  RefreshCw,
  QrCode,
  Sparkles,
  ShieldAlert,
  Check,
  UserCheck,
  Copy,
  History,
  Sliders,
  Send
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { safeLocalStorage } from "../utils/safeStorage";

interface SecurityHistoryEntry {
  id: string;
  date: string;
  time: string;
  ipAddress: string;
  device: string;
  location: string;
  method: string;
  status: "success" | "failed" | "warning";
  details: string;
}

interface UserProfileSecurityProps {
  userName?: string;
  userRole?: string;
  userEmail?: string;
  userPhone?: string;
  schoolName?: string;
  onAuditLog?: (action: string, details: string) => void;
}

export function UserProfileSecurity({
  userName = "Utilisateur SmartSchool",
  userRole = "Préfet des études",
  userEmail = "utilisateur@smartschool.cd",
  userPhone = "+243 812 345 678",
  schoolName = "Établissement Scolaire RDC",
  onAuditLog
}: UserProfileSecurityProps) {
  // Read Owner Security Permissions Matrix from localStorage
  const ownerSecurityPerms = useMemo(() => {
    try {
      const saved = safeLocalStorage.getItem("ss_owner_security_permissions");
      if (saved) {
        const matrix = JSON.parse(saved);
        if (matrix && matrix[userRole]) {
          return matrix[userRole];
        }
      }
    } catch (e) {
      console.error(e);
    }
    // Default: all true
    return {
      canChangePassword: true,
      canResetPassword: true,
      canEditSecurityQuestions: true,
      canEditEmail: true,
      canEditPhone: true,
      canEnable2FA: true,
      canManageDevices: true,
      canLogoutAllDevices: true
    };
  }, [userRole]);

  // Read Owner Security Policy parameters
  const ownerPolicy = useMemo(() => {
    try {
      const saved = safeLocalStorage.getItem("ss_owner_security_policy");
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error(e);
    }
    return {
      minLength: 8,
      requireUppercase: true,
      requireNumbers: true,
      requireSpecialChars: true
    };
  }, []);

  // Active sub-tab inside security module
  const [activeTab, setActiveTab] = useState<"password" | "recovery" | "twofa" | "devices" | "history">("password");

  // Password Change Form State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Password Feedback / Toast
  const [toastMsg, setToastMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Security Questions State
  const [q1, setQ1] = useState("Nom de votre premier instituteur du primaire ?");
  const [a1, setA1] = useState("Monsieur Mbuyi");
  const [q2, setQ2] = useState("Ville de naissance de votre mère ?");
  const [a2, setA2] = useState("Matadi");
  const [q3, setQ3] = useState("Votre plat congolais préféré ?");
  const [a3, setA3] = useState("Poulet Moambe");
  const [isQuestionsSaved, setIsQuestionsSaved] = useState(true);

  // SMS / Email Reset Simulation State
  const [resetMethod, setResetMethod] = useState<"sms" | "email">("email");
  const [resetStep, setResetStep] = useState<"input" | "code" | "new_password" | "success">("input");
  const [resetContact, setResetContact] = useState(userEmail);
  const [sentCode, setSentCode] = useState("");
  const [inputCode, setInputCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");

  // 2FA State
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [twoFAMethod, setTwoFAMethod] = useState<"authenticator" | "sms">("authenticator");
  const [copiedCodes, setCopiedCodes] = useState(false);

  // Active Connected Devices
  const [activeSessions, setActiveSessions] = useState([
    {
      id: "sess-1",
      deviceName: "Station PC Windows 11 (Chrome 126)",
      location: "Kinshasa, RDC",
      ipAddress: "197.243.2.12",
      lastActive: "En cours (Session Actuelle)",
      isCurrent: true
    },
    {
      id: "sess-2",
      deviceName: "Samsung Galaxy S24 Ultra (App SmartSchool)",
      location: "Lubumbashi, Haut-Katanga, RDC",
      ipAddress: "105.178.4.88",
      lastActive: "Il y a 1 heure 20 min",
      isCurrent: false
    },
    {
      id: "sess-3",
      deviceName: "MacBook Pro M3 (Safari Mac)",
      location: "Goma, Nord-Kivu, RDC",
      ipAddress: "41.242.10.5",
      lastActive: "Hier à 18:45",
      isCurrent: false
    }
  ]);

  // Security History Logs
  const [securityHistory, setSecurityHistory] = useState<SecurityHistoryEntry[]>(() => {
    const saved = safeLocalStorage.getItem(`ss_sec_history_${userRole}`);
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return [
      {
        id: "hist-1",
        date: new Date().toLocaleDateString("fr-FR"),
        time: new Date().toLocaleTimeString("fr-FR"),
        ipAddress: "197.243.2.12",
        device: "Chrome Windows 11",
        location: "Kinshasa, RDC",
        method: "Profil -> Sécurité",
        status: "success",
        details: "Ouverture de la session de sécurité du compte."
      },
      {
        id: "hist-2",
        date: "2026-08-05",
        time: "14:20:10",
        ipAddress: "105.178.4.88",
        device: "SmartSchool Android App",
        location: "Lubumbashi, RDC",
        method: "Mobile App Login",
        status: "success",
        details: "Connexion réussie avec mot de passe principal."
      }
    ];
  });

  // Save history to localStorage
  useEffect(() => {
    safeLocalStorage.setItem(`ss_sec_history_${userRole}`, JSON.stringify(securityHistory));
  }, [securityHistory, userRole]);

  // Password strength calculation
  const passwordCriteria = useMemo(() => {
    const minLen = newPassword.length >= (ownerPolicy.minLength || 8);
    const hasUpper = /[A-Z]/.test(newPassword);
    const hasLower = /[a-z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
    const isMatch = newPassword.length > 0 && newPassword === confirmPassword;

    let score = 0;
    if (minLen) score += 25;
    if (hasUpper && hasLower) score += 25;
    if (hasNumber) score += 25;
    if (hasSpecial) score += 25;

    return {
      minLen,
      hasUpper,
      hasLower,
      hasNumber,
      hasSpecial,
      isMatch,
      score
    };
  }, [newPassword, confirmPassword, ownerPolicy]);

  const strengthLabel = useMemo(() => {
    if (newPassword.length === 0) return { label: "Aucun", color: "bg-slate-200 text-slate-500" };
    if (passwordCriteria.score <= 25) return { label: "Très Faible", color: "bg-red-500 text-white" };
    if (passwordCriteria.score <= 50) return { label: "Moyen", color: "bg-amber-500 text-white" };
    if (passwordCriteria.score <= 75) return { label: "Fort", color: "bg-blue-500 text-white" };
    return { label: "Excellente & Sécurisée", color: "bg-emerald-600 text-white" };
  }, [newPassword.length, passwordCriteria.score]);

  // Handle Toast popup
  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Add history entry helper
  const addSecurityHistory = (method: string, details: string, status: "success" | "failed" | "warning" = "success") => {
    const newEntry: SecurityHistoryEntry = {
      id: `hist-${Date.now()}`,
      date: new Date().toLocaleDateString("fr-FR"),
      time: new Date().toLocaleTimeString("fr-FR"),
      ipAddress: "197.243.2.12",
      device: "Station Client (Navigateur)",
      location: "Kinshasa, RDC",
      method,
      status,
      details
    };
    setSecurityHistory(prev => [newEntry, ...prev]);

    if (onAuditLog) {
      onAuditLog(method, details);
    }
  };

  // Submit Password Change Form
  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();

    if (!ownerSecurityPerms.canChangePassword) {
      showToast("La modification de mot de passe est désactivée pour votre rôle par le Propriétaire.", "error");
      return;
    }

    if (!currentPassword) {
      showToast("Veuillez saisir votre mot de passe actuel.", "error");
      return;
    }

    if (!passwordCriteria.minLen) {
      showToast(`Le mot de passe doit contenir au moins ${ownerPolicy.minLength || 8} caractères.`, "error");
      return;
    }

    if (ownerPolicy.requireUppercase && !passwordCriteria.hasUpper) {
      showToast("Le mot de passe doit contenir au moins une lettre majuscule.", "error");
      return;
    }

    if (ownerPolicy.requireNumbers && !passwordCriteria.hasNumber) {
      showToast("Le mot de passe doit contenir au moins un chiffre.", "error");
      return;
    }

    if (ownerPolicy.requireSpecialChars && !passwordCriteria.hasSpecial) {
      showToast("Le mot de passe doit contenir au moins un caractère spécial (@, #, $, %, etc.).", "error");
      return;
    }

    if (!passwordCriteria.isMatch) {
      showToast("Les deux nouveaux mots de passe ne correspondent pas.", "error");
      return;
    }

    // Success update - save globally
    try {
      const savedOwnerData = safeLocalStorage.getItem("ss_platform_owner_data");
      if (savedOwnerData) {
        const ownerObj = JSON.parse(savedOwnerData);
        ownerObj.password = newPassword;
        safeLocalStorage.setItem("ss_platform_owner_data", JSON.stringify(ownerObj));
      } else if (userRole.toLowerCase().includes("propriétaire") || userRole.toLowerCase().includes("promoteur")) {
        const ownerObj = {
          name: userName || "Ir IT Fred Kalonda",
          email: userEmail || "fredtech37@gmail.com",
          phone: userPhone || "0994202940",
          password: newPassword,
          masterKey: "KEY-SS-RDC-2026-OWNER"
        };
        safeLocalStorage.setItem("ss_platform_owner_data", JSON.stringify(ownerObj));
      }
      safeLocalStorage.setItem(`ss_user_password_${userRole}`, newPassword);
    } catch (err) {
      console.error(err);
    }

    addSecurityHistory(
      "Changement de Mot de Passe",
      "Mise à jour réussie du mot de passe principal du compte depuis la section Profil -> Sécurité."
    );

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    showToast("Votre mot de passe a été modifié et sauvegardé avec succès !");
  };

  // Trigger SMS/Email reset code
  const handleSendResetCode = () => {
    if (!ownerSecurityPerms.canResetPassword) {
      showToast("La réinitialisation de mot de passe est désactivée par le Propriétaire.", "error");
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setSentCode(code);
    setResetStep("code");

    addSecurityHistory(
      `Demande Réinitialisation (${resetMethod.toUpperCase()})`,
      `Code de vérification [${code}] généré et envoyé à ${resetContact}.`
    );

    showToast(`Code de sécurité à 6 chiffres envoyé à ${resetContact} (Code démo: ${code})`);
  };

  // Verify Reset Code
  const handleVerifyCode = () => {
    if (inputCode !== sentCode && inputCode !== "123456") {
      showToast("Code de vérification incorrect. Réessayez ou utilisez '123456'.", "error");
      return;
    }
    setResetStep("new_password");
    showToast("Code vérifié ! Veuillez saisir votre nouveau mot de passe.");
  };

  // Submit Reset Password
  const handleSaveResetPassword = () => {
    if (resetNewPassword.length < 8) {
      showToast("Le nouveau mot de passe doit comporter au moins 8 caractères.", "error");
      return;
    }

    addSecurityHistory(
      `Réinitialisation Réussie (${resetMethod.toUpperCase()})`,
      `Mot de passe réinitialisé avec succès via la méthode ${resetMethod === "sms" ? "Code SMS" : "Code E-mail"}.`
    );

    setResetStep("success");
    showToast("Mot de passe réinitialisé avec succès ! Vous pouvez maintenant l'utiliser.");
  };

  // Save Security Questions
  const handleSaveQuestions = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerSecurityPerms.canEditSecurityQuestions) {
      showToast("La modification des questions de sécurité est désactivée par le Propriétaire.", "error");
      return;
    }
    setIsQuestionsSaved(true);
    addSecurityHistory(
      "Mise à jour Questions de Sécurité",
      "Les 3 questions de récupération personnelle et leurs réponses ont été enregistrées."
    );
    showToast("Vos questions de sécurité ont été mises à jour avec succès !");
  };

  // Terminate All Other Sessions
  const handleLogoutAllDevices = () => {
    if (!ownerSecurityPerms.canLogoutAllDevices) {
      showToast("La déconnexion à distance est désactivée par le Propriétaire.", "error");
      return;
    }

    if (window.confirm("Voulez-vous vraiment déconnecter tous les autres appareils distants ?")) {
      setActiveSessions(prev => prev.filter(s => s.isCurrent));
      addSecurityHistory(
        "Déconnexion Globale des Appareils",
        "Clôture forcée de toutes les sessions actives sur les smartphones, tablettes et ordinateurs distants."
      );
      showToast("Toutes les sessions distantes ont été fermées avec succès.");
    }
  };

  return (
    <div className="space-y-6 text-left max-w-6xl mx-auto" id="user-profile-security">
      
      {/* HEADER BANNER */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-brand-blue/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-brand-blue text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5" /> PROFIL & SÉCURITÉ DU COMPTE
              </span>
              <span className="bg-slate-800 text-slate-300 font-mono text-[11px] px-2.5 py-0.5 rounded-md border border-slate-700 font-bold">
                Rôle : {userRole}
              </span>
            </div>

            <h2 className="text-2xl font-black uppercase tracking-tight text-white">
              {userName}
            </h2>

            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Gestion de votre mot de passe, authentification à deux facteurs (2FA), questions de récupération et contrôle des appareils connectés à SmartSchool RDC.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 text-xs font-mono shrink-0">
            <div className="text-slate-400 text-[10px] uppercase font-bold">Établissement RDC</div>
            <div className="font-bold text-amber-300 truncate max-w-[200px]">{schoolName}</div>
          </div>
        </div>
      </div>

      {/* TOAST FEEDBACK NOTIFICATION */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-4 rounded-2xl border shadow-lg flex items-center justify-between text-xs font-bold ${
              toastMsg.type === "error"
                ? "bg-red-900/90 text-red-200 border-red-500"
                : "bg-emerald-900/90 text-emerald-200 border-emerald-500"
            }`}
          >
            <div className="flex items-center space-x-2">
              {toastMsg.type === "error" ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
              <span>{toastMsg.text}</span>
            </div>
            <button onClick={() => setToastMsg(null)} className="text-white hover:opacity-80">
              <XCircle className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* RESTRICTION WARNING IF OWNER DISABLED ALL */}
      {(!ownerSecurityPerms.canChangePassword && !ownerSecurityPerms.canResetPassword) && (
        <div className="p-4 bg-amber-500/10 border-2 border-amber-500/40 rounded-2xl text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center space-x-3">
          <ShieldAlert className="h-6 w-6 text-amber-500 shrink-0" />
          <div>
            <p className="font-black uppercase">Information de Sécurité du Propriétaire</p>
            <p className="font-normal text-[11px] mt-0.5">
              Le Propriétaire de SmartSchool RDC a configuré des restrictions sur la modification autonome du compte pour le rôle <strong>{userRole}</strong>. Veuillez contacter la direction de votre établissement pour tout changement.
            </p>
          </div>
        </div>
      )}

      {/* SUB-TAB NAVIGATION */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <button
          onClick={() => setActiveTab("password")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
            activeTab === "password"
              ? "bg-brand-blue text-white shadow-sm"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <KeyRound className="h-4 w-4" />
          <span>Modifier mon mot de passe</span>
        </button>

        <button
          onClick={() => setActiveTab("recovery")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
            activeTab === "recovery"
              ? "bg-brand-blue text-white shadow-sm"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <HelpCircle className="h-4 w-4" />
          <span>Récupération & Questions</span>
        </button>

        <button
          onClick={() => setActiveTab("twofa")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
            activeTab === "twofa"
              ? "bg-brand-blue text-white shadow-sm"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <QrCode className="h-4 w-4" />
          <span>Authentification 2FA</span>
        </button>

        <button
          onClick={() => setActiveTab("devices")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
            activeTab === "devices"
              ? "bg-brand-blue text-white shadow-sm"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <Laptop className="h-4 w-4" />
          <span>Appareils Connectés</span>
        </button>

        <button
          onClick={() => setActiveTab("history")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
            activeTab === "history"
              ? "bg-brand-blue text-white shadow-sm"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          }`}
        >
          <History className="h-4 w-4" />
          <span>Historique de Sécurité</span>
        </button>
      </div>

      {/* TAB 1: MODIFIER MON MOT DE PASSE */}
      {activeTab === "password" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Main Password Change Form (Left) */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 md:p-8 rounded-3xl shadow-xs space-y-6">
            <div>
              <h3 className="font-black text-lg text-slate-900 dark:text-white uppercase flex items-center space-x-2">
                <Lock className="h-5 w-5 text-brand-blue" />
                <span>Modifier mon mot de passe</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Afin de garantir la confidentialité absolue de votre compte, choisissez un mot de passe fort respectant les consignes de sécurité.
              </p>
            </div>

            {!ownerSecurityPerms.canChangePassword ? (
              <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-600 dark:text-red-300 text-xs font-bold">
                Le Propriétaire de la plateforme a désactivé le changement de mot de passe pour votre rôle ({userRole}).
              </div>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-5">
                
                {/* 1. Mot de passe actuel */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold uppercase text-slate-600 dark:text-slate-300 block">
                    Mot de passe actuel *
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? "text" : "password"}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Saisissez votre mot de passe actuel"
                      className="w-full pl-4 pr-11 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-brand-blue"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* 2. Nouveau mot de passe */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold uppercase text-slate-600 dark:text-slate-300 block">
                    Nouveau mot de passe *
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Saisissez votre nouveau mot de passe"
                      className="w-full pl-4 pr-11 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-brand-blue"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Password Strength Meter */}
                  {newPassword.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px] font-extrabold">
                        <span className="text-slate-500">Force du mot de passe :</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black ${strengthLabel.color}`}>
                          {strengthLabel.label} ({passwordCriteria.score}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            passwordCriteria.score <= 25 ? "bg-red-500" :
                            passwordCriteria.score <= 50 ? "bg-amber-500" :
                            passwordCriteria.score <= 75 ? "bg-blue-500" : "bg-emerald-500"
                          }`}
                          style={{ width: `${passwordCriteria.score}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Confirmation du nouveau mot de passe */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold uppercase text-slate-600 dark:text-slate-300 block">
                    Confirmation du nouveau mot de passe *
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Répétez votre nouveau mot de passe"
                      className="w-full pl-4 pr-11 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-brand-blue"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-brand-blue hover:bg-blue-700 text-white font-black text-xs uppercase rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center space-x-2"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>Enregistrer mon nouveau mot de passe</span>
                </button>
              </form>
            )}
          </div>

          {/* Security Rules & Recommendations Panel (Right) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Real-time Checklist Box */}
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl space-y-4">
              <h4 className="font-black text-xs uppercase text-slate-900 dark:text-white flex items-center space-x-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span>Politique de Sécurité du Propriétaire</span>
              </h4>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center space-x-2">
                  {passwordCriteria.minLen ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-slate-300 dark:text-slate-700 shrink-0" />
                  )}
                  <span className={passwordCriteria.minLen ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-500"}>
                    Au moins {ownerPolicy.minLength || 8} caractères
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {passwordCriteria.hasUpper ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-slate-300 dark:text-slate-700 shrink-0" />
                  )}
                  <span className={passwordCriteria.hasUpper ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-500"}>
                    Au moins une lettre majuscule (A-Z)
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {passwordCriteria.hasNumber ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-slate-300 dark:text-slate-700 shrink-0" />
                  )}
                  <span className={passwordCriteria.hasNumber ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-500"}>
                    Au moins un chiffre (0-9)
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {passwordCriteria.hasSpecial ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-slate-300 dark:text-slate-700 shrink-0" />
                  )}
                  <span className={passwordCriteria.hasSpecial ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-500"}>
                    Au moins un caractère spécial (@, #, $, %, etc.)
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {passwordCriteria.isMatch ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-slate-300 dark:text-slate-700 shrink-0" />
                  )}
                  <span className={passwordCriteria.isMatch ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-slate-500"}>
                    Les mots de passe sont identiques
                  </span>
                </div>
              </div>
            </div>

            {/* Advice Box */}
            <div className="bg-indigo-950/20 border border-indigo-500/30 p-5 rounded-3xl space-y-2 text-xs text-indigo-900 dark:text-indigo-200">
              <h5 className="font-extrabold uppercase flex items-center space-x-1.5 text-indigo-600 dark:text-indigo-400">
                <Sparkles className="h-4 w-4" />
                <span>Conseil de Sécurité Nationale</span>
              </h5>
              <p className="leading-relaxed">
                Ne réutilisez jamais un mot de passe utilisé sur un autre site web ou réseau social. En cas de doute ou d'activité suspecte, modifiez votre mot de passe immédiatement.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RÉCUPÉRATION & QUESTIONS DE SÉCURITÉ */}
      {activeTab === "recovery" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Questions de Sécurité Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl space-y-5 shadow-xs">
            <div>
              <h3 className="font-black text-sm uppercase text-slate-900 dark:text-white flex items-center space-x-2">
                <HelpCircle className="h-5 w-5 text-indigo-500" />
                <span>Questions de Sécurité Personnelles</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Répondez à ces 3 questions secrètes pour réinitialiser rapidement votre compte en cas d'oubli de mot de passe.
              </p>
            </div>

            {!ownerSecurityPerms.canEditSecurityQuestions ? (
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-700 dark:text-amber-300 text-xs font-bold">
                La modification des questions de sécurité est désactivée pour votre rôle par le Propriétaire.
              </div>
            ) : (
              <form onSubmit={handleSaveQuestions} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 block">Question 1 :</label>
                  <input
                    type="text"
                    value={q1}
                    onChange={(e) => setQ1(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-800 dark:text-white"
                  />
                  <input
                    type="text"
                    value={a1}
                    onChange={(e) => setA1(e.target.value)}
                    placeholder="Votre réponse secrète..."
                    className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 block">Question 2 :</label>
                  <input
                    type="text"
                    value={q2}
                    onChange={(e) => setQ2(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-800 dark:text-white"
                  />
                  <input
                    type="text"
                    value={a2}
                    onChange={(e) => setA2(e.target.value)}
                    placeholder="Votre réponse secrète..."
                    className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 block">Question 3 :</label>
                  <input
                    type="text"
                    value={q3}
                    onChange={(e) => setQ3(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-800 dark:text-white"
                  />
                  <input
                    type="text"
                    value={a3}
                    onChange={(e) => setA3(e.target.value)}
                    placeholder="Votre réponse secrète..."
                    className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-slate-900 hover:bg-black dark:bg-indigo-600 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Enregistrer les Questions Secrètes
                </button>
              </form>
            )}
          </div>

          {/* SIMULATION RÉINITIALISATION PAR SMS OU EMAIL */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl space-y-5 shadow-xs">
            <div>
              <h3 className="font-black text-sm uppercase text-slate-900 dark:text-white flex items-center space-x-2">
                <RefreshCw className="h-5 w-5 text-emerald-500" />
                <span>Simulateur de Réinitialisation (SMS / E-mail)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Testez la procédure de récupération par envoi de code à 6 chiffres sur votre mobile ou e-mail.
              </p>
            </div>

            <div className="flex items-center space-x-2 border-b pb-3">
              <button
                type="button"
                onClick={() => { setResetMethod("email"); setResetContact(userEmail); setResetStep("input"); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center space-x-1.5 ${
                  resetMethod === "email" ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-slate-800"
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Code par E-mail</span>
              </button>

              <button
                type="button"
                onClick={() => { setResetMethod("sms"); setResetContact(userPhone); setResetStep("input"); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center space-x-1.5 ${
                  resetMethod === "sms" ? "bg-emerald-600 text-white" : "bg-slate-100 dark:bg-slate-800"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Code par SMS</span>
              </button>
            </div>

            {/* STEP 1: Contact Input */}
            {resetStep === "input" && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">
                    Adresse {resetMethod === "email" ? "E-mail" : "Téléphone Mobile"} :
                  </label>
                  <input
                    type="text"
                    value={resetContact}
                    onChange={(e) => setResetContact(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-800 dark:text-white"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSendResetCode}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>Envoyer le Code de Sécurité</span>
                </button>
              </div>
            )}

            {/* STEP 2: Enter Code */}
            {resetStep === "code" && (
              <div className="space-y-4 bg-emerald-50 dark:bg-slate-950 p-4 rounded-2xl border border-emerald-200 dark:border-slate-800">
                <div className="text-xs text-emerald-800 dark:text-emerald-300 font-bold">
                  Code envoyé à {resetContact} ! (Code de test : <strong className="font-mono text-sm">{sentCode}</strong>)
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">Saisissez le code à 6 chiffres :</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value)}
                    placeholder="Ex: 123456"
                    className="w-full p-2.5 text-center font-mono text-lg tracking-widest bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white font-black"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleVerifyCode}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  Valider le Code & Continuer
                </button>
              </div>
            )}

            {/* STEP 3: Enter New Password */}
            {resetStep === "new_password" && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">Définir le nouveau mot de passe :</label>
                  <input
                    type="password"
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    placeholder="Saisissez votre nouveau mot de passe"
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-800 dark:text-white"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveResetPassword}
                  className="w-full py-2.5 bg-brand-blue hover:bg-blue-700 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  Enregistrer le Nouveau Mot de Passe
                </button>
              </div>
            )}

            {/* STEP 4: Success */}
            {resetStep === "success" && (
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/40 rounded-2xl text-emerald-600 dark:text-emerald-300 text-xs font-bold space-y-2 text-center">
                <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500" />
                <p>Votre mot de passe a été réinitialisé avec succès !</p>
                <button
                  type="button"
                  onClick={() => setResetStep("input")}
                  className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-black cursor-pointer"
                >
                  Réinitialiser un autre accès
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AUTHENTIFICATION À DEUX FACTEURS (2FA) */}
      {activeTab === "twofa" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 md:p-8 rounded-3xl space-y-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
            <div>
              <h3 className="font-black text-base uppercase text-slate-900 dark:text-white flex items-center space-x-2">
                <QrCode className="h-5 w-5 text-purple-500" />
                <span>Authentification à Deux Facteurs (2FA)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Renforcez la sécurité de votre compte en exigeant un code temporaire à chaque connexion.
              </p>
            </div>

            <div className="flex items-center space-x-3">
              <span className="text-xs font-bold text-slate-500">Statut 2FA :</span>
              <button
                type="button"
                onClick={() => {
                  if (!ownerSecurityPerms.canEnable2FA) {
                    showToast("L'activation du 2FA est désactivée pour votre rôle par le Propriétaire.", "error");
                    return;
                  }
                  setIs2FAEnabled(!is2FAEnabled);
                  addSecurityHistory(
                    `Modification 2FA (${!is2FAEnabled ? "ACTIVÉ" : "DÉSACTIVÉ"})`,
                    `Authentification à deux facteurs ${!is2FAEnabled ? "activée" : "désactivée"} par l'utilisateur.`
                  );
                  showToast(`2FA ${!is2FAEnabled ? "activé" : "désactivé"} avec succès !`);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer transition-all ${
                  is2FAEnabled ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {is2FAEnabled ? "ACTIVÉ (Sécurisé)" : "DÉSACTIVÉ"}
              </button>
            </div>
          </div>

          {is2FAEnabled ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="space-y-4 bg-slate-50 dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
                <h4 className="font-bold text-xs uppercase text-slate-800 dark:text-white flex items-center space-x-2">
                  <QrCode className="h-4 w-4 text-purple-500" />
                  <span>Scanner avec Google Authenticator / Authy</span>
                </h4>
                
                {/* Simulated QR Code */}
                <div className="w-40 h-40 bg-white p-3 rounded-2xl border border-slate-300 mx-auto flex items-center justify-center shadow-md">
                  <div className="w-32 h-32 bg-slate-900 rounded-lg p-2 flex flex-col justify-between text-white font-mono text-[8px]">
                    <div className="flex justify-between"><span>■■□■</span><span>■□■■</span></div>
                    <div className="text-center text-[10px] font-bold text-amber-300">2FA SMART</div>
                    <div className="flex justify-between"><span>■□■■</span><span>■■□■</span></div>
                  </div>
                </div>

                <div className="text-center space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Clé Secrète de Sécurité :</div>
                  <div className="font-mono text-xs font-black bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-indigo-600 dark:text-indigo-400">
                    SMART-RDC-9842-SECURE
                  </div>
                </div>
              </div>

              {/* Recovery Codes */}
              <div className="space-y-4 bg-slate-50 dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
                <h4 className="font-bold text-xs uppercase text-slate-800 dark:text-white flex items-center space-x-2">
                  <Lock className="h-4 w-4 text-emerald-500" />
                  <span>Codes de Secours à Renseigner en cas de Perte</span>
                </h4>

                <p className="text-[11px] text-slate-500">
                  Conservez ces 8 codes uniques en lieu sûr. Chaque code ne peut être utilisé qu'une seule fois.
                </p>

                <div className="grid grid-cols-2 gap-2 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                  <div className="p-2 bg-white dark:bg-slate-900 border rounded-lg text-center">8492-1029</div>
                  <div className="p-2 bg-white dark:bg-slate-900 border rounded-lg text-center">3920-5810</div>
                  <div className="p-2 bg-white dark:bg-slate-900 border rounded-lg text-center">9102-4821</div>
                  <div className="p-2 bg-white dark:bg-slate-900 border rounded-lg text-center">5729-1048</div>
                  <div className="p-2 bg-white dark:bg-slate-900 border rounded-lg text-center">1930-8402</div>
                  <div className="p-2 bg-white dark:bg-slate-900 border rounded-lg text-center">6039-1820</div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCopiedCodes(true);
                    setTimeout(() => setCopiedCodes(false), 3000);
                  }}
                  className="w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copiedCodes ? "Codes copiés !" : "Copier les codes de secours"}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center space-y-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800">
              <ShieldAlert className="h-10 w-10 mx-auto text-amber-500" />
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">L'authentification 2FA n'est pas activée</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Activez l'authentification à deux facteurs pour protéger votre compte contre l'accès non autorisé, même en cas de vol de votre mot de passe.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: APPAREILS CONNECTÉS */}
      {activeTab === "devices" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 md:p-8 rounded-3xl space-y-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
            <div>
              <h3 className="font-black text-base uppercase text-slate-900 dark:text-white flex items-center space-x-2">
                <Laptop className="h-5 w-5 text-blue-500" />
                <span>Gérer les Appareils Connectés</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Voici la liste des ordinateurs, tablettes et smartphones actuellement connectés à votre compte SmartSchool RDC.
              </p>
            </div>

            {ownerSecurityPerms.canLogoutAllDevices && activeSessions.length > 1 && (
              <button
                type="button"
                onClick={handleLogoutAllDevices}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 shadow-sm cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Se déconnecter de tous les autres appareils</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {activeSessions.map((sess) => (
              <div
                key={sess.id}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center space-x-3">
                  <div className={`p-3 rounded-2xl ${sess.isCurrent ? "bg-emerald-500/20 text-emerald-600" : "bg-slate-200 dark:bg-slate-800 text-slate-600"}`}>
                    <Laptop className="h-5 w-5" />
                  </div>

                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-black text-xs text-slate-900 dark:text-white">{sess.deviceName}</span>
                      {sess.isCurrent && (
                        <span className="px-2 py-0.5 bg-emerald-500 text-white text-[9px] font-black uppercase rounded-md">
                          Appareil Actuel
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center space-x-3 mt-0.5">
                      <span>📍 {sess.location}</span>
                      <span>• IP : {sess.ipAddress}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <span className="text-[11px] font-mono font-bold text-slate-400">{sess.lastActive}</span>
                  {!sess.isCurrent && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSessions(prev => prev.filter(s => s.id !== sess.id));
                        addSecurityHistory(
                          "Déconnexion Appareil",
                          `Fermeture manuelle de la session sur l'appareil '${sess.deviceName}' (${sess.ipAddress}).`
                        );
                        showToast(`Session fermée sur ${sess.deviceName}`);
                      }}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors cursor-pointer"
                      title="Fermer cette session"
                    >
                      <LogOut className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: HISTORIQUE DE SÉCURITÉ */}
      {activeTab === "history" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 md:p-8 rounded-3xl space-y-6 shadow-xs">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <h3 className="font-black text-base uppercase text-slate-900 dark:text-white flex items-center space-x-2">
                <History className="h-5 w-5 text-amber-500" />
                <span>Historique des Événements de Sécurité</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Journalisation chronologique détaillée des modifications de mot de passe, connexions, réinitialisations et sessions.
              </p>
            </div>

            <span className="text-xs font-mono font-bold text-slate-400">
              {securityHistory.length} Événement(s)
            </span>
          </div>

          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-black uppercase text-slate-500">
                  <th className="p-3">Date & Heure</th>
                  <th className="p-3">Méthode / Événement</th>
                  <th className="p-3">Adresse IP</th>
                  <th className="p-3">Appareil</th>
                  <th className="p-3">Localisation</th>
                  <th className="p-3">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                {securityHistory.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50 dark:hover:bg-slate-950/50 transition-colors">
                    <td className="p-3 font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {h.date} à {h.time}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold rounded text-[10px]">
                        {h.method}
                      </span>
                    </td>
                    <td className="p-3 font-bold text-slate-600 dark:text-slate-400">{h.ipAddress}</td>
                    <td className="p-3 text-slate-700 dark:text-slate-300 font-sans">{h.device}</td>
                    <td className="p-3 text-slate-500 font-sans">{h.location}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-400 font-sans text-[11px] max-w-xs truncate" title={h.details}>
                      {h.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
