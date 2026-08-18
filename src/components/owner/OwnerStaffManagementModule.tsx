import React, { useState, useMemo } from "react";
import { 
  Users, UserPlus, Shield, KeyRound, Lock, Unlock, RefreshCw, 
  Check, X, Search, Filter, Phone, Mail, FileText, Printer, 
  ExternalLink, Eye, EyeOff, Sparkles, CheckCircle2, AlertTriangle, 
  Sliders, UserCheck, ShieldAlert, Clock, ArrowRight, Smartphone, Copy
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  PlatformStaffMember, 
  PlatformStaffFunction, 
  PlatformStaffPermissions, 
  UserAccount 
} from "../../types";
import { 
  DEFAULT_PERMISSIONS_BY_FUNCTION, 
  OWNER_FULL_PERMISSIONS, 
  INITIAL_PLATFORM_STAFF 
} from "../../utils/platformStaffDefaults";
import { safeLocalStorage, safeCopyToClipboard, getSafeOrigin } from "../../utils/safeStorage";
import { persistUniversalUserAccount } from "../../services/accountActivationService";
import { registerSecondaryUserWithFirebase } from "../../services/firebase";
import { OfficialLoginSheetModal } from "../OfficialLoginSheetModal";

const STORAGE_KEY_PLATFORM_STAFF = "ss_platform_internal_staff_v2";

interface OwnerStaffManagementModuleProps {
  currentOwnerName?: string;
  userName?: string;
  onAuditLog?: (action: string, details: string) => void;
  onSelectStaffPortal?: (staffMember: PlatformStaffMember) => void;
  onOpenStaffPortal?: (staffMember: PlatformStaffMember) => void;
}

export const PERMISSION_LABELS: Record<keyof PlatformStaffPermissions, { label: string; category: string; description: string }> = {
  canManageSchools: {
    label: "Gestion des Établissements",
    category: "Établissements & Réseau",
    description: "Créer, configurer et approuver les nouvelles écoles clientes"
  },
  canSuspendSchools: {
    label: "Suspension / Blocage d'Écoles",
    category: "Établissements & Réseau",
    description: "Coupe-circuit et suspension administrative d'établissements"
  },
  canManageInternalStaff: {
    label: "Gestion du Personnel Interne",
    category: "Gouvernance Plateforme",
    description: "Créer, éditer et attribuer des permissions au personnel SmartSchool"
  },
  canViewPlatformFinances: {
    label: "Consultation Financière Plateforme",
    category: "Finances & Commissions",
    description: "Visualiser les flux SaaS, commissions Mobile Money et soldes"
  },
  canManagePlatformFinances: {
    label: "Administration Financière & Versements",
    category: "Finances & Commissions",
    description: "Effectuer des réconciliations, modifier commissions et valider retraits"
  },
  canManageServerMaintenance: {
    label: "Maintenance & Monitoring Serveurs",
    category: "Technique & Infrastructure",
    description: "Visualiser l'état des serveurs, bases de données et sauvegardes cloud"
  },
  canAccessKillSwitches: {
    label: "Coupe-Circuits & Verrouillage d'Urgence",
    category: "Technique & Infrastructure",
    description: "Activer le mode lecture seule, verrouiller les API ou mode maintenance"
  },
  canManageSupportTickets: {
    label: "Support Client & Tickets",
    category: "Support & Assistance",
    description: "Traiter les demandes d'assistance des écoles, enseignants et parents"
  },
  canViewMissingPhotosAlerts: {
    label: "Visualisation Alertes Photos Manquantes",
    category: "Support & Assistance",
    description: "Accéder au tableau de détection automatique des photos absentes"
  },
  canNotifySchoolsForMissingPhotos: {
    label: "Relance Écoles Photos Manquantes",
    category: "Support & Assistance",
    description: "Transmettre des rappels officiels (WhatsApp/SMS/Email) aux directions"
  },
  canManagePlatformCommunications: {
    label: "Diffusion & Communications Nationales",
    category: "Communication",
    description: "Publier des annonces globales et des alertes sur tous les portails"
  },
  canViewNationalAnalytics: {
    label: "Statistiques & Données Nationales",
    category: "Statistiques & Métriques",
    description: "Consulter la cartographie des élèves, enseignants et performances"
  },
  canManageSecurityAlerts: {
    label: "Sécurité & Détection d'Intrusions",
    category: "Gouvernance Plateforme",
    description: "Analyser les tentatives de connexion suspectes et bannir des IP"
  },
  canAuditLogs: {
    label: "Consultation du Journal d'Audit",
    category: "Gouvernance Plateforme",
    description: "Voir l'historique inaltérable de toutes les opérations du personnel"
  },
  canManageCommercialLeads: {
    label: "Prospection & Déploiement Commercial",
    category: "Commercial & Partenariats",
    description: "Suivre les opportunités de contractualisation avec de nouvelles écoles"
  },
  canManageTrainingModules: {
    label: "Formations & Guides Pratiques",
    category: "Formation",
    description: "Créer et animer les sessions d'initiation pour les écoles partenaires"
  }
};

export function OwnerStaffManagementModule({
  currentOwnerName,
  userName,
  onAuditLog,
  onSelectStaffPortal,
  onOpenStaffPortal
}: OwnerStaffManagementModuleProps) {
  const effectiveOwnerName = currentOwnerName || userName || "Freddy KALONDA KAZADI";
  const handleOpenPortal = onSelectStaffPortal || onOpenStaffPortal;

  // Load internal staff from local storage or initial defaults
  const [staffList, setStaffList] = useState<PlatformStaffMember[]>(() => {
    try {
      const saved = safeLocalStorage.getItem(STORAGE_KEY_PLATFORM_STAFF);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error("Error loading staff list:", e);
    }
    return INITIAL_PLATFORM_STAFF;
  });

  const saveStaffList = (updated: PlatformStaffMember[]) => {
    setStaffList(updated);
    safeLocalStorage.setItem(STORAGE_KEY_PLATFORM_STAFF, JSON.stringify(updated));
  };

  // UI state
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterFonction, setFilterFonction] = useState<string>("all");
  const [selectedStaff, setSelectedStaff] = useState<PlatformStaffMember | null>(null);
  const [showAddEditModal, setShowAddEditModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<PlatformStaffMember | null>(null);
  const [showLoginSheetModal, setShowLoginSheetModal] = useState(false);
  const [sheetAccountTarget, setSheetAccountTarget] = useState<UserAccount | null>(null);
  const [showPasswordResetModal, setShowPasswordResetModal] = useState(false);
  const [resetTargetStaff, setResetTargetStaff] = useState<PlatformStaffMember | null>(null);
  const [newTempPassword, setNewTempPassword] = useState("");
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Form fields for Add / Edit
  const [formNom, setFormNom] = useState("");
  const [formPostnom, setFormPostnom] = useState("");
  const [formPrenom, setFormPrenom] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhotoUrl, setFormPhotoUrl] = useState("");
  const [formFonction, setFormFonction] = useState<PlatformStaffFunction>("Support utilisateurs");
  const [formCustomFonction, setFormCustomFonction] = useState("");
  const [formRole, setFormRole] = useState<"Personnel Interne" | "Super Administrateur" | "Propriétaire">("Personnel Interne");
  const [formStatus, setFormStatus] = useState<"Actif" | "Inactif" | "Suspendu">("Actif");
  const [formPassword, setFormPassword] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formPermissions, setFormPermissions] = useState<PlatformStaffPermissions>(
    DEFAULT_PERMISSIONS_BY_FUNCTION["Support utilisateurs"]
  );

  // Unique list of functions
  const availableFunctions: PlatformStaffFunction[] = Object.keys(DEFAULT_PERMISSIONS_BY_FUNCTION) as PlatformStaffFunction[];

  // Filtered staff list
  const filteredStaff = useMemo(() => {
    return staffList.filter(staff => {
      const matchSearch = 
        staff.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        staff.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        staff.phone.includes(searchQuery) ||
        (staff.fonction || "").toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus = filterStatus === "all" || staff.status === filterStatus;
      const matchFonction = filterFonction === "all" || staff.fonction === filterFonction;

      return matchSearch && matchStatus && matchFonction;
    });
  }, [staffList, searchQuery, filterStatus, filterFonction]);

  // Open modal for new staff
  const handleOpenCreateModal = () => {
    setEditingStaff(null);
    setFormNom("");
    setFormPostnom("");
    setFormPrenom("");
    setFormPhone("+243 ");
    setFormEmail("");
    setFormPhotoUrl("");
    setFormFonction("Support utilisateurs");
    setFormCustomFonction("");
    setFormRole("Personnel Interne");
    setFormStatus("Actif");
    setFormPassword(`SS-${Math.floor(100000 + Math.random() * 900000)}`);
    setFormNotes("");
    setFormPermissions(DEFAULT_PERMISSIONS_BY_FUNCTION["Support utilisateurs"]);
    setShowAddEditModal(true);
  };

  // Open modal for editing
  const handleOpenEditModal = (staff: PlatformStaffMember) => {
    setEditingStaff(staff);
    setFormNom(staff.nom || "");
    setFormPostnom(staff.postnom || "");
    setFormPrenom(staff.prenom || "");
    setFormPhone(staff.phone || "");
    setFormEmail(staff.email || "");
    setFormPhotoUrl(staff.photoUrl || "");
    setFormFonction(staff.fonction as PlatformStaffFunction || "Support utilisateurs");
    setFormCustomFonction(staff.customFonctionTitle || "");
    setFormRole(staff.role || "Personnel Interne");
    setFormStatus(staff.status || "Actif");
    setFormPassword("");
    setFormNotes(staff.notes || "");
    setFormPermissions(staff.assignedPermissions || DEFAULT_PERMISSIONS_BY_FUNCTION["Support utilisateurs"]);
    setShowAddEditModal(true);
  };

  // On function select change, update permission preset if user wants
  const handleFonctionChange = (func: PlatformStaffFunction) => {
    setFormFonction(func);
    if (DEFAULT_PERMISSIONS_BY_FUNCTION[func]) {
      setFormPermissions(DEFAULT_PERMISSIONS_BY_FUNCTION[func]);
    }
  };

  // Save new or updated staff
  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();

    const fullName = `${formNom.toUpperCase()} ${formPostnom.toUpperCase()} ${formPrenom}`.trim();
    if (!fullName || !formEmail) {
      alert("Veuillez renseigner le nom complet et l'adresse e-mail.");
      return;
    }

    const assignedPassword = formPassword || "Staff2026!";
    const assignedRole = formRole === "Propriétaire" 
      ? "Propriétaire de la plateforme" 
      : formFonction === "Comptable de la plateforme" 
      ? "Comptable SmartSchool" 
      : formFonction === "Support technique" || formFonction === "Support utilisateurs" 
      ? "Support client" 
      : formRole;

    if (editingStaff) {
      // Update existing
      const updatedList = staffList.map(s => {
        if (s.id === editingStaff.id) {
          return {
            ...s,
            nom: formNom.toUpperCase(),
            postnom: formPostnom.toUpperCase(),
            prenom: formPrenom,
            fullName,
            phone: formPhone,
            email: formEmail.trim().toLowerCase(),
            photoUrl: formPhotoUrl || s.photoUrl,
            fonction: formFonction === "Autre" && formCustomFonction ? formCustomFonction : formFonction,
            customFonctionTitle: formCustomFonction,
            role: formRole,
            status: formStatus,
            assignedPermissions: formPermissions,
            notes: formNotes
          };
        }
        return s;
      });

      saveStaffList(updatedList);

      const staffAccount: UserAccount = {
        id: editingStaff.id,
        dossierId: editingStaff.id,
        dossierType: "smartschool_staff",
        username: formEmail.trim().toLowerCase(),
        fullName,
        email: formEmail.trim().toLowerCase(),
        phone: formPhone,
        role: assignedRole,
        functionTitle: formFonction === "Autre" && formCustomFonction ? formCustomFonction : formFonction,
        schoolId: "smartschool-national-rdc",
        schoolName: "PLATEFORME NATIONALE SMARTSCHOOL RDC",
        password: assignedPassword,
        tempPassword: assignedPassword,
        activationCode: assignedPassword,
        isActive: formStatus === "Actif",
        isActivated: formStatus === "Actif",
        mustChangePasswordOnFirstLogin: false,
        createdAt: editingStaff.createdAt,
        createdBy: effectiveOwnerName,
        creatorRole: "Propriétaire & Fondateur",
        portalUrl: `${getSafeOrigin()}/?schoolId=smartschool-national-rdc&login=${encodeURIComponent(formEmail.trim().toLowerCase())}&ref=staff_slip`,
        permissions: Object.keys(formPermissions).filter(k => (formPermissions as any)[k])
      };
      persistUniversalUserAccount(staffAccount);
      registerSecondaryUserWithFirebase(formEmail.trim().toLowerCase(), assignedPassword).catch(() => {});

      if (onAuditLog) {
        onAuditLog("Mise à Jour Personnel Interne", `Profil et permissions de ${fullName} mis à jour.`);
      }
      setActionFeedback(`Membre ${fullName} mis à jour avec succès.`);
      setTimeout(() => setActionFeedback(null), 3500);
      setShowAddEditModal(false);
    } else {
      // Create new
      const newStaffId = `staff-${Date.now().toString().slice(-4)}`;
      const newStaff: PlatformStaffMember = {
        id: newStaffId,
        nom: formNom.toUpperCase(),
        postnom: formPostnom.toUpperCase(),
        prenom: formPrenom,
        fullName,
        phone: formPhone,
        email: formEmail.trim().toLowerCase(),
        photoUrl: formPhotoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250",
        fonction: formFonction === "Autre" && formCustomFonction ? formCustomFonction : formFonction,
        customFonctionTitle: formCustomFonction,
        role: formRole,
        status: formStatus,
        assignedPermissions: formPermissions,
        createdAt: new Date().toISOString().replace("T", " ").slice(0, 16),
        notes: formNotes
      };

      const updatedList = [newStaff, ...staffList];
      saveStaffList(updatedList);

      const staffAccount: UserAccount = {
        id: newStaffId,
        dossierId: newStaffId,
        dossierType: "smartschool_staff",
        username: formEmail.trim().toLowerCase(),
        fullName,
        email: formEmail.trim().toLowerCase(),
        phone: formPhone,
        role: assignedRole,
        functionTitle: formFonction === "Autre" && formCustomFonction ? formCustomFonction : formFonction,
        schoolId: "smartschool-national-rdc",
        schoolName: "PLATEFORME NATIONALE SMARTSCHOOL RDC",
        password: assignedPassword,
        tempPassword: assignedPassword,
        activationCode: assignedPassword,
        isActive: formStatus === "Actif",
        isActivated: formStatus === "Actif",
        mustChangePasswordOnFirstLogin: false,
        createdAt: newStaff.createdAt,
        createdBy: effectiveOwnerName,
        creatorRole: "Propriétaire & Fondateur",
        portalUrl: `${getSafeOrigin()}/?schoolId=smartschool-national-rdc&login=${encodeURIComponent(formEmail.trim().toLowerCase())}&ref=staff_slip`,
        permissions: Object.keys(formPermissions).filter(k => (formPermissions as any)[k])
      };
      persistUniversalUserAccount(staffAccount);
      registerSecondaryUserWithFirebase(formEmail.trim().toLowerCase(), assignedPassword).catch(() => {});

      if (onAuditLog) {
        onAuditLog("Création Personnel Interne", `Nouveau compte créé pour ${fullName} (${formFonction}) avec ${Object.values(formPermissions).filter(Boolean).length} permissions.`);
      }

      setShowAddEditModal(false);

      // Automatically open the Official Login Sheet for printing or sharing
      handleGenerateLoginSheet(newStaff, assignedPassword);
    }
  };

  // Toggle account status
  const handleToggleStatus = (staff: PlatformStaffMember) => {
    const newStatus = staff.status === "Actif" ? "Inactif" : "Actif";
    const updatedList = staffList.map(s => s.id === staff.id ? { ...s, status: newStatus as any } : s);
    saveStaffList(updatedList);

    if (onAuditLog) {
      onAuditLog(
        `Statut Personnel : ${newStatus}`,
        `Le compte de ${staff.fullName} a été basculé à l'état ${newStatus}.`
      );
    }
    setActionFeedback(`Compte de ${staff.fullName} : ${newStatus}`);
    setTimeout(() => setActionFeedback(null), 3000);
  };

  // Generate & Open Login Sheet Modal
  const handleGenerateLoginSheet = (staff: PlatformStaffMember, initialPassword?: string) => {
    const assignedPassword = initialPassword || "Staff2026!";
    const assignedRole = staff.role === "Propriétaire" 
      ? "Propriétaire de la plateforme" 
      : staff.fonction === "Comptable de la plateforme" 
      ? "Comptable SmartSchool" 
      : staff.fonction === "Support technique" || staff.fonction === "Support utilisateurs" 
      ? "Support client" 
      : staff.role;

    const pseudoUserAccount: UserAccount = {
      id: staff.id,
      dossierId: staff.id,
      dossierType: "smartschool_staff",
      username: staff.email.trim().toLowerCase(),
      fullName: staff.fullName,
      email: staff.email.trim().toLowerCase(),
      phone: staff.phone,
      role: assignedRole,
      functionTitle: staff.fonction,
      schoolId: "smartschool-national-rdc",
      schoolName: "PLATEFORME NATIONALE SMARTSCHOOL RDC",
      password: assignedPassword,
      tempPassword: assignedPassword,
      activationCode: assignedPassword,
      isActive: staff.status === "Actif",
      isActivated: staff.status === "Actif",
      mustChangePasswordOnFirstLogin: false,
      createdAt: staff.createdAt,
      createdBy: effectiveOwnerName,
      creatorRole: "Propriétaire & Fondateur",
      portalUrl: `${getSafeOrigin()}/?schoolId=smartschool-national-rdc&login=${encodeURIComponent(staff.email.trim().toLowerCase())}&ref=staff_slip`
    };

    persistUniversalUserAccount(pseudoUserAccount);
    setSheetAccountTarget(pseudoUserAccount);
    setShowLoginSheetModal(true);
  };

  // Reset password handler
  const handleOpenPasswordReset = (staff: PlatformStaffMember) => {
    setResetTargetStaff(staff);
    setNewTempPassword(`SS-${Math.floor(100000 + Math.random() * 900000)}`);
    setShowPasswordResetModal(true);
  };

  const handleConfirmPasswordReset = () => {
    if (!resetTargetStaff) return;

    if (onAuditLog) {
      onAuditLog(
        "Réinitialisation Mot de Passe Personnel",
        `Génération d'un nouveau mot de passe temporaire pour ${resetTargetStaff.fullName}`
      );
    }

    setShowPasswordResetModal(false);
    handleGenerateLoginSheet(resetTargetStaff, newTempPassword);
  };

  // Helper to toggle a single permission checkbox
  const togglePermission = (key: keyof PlatformStaffPermissions) => {
    setFormPermissions(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Group permission keys by category
  const permissionCategories = useMemo(() => {
    const groups: Record<string, (keyof PlatformStaffPermissions)[]> = {};
    (Object.keys(PERMISSION_LABELS) as (keyof PlatformStaffPermissions)[]).forEach(k => {
      const cat = PERMISSION_LABELS[k].category;
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(k);
    });
    return groups;
  }, []);

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-black uppercase rounded-full tracking-wider flex items-center gap-1.5">
                <Shield className="h-3 w-3 text-indigo-400" />
                Gouvernance Souveraine du Propriétaire
              </span>
              <span className="text-xs text-slate-400 font-mono">Contrôle d&apos;Accès & RBAC Granulaire</span>
            </div>

            <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-3">
              <Users className="h-7 w-7 text-amber-400" />
              <span>Gestion du Personnel Interne de SmartSchool RDC</span>
            </h2>

            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Créez et administrez les collaborateurs de la plateforme (Support technique, Comptables, Administrateurs, Responsables d&apos;écoles). Définissez précisément leurs permissions d&apos;accès et générez leurs fiches de connexion avec QR code officiel.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleOpenCreateModal}
              className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              <span>Créer un Membre du Personnel</span>
            </button>
          </div>
        </div>
      </div>

      {/* FEEDBACK BANNER */}
      <AnimatePresence>
        {actionFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs font-bold text-emerald-400 flex items-center gap-2"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{actionFeedback}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SEARCH AND FILTER BAR */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher collaborateur, fonction, email..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-slate-500 font-bold">Fonction :</span>
            <select
              value={filterFonction}
              onChange={e => setFilterFonction(e.target.value)}
              className="p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <option value="all">Toutes les fonctions ({staffList.length})</option>
              {availableFunctions.map(fn => (
                <option key={fn} value={fn}>{fn}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 font-bold">Statut :</span>
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <option value="all">Tous</option>
              <option value="Actif">Actif</option>
              <option value="Inactif">Inactif</option>
              <option value="Suspendu">Suspendu</option>
            </select>
          </div>
        </div>
      </div>

      {/* STAFF CARDS & GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredStaff.map(staff => {
          const grantedPermissionsCount = Object.values(staff.assignedPermissions || {}).filter(Boolean).length;
          const isOwner = staff.role === "Propriétaire";

          return (
            <div
              key={staff.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all group"
            >
              {/* TOP HEADER: PHOTO, NAMES & STATUS */}
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={staff.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150"}
                      alt={staff.fullName}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-slate-200 dark:border-slate-800 shadow-md shrink-0"
                    />
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          isOwner 
                            ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border border-amber-300"
                            : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                        }`}>
                          {staff.role}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">ID: {staff.id}</span>
                      </div>
                      <h4 className="font-black text-sm text-slate-900 dark:text-white line-clamp-1">
                        {staff.fullName}
                      </h4>
                      <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {staff.fonction}
                      </p>
                    </div>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase shrink-0 ${
                    staff.status === "Actif"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                      : "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-400 border border-rose-200 dark:border-rose-800"
                  }`}>
                    {staff.status}
                  </span>
                </div>

                {/* CONTACT INFO */}
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800/60 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 truncate">
                    <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{staff.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{staff.phone || "Non renseigné"}</span>
                  </div>
                </div>

                {/* PERMISSIONS COUNTER & ACCESS PREVIEW */}
                <div className="flex items-center justify-between text-xs pt-1">
                  <div className="flex items-center gap-1.5 text-slate-500 font-bold text-[11px]">
                    <Sliders className="h-3.5 w-3.5 text-indigo-500" />
                    <span>{grantedPermissionsCount} permissions actives</span>
                  </div>
                  {staff.lastLoginAt && (
                    <span className="text-[10px] text-slate-400 font-mono">
                      Connexion: {staff.lastLoginAt}
                    </span>
                  )}
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleGenerateLoginSheet(staff)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    title="Générer et imprimer la fiche de connexion avec QR code"
                  >
                    <FileText className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Fiche d&apos;Accès</span>
                  </button>

                  <button
                    onClick={() => handleOpenPasswordReset(staff)}
                    className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    title="Réinitialiser le mot de passe"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-amber-500" />
                    <span>Réinitialiser</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenEditModal(staff)}
                    className="w-full py-2 bg-slate-900 dark:bg-slate-800 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    <span>Éditer Rôle & Permissions</span>
                  </button>

                  {!isOwner && (
                    <button
                      onClick={() => handleToggleStatus(staff)}
                      className={`p-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                        staff.status === "Actif"
                          ? "bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                          : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      }`}
                      title={staff.status === "Actif" ? "Désactiver le compte" : "Activer le compte"}
                    >
                      {staff.status === "Actif" ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                    </button>
                  )}
                </div>

                {onSelectStaffPortal && (
                  <button
                    onClick={() => onSelectStaffPortal(staff)}
                    className="w-full py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-indigo-200/60 dark:border-indigo-800/60"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Tester le Portail Dédié de cette fonction</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ADD / EDIT STAFF MODAL WITH GRANULAR PERMISSIONS MATRIX */}
      <AnimatePresence>
        {showAddEditModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-left"
            >
              {/* MODAL HEADER */}
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-600/10 text-indigo-600 rounded-2xl">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 dark:text-white text-base">
                      {editingStaff ? `Modifier le Personnel : ${editingStaff.fullName}` : "Créer un Compte du Personnel Interne"}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Renseignez les données d&apos;identité et cochez les habilitations réelles.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowAddEditModal(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* MODAL FORM BODY */}
              <form onSubmit={handleSaveStaff} className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-140px)] text-xs">
                {/* SECTION 1: IDENTITY */}
                <div className="space-y-4">
                  <h4 className="font-black text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                    <Users className="h-4 w-4 text-indigo-500" />
                    <span>1. Informations d&apos;Identité & Coordonnées</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-600 dark:text-slate-400 block">Nom *</label>
                      <input
                        required
                        type="text"
                        placeholder="Ex: MUKENDI"
                        value={formNom}
                        onChange={e => setFormNom(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-600 dark:text-slate-400 block">Postnom *</label>
                      <input
                        required
                        type="text"
                        placeholder="Ex: TSHIMANGA"
                        value={formPostnom}
                        onChange={e => setFormPostnom(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-600 dark:text-slate-400 block">Prénom *</label>
                      <input
                        required
                        type="text"
                        placeholder="Ex: Alain"
                        value={formPrenom}
                        onChange={e => setFormPrenom(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-600 dark:text-slate-400 block">Adresse E-mail *</label>
                      <input
                        required
                        type="email"
                        placeholder="alain.mukendi@smartschool.cd"
                        value={formEmail}
                        onChange={e => setFormEmail(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-600 dark:text-slate-400 block">Numéro de Téléphone</label>
                      <input
                        type="text"
                        placeholder="+243 812 345 678"
                        value={formPhone}
                        onChange={e => setFormPhone(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-600 dark:text-slate-400 block">URL de la Photo Officielle</label>
                    <input
                      type="url"
                      placeholder="https://... (ou laissez vide pour photo par défaut)"
                      value={formPhotoUrl}
                      onChange={e => setFormPhotoUrl(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold font-mono text-xs"
                    />
                  </div>
                </div>

                {/* SECTION 2: FUNCTION, ROLE & STATUS */}
                <div className="space-y-4">
                  <h4 className="font-black text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                    <Shield className="h-4 w-4 text-amber-500" />
                    <span>2. Fonction & Niveau de Rôle</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-600 dark:text-slate-400 block">Fonction / Poste Occupé *</label>
                      <select
                        value={formFonction}
                        onChange={e => handleFonctionChange(e.target.value as PlatformStaffFunction)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold text-indigo-600 dark:text-indigo-400"
                      >
                        {availableFunctions.map(fn => (
                          <option key={fn} value={fn}>{fn}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-600 dark:text-slate-400 block">Rôle Hiérarchique</label>
                      <select
                        value={formRole}
                        onChange={e => setFormRole(e.target.value as any)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold"
                      >
                        <option value="Personnel Interne">Personnel Interne</option>
                        <option value="Super Administrateur">Super Administrateur</option>
                        <option value="Propriétaire">Propriétaire</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-600 dark:text-slate-400 block">Statut du Compte</label>
                      <select
                        value={formStatus}
                        onChange={e => setFormStatus(e.target.value as any)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold text-emerald-600"
                      >
                        <option value="Actif">Actif</option>
                        <option value="Inactif">Inactif</option>
                        <option value="Suspendu">Suspendu</option>
                      </select>
                    </div>
                  </div>

                  {!editingStaff && (
                    <div className="space-y-1">
                      <label className="font-bold text-slate-600 dark:text-slate-400 block">Mot de Passe Temporaire Initial</label>
                      <input
                        type="text"
                        value={formPassword}
                        onChange={e => setFormPassword(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono font-bold text-indigo-600"
                      />
                      <p className="text-[10px] text-slate-400">Ce code sera imprimé sur la fiche officielle d&apos;accès remise au collaborateur.</p>
                    </div>
                  )}
                </div>

                {/* SECTION 3: GRANULAR PERMISSIONS CHECKBOXES */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <h4 className="font-black text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-2">
                      <Sliders className="h-4 w-4 text-emerald-500" />
                      <span>3. Matrice Granulaire des Permissions</span>
                    </h4>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const allTrue = Object.keys(PERMISSION_LABELS).reduce((acc, k) => {
                            acc[k as keyof PlatformStaffPermissions] = true;
                            return acc;
                          }, {} as PlatformStaffPermissions);
                          setFormPermissions(allTrue);
                        }}
                        className="text-[10px] font-black text-indigo-600 hover:underline cursor-pointer"
                      >
                        Tout cocher
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (DEFAULT_PERMISSIONS_BY_FUNCTION[formFonction]) {
                            setFormPermissions(DEFAULT_PERMISSIONS_BY_FUNCTION[formFonction]);
                          }
                        }}
                        className="text-[10px] font-black text-slate-500 hover:underline cursor-pointer"
                      >
                        Réinitialiser selon poste
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {Object.entries(permissionCategories).map(([category, keys]) => (
                      <div key={category} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="text-[11px] font-black uppercase text-indigo-600 dark:text-indigo-400">
                          {category}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {keys.map(key => {
                            const isChecked = Boolean(formPermissions[key]);
                            const meta = PERMISSION_LABELS[key];

                            return (
                              <label
                                key={key}
                                className={`p-2.5 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                                  isChecked
                                    ? "bg-white dark:bg-slate-900 border-indigo-500/50 shadow-xs"
                                    : "bg-slate-100/50 dark:bg-slate-900/40 border-transparent text-slate-400"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => togglePermission(key)}
                                  className="mt-0.5 h-4 w-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                />
                                <div className="space-y-0.5">
                                  <div className={`font-bold text-[11px] ${isChecked ? "text-slate-900 dark:text-white" : "text-slate-500"}`}>
                                    {meta.label}
                                  </div>
                                  <p className="text-[10px] text-slate-400 leading-tight">
                                    {meta.description}
                                  </p>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* MODAL ACTIONS */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAddEditModal(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black shadow-md cursor-pointer"
                  >
                    {editingStaff ? "Enregistrer les Modifications" : "Créer le Membre & Générer la Fiche"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* RESET PASSWORD MODAL */}
      <AnimatePresence>
        {showPasswordResetModal && resetTargetStaff && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 text-left"
            >
              <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase text-amber-600 bg-amber-50 dark:bg-amber-950 px-2 py-0.5 rounded">
                    Sécurité des Accès
                  </span>
                  <h3 className="font-black text-base text-slate-900 dark:text-white">
                    Réinitialiser le Compte : {resetTargetStaff.fullName}
                  </h3>
                </div>
                <button
                  onClick={() => setShowPasswordResetModal(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1"
                >
                  ✕
                </button>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Un nouveau code temporaire va être généré. L&apos;ancien mot de passe sera immédiatement invalidé et une nouvelle fiche d&apos;accès avec QR code sera produite.
              </p>

              <div className="space-y-1">
                <label className="font-bold text-slate-600 dark:text-slate-400 block text-xs">Nouveau mot de passe temporaire</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newTempPassword}
                    onChange={e => setNewTempPassword(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono font-bold text-indigo-600 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setNewTempPassword(`SS-${Math.floor(100000 + Math.random() * 900000)}`)}
                    className="p-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl text-slate-600 dark:text-slate-300"
                    title="Générer un autre code aléatoire"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  onClick={() => setShowPasswordResetModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  Annuler
                </button>
                <button
                  onClick={handleConfirmPasswordReset}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black shadow-md cursor-pointer"
                >
                  Valider & Générer la Fiche
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* OFFICIAL LOGIN SHEET PRINT/SHARE MODAL */}
      {showLoginSheetModal && sheetAccountTarget && (
        <OfficialLoginSheetModal
          account={sheetAccountTarget}
          onClose={() => setShowLoginSheetModal(false)}
          onOpenPortal={(acc) => {
            const member = staffList.find(s => s.id === acc.id || s.email.toLowerCase() === acc.email?.toLowerCase());
            if (member && onOpenStaffPortal) {
              onOpenStaffPortal(member);
            } else if (member && onSelectStaffPortal) {
              onSelectStaffPortal(member);
            }
          }}
          schoolName="PLATEFORME NATIONALE SMARTSCHOOL RDC"
          provinceName="Kinshasa (Siège National)"
          schoolMotto="Technologie - Éducation - Souveraineté"
          schoolYear="2026-2027"
          creatorName={effectiveOwnerName}
          creatorRole="Propriétaire & Fondateur"
          photoUrl={(sheetAccountTarget as any).photoUrl}
        />
      )}
    </div>
  );
}
