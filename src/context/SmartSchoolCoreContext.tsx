import React, { createContext, useContext, useState, useEffect } from "react";
import { Student, Employee, CustomFunction, CustomService, DeveloperMobileMoneyAccount, PlatformCommissionConfig, Parent, SchoolMobileMoneyAccount } from "../types";
import { safeLocalStorage } from "../utils/safeStorage";

export function searchParentsDatabase(parentsList: Parent[], query: string): Parent[] {
  if (!query || !query.trim()) return [];
  const q = query.toLowerCase().trim();
  return parentsList.filter(p => {
    const fullName = `${p.firstName || ''} ${p.postName || ''} ${p.lastName || ''}`.toLowerCase();
    const reverseName = `${p.lastName || ''} ${p.postName || ''} ${p.firstName || ''}`.toLowerCase();
    const phone = (p.phone || '').toLowerCase();
    const secPhone = (p.secondaryPhone || '').toLowerCase();
    const email = (p.email || '').toLowerCase();
    const accNum = (p.parentAccountNumber || '').toLowerCase();
    const nationalId = (p.nationalId || '').toLowerCase();
    const id = (p.id || '').toLowerCase();
    const childrenStr = (p.childrenNames || []).join(' ').toLowerCase();

    return fullName.includes(q) || 
           reverseName.includes(q) || 
           phone.includes(q) || 
           secPhone.includes(q) || 
           email.includes(q) || 
           accNum.includes(q) || 
           nationalId.includes(q) || 
           id.includes(q) || 
           childrenStr.includes(q);
  });
}

export function generateParentAccountNumber(): string {
  const year = new Date().getFullYear();
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `PAR-${year}-${randomDigits}`;
}
import { 
  PrintTemplateConfig, 
  DEFAULT_PRINT_TEMPLATE, 
  exportToExcel, 
  exportToPDF, 
  printDedicatedHTML 
} from "../services/exportService";

export const DEFAULT_DEVELOPER_MOMO_ACCOUNTS: DeveloperMobileMoneyAccount[] = [
  {
    id: "dev-momo-mpesa",
    provider: "M-Pesa Vodacom",
    holderName: "Ir IT Fred Kalonda (FREDTECH RDC)",
    phone: "+243 812 345 678",
    status: "Actif",
    isPrimary: true
  },
  {
    id: "dev-momo-orange",
    provider: "Orange Money",
    holderName: "Ir IT Fred Kalonda (FREDTECH RDC)",
    phone: "+243 890 000 111",
    status: "Désactivé",
    isPrimary: false
  },
  {
    id: "dev-momo-airtel",
    provider: "Airtel Money",
    holderName: "Ir IT Fred Kalonda",
    phone: "0994202940",
    status: "Actif",
    isPrimary: false
  },
  {
    id: "dev-momo-afrimoney",
    provider: "Afrimoney",
    holderName: "Ir IT Fred Kalonda (FREDTECH RDC)",
    phone: "+243 900 000 000",
    status: "Désactivé",
    isPrimary: false
  }
];

export const DEFAULT_PLATFORM_COMMISSION_CONFIG: PlatformCommissionConfig = {
  defaultRatePercent: 2.0,
  fixedFeeUSD: 0.0,
  isCommissionActive: true,
  primaryAccountId: "dev-momo-mpesa",
  schoolCustomRates: {},
  developerReceivingAccounts: {
    mobileMoney: {
      mpesa: { holderName: "SmartSchool RDC SURL", phone: "+243 812 345 678" },
      orange: { holderName: "SmartSchool RDC SURL", phone: "+243 890 000 000" },
      airtel: { holderName: "Ir IT Fred Kalonda", phone: "0994202940" },
      afrimoney: { holderName: "SmartSchool RDC SURL", phone: "+243 900 000 000" }
    },
    bankCard: {
      bankName: "RAWBANK RDC",
      holderName: "SMARTSCHOOL RDC SURL",
      accountNumber: "0001-9988776655-01"
    }
  }
};

export const DEFAULT_SCHOOL_MOMO_ACCOUNTS: SchoolMobileMoneyAccount[] = [
  {
    id: "sch-momo-mpesa-01",
    schoolId: "sch-001",
    schoolName: "Complexe Scolaire SmartSchool RDC",
    provider: "M-Pesa Vodacom",
    accountNumber: "0812888102",
    holderName: "CS SMARTSCHOOL RDC (Caisse Principale)",
    merchantCode: "554433",
    instructions: "Tapez *1112*1*0812888102*Montant# puis confirmez avec votre PIN. Copiez le numéro de référence SMS de la transaction.",
    isActive: true,
    currencySupported: ["USD", "CDF"],
    createdAt: "2026-01-15T08:00:00.000Z"
  },
  {
    id: "sch-momo-orange-01",
    schoolId: "sch-001",
    schoolName: "Complexe Scolaire SmartSchool RDC",
    provider: "Orange Money",
    accountNumber: "0890002233",
    holderName: "CS SMARTSCHOOL RDC - FRAIS SCOLAIRES",
    merchantCode: "OR-9988",
    instructions: "Composez *144*2*1*0890002233*Montant# puis validez. Saisissez la référence de confirmation.",
    isActive: true,
    currencySupported: ["USD", "CDF"],
    createdAt: "2026-01-15T08:00:00.000Z"
  },
  {
    id: "sch-momo-airtel-01",
    schoolId: "sch-001",
    schoolName: "Complexe Scolaire SmartSchool RDC",
    provider: "Airtel Money",
    accountNumber: "0994202940",
    holderName: "COMPLEXE SCOLAIRE SMARTSCHOOL",
    merchantCode: "AIR-4455",
    instructions: "Tapez *501*1*0994202940*Montant# puis entrez votre code secret. Gardez l'ID de transaction pour vérification.",
    isActive: true,
    currencySupported: ["USD", "CDF"],
    createdAt: "2026-01-15T08:00:00.000Z"
  },
  {
    id: "sch-momo-afrimoney-01",
    schoolId: "sch-001",
    schoolName: "Complexe Scolaire SmartSchool RDC",
    provider: "Afrimoney",
    accountNumber: "0900001122",
    holderName: "CS SMARTSCHOOL RDC COMPTE OFFICIEL",
    instructions: "Composez *120*1*0900001122*Montant# et confirmez. Reportez la référence de paiement.",
    isActive: false,
    currencySupported: ["USD", "CDF"],
    createdAt: "2026-01-15T08:00:00.000Z"
  }
];

export const DEFAULT_CUSTOM_SERVICES: CustomService[] = [
  { id: "serv-1", name: "Direction Générale", code: "SERV-DIR", description: "Cabinet de la Direction Générale et Haute Instance", status: "Actif" },
  { id: "serv-2", name: "Préfecture & Pédagogie", code: "SERV-PREF", description: "Supervision des études, programmes scolaires et corps enseignant", status: "Actif" },
  { id: "serv-3", name: "Comptabilité & Caisse", code: "SERV-COMPT", description: "Gestion financière, recouvrement des frais et paie du personnel", status: "Actif" },
  { id: "serv-4", name: "Secrétariat Administratif", code: "SERV-SEC", description: "Inscriptions, correspondances officielles et archivage", status: "Actif" },
  { id: "serv-5", name: "Discipline & Surveillance", code: "SERV-DISC", description: "Encadrement de la discipline, présence des élèves et sécurité interne", status: "Actif" },
  { id: "serv-6", name: "Informatique & Laboratoire", code: "SERV-INFO", description: "Infrastructure réseau, salle multimédia et laboratoire scientifique", status: "Actif" },
  { id: "serv-7", name: "Bibliothèque & Documentation", code: "SERV-BIB", description: "Gestion du fonds documentaire et prêt d'ouvrages", status: "Actif" },
  { id: "serv-8", name: "Santé & Infirmerie", code: "SERV-SANTE", description: "Soins de premiers secours et suivi sanitaire de la communauté scolaire", status: "Actif" },
  { id: "serv-9", name: "Maintenance & Logistique", code: "SERV-MAINT", description: "Entretien des bâtiments, électricité, plomberie et propreté", status: "Actif" },
  { id: "serv-10", name: "Sécurité & Gardiennage", code: "SERV-SECU", description: "Protection physique du site, contrôle des accès et rondes", status: "Actif" },
  { id: "serv-11", name: "Transport Scolaire", code: "SERV-TR", description: "Gestion de la flotte de bus et circuits de ramassage", status: "Actif" },
  { id: "serv-12", name: "Cantine & Restauration", code: "SERV-CANT", description: "Service de restauration pour élèves et personnel", status: "Actif" }
];

export const DEFAULT_CUSTOM_FUNCTIONS: CustomFunction[] = [
  {
    id: "func-1",
    name: "Promoteur / Fondateur",
    category: "Administration",
    description: "Propriétaire et représentant légal de l'établissement scolaire",
    hierarchyLevel: 1,
    serviceName: "Direction Générale",
    code: "DIR-01",
    color: "#4f46e5",
    status: "Actif",
    permissions: ["system_admin", "manage_hr", "manage_finances", "view_reports", "manage_school_config"]
  },
  {
    id: "func-2",
    name: "Directeur Général / Chef d'Établissement",
    category: "Administration",
    description: "Supervision globale administrative, financière et pédagogique",
    hierarchyLevel: 1,
    serviceName: "Direction Générale",
    code: "DIR-02",
    color: "#4f46e5",
    status: "Actif",
    permissions: ["manage_students", "grade_entry", "manage_hr", "manage_finances", "manage_payroll", "manage_discipline", "view_reports"]
  },
  {
    id: "func-3",
    name: "Préfet des Études",
    category: "Enseignement",
    description: "Responsable de la pédagogie, de l'organisation des cours et examens",
    hierarchyLevel: 2,
    serviceName: "Préfecture & Pédagogie",
    code: "PREF-01",
    color: "#0284c7",
    status: "Actif",
    permissions: ["manage_students", "grade_entry", "manage_discipline", "view_reports"]
  },
  {
    id: "func-4",
    name: "Directeur des Études (Directeur Pédagogique)",
    category: "Enseignement",
    description: "Coordination des programmes scolaires, réunions pédagogiques et inspecteurs",
    hierarchyLevel: 2,
    serviceName: "Préfecture & Pédagogie",
    code: "PREF-02",
    color: "#0284c7",
    status: "Actif",
    permissions: ["manage_students", "grade_entry", "view_reports"]
  },
  {
    id: "func-5",
    name: "Conseiller de Discipline / Surveillant Général",
    category: "Discipline",
    description: "Maintien de l'ordre, gestion des retards, absences et fiches de conduite",
    hierarchyLevel: 2,
    serviceName: "Discipline & Surveillance",
    code: "DISC-01",
    color: "#d97706",
    status: "Actif",
    permissions: ["manage_students", "manage_discipline"]
  },
  {
    id: "func-6",
    name: "Chef Comptable",
    category: "Comptabilité",
    description: "Gestion de la trésorerie, suivi des frais d'écolage et bilans financiers",
    hierarchyLevel: 3,
    serviceName: "Comptabilité & Caisse",
    code: "COMPT-01",
    color: "#059669",
    status: "Actif",
    permissions: ["manage_finances", "manage_payroll", "view_reports"]
  },
  {
    id: "func-7",
    name: "Caissier / Percepteur",
    category: "Comptabilité",
    description: "Encaissement au guichet, enregistrement Mobile Money et délivrance des reçus",
    hierarchyLevel: 3,
    serviceName: "Comptabilité & Caisse",
    code: "COMPT-02",
    color: "#059669",
    status: "Actif",
    permissions: ["manage_finances"]
  },
  {
    id: "func-8",
    name: "Secrétaire de Direction",
    category: "Administration",
    description: "Réception, inscriptions des élèves, gestion des courriers et attestations",
    hierarchyLevel: 3,
    serviceName: "Secrétariat Administratif",
    code: "SEC-01",
    color: "#7c3aed",
    status: "Actif",
    permissions: ["manage_students"]
  },
  {
    id: "func-9",
    name: "Enseignant Titulaire / Professeur",
    category: "Enseignement",
    description: "Dispense des cours, tenue des journaux de classe et encodage des points",
    hierarchyLevel: 4,
    serviceName: "Préfecture & Pédagogie",
    code: "ENS-01",
    color: "#16a34a",
    status: "Actif",
    permissions: ["grade_entry"]
  },
  {
    id: "func-10",
    name: "Chef de Laboratoire & Informatique",
    category: "Technique",
    description: "Maintenance du parc informatique, gestion des travaux pratiques et réseau",
    hierarchyLevel: 3,
    serviceName: "Informatique & Laboratoire",
    code: "LAB-01",
    color: "#2563eb",
    status: "Actif",
    permissions: ["manage_inventory"]
  },
  {
    id: "func-11",
    name: "Bibliothécaire",
    category: "Administration",
    description: "Gestion des livres, prêts aux élèves et manuels scolaires MINEPSP",
    hierarchyLevel: 4,
    serviceName: "Bibliothèque & Documentation",
    code: "BIB-01",
    color: "#9333ea",
    status: "Actif",
    permissions: ["manage_inventory"]
  },
  {
    id: "func-12",
    name: "Infirmière Scolaire",
    category: "Santé",
    description: "Soins médicaux d'urgence, tenue des carnets de santé et fiches sanitaires",
    hierarchyLevel: 4,
    serviceName: "Santé & Infirmerie",
    code: "SANTE-01",
    color: "#e11d48",
    status: "Actif",
    permissions: []
  },
  {
    id: "func-13",
    name: "Agent de Sécurité / Gardien",
    category: "Sécurité",
    description: "Sécurisation des accès, gardiennage nocturne et filtrage des visiteurs",
    hierarchyLevel: 5,
    serviceName: "Sécurité & Gardiennage",
    code: "SECU-01",
    color: "#dc2626",
    status: "Actif",
    permissions: []
  },
  {
    id: "func-14",
    name: "Chauffeur de Bus Scolaire",
    category: "Technique",
    description: "Conduite du bus de ramassage et entretien de premier niveau des véhicules",
    hierarchyLevel: 5,
    serviceName: "Transport Scolaire",
    code: "TR-01",
    color: "#ea580c",
    status: "Actif",
    permissions: []
  },
  {
    id: "func-15",
    name: "Technicien de Surface / Agent d'Entretien",
    category: "Entretien",
    description: "Nettoyage des salles de classe, des locaux administratifs et hygiène",
    hierarchyLevel: 5,
    serviceName: "Maintenance & Logistique",
    code: "MAINT-01",
    color: "#64748b",
    status: "Actif",
    permissions: []
  }
];

interface SmartSchoolCoreContextType {
  printConfig: PrintTemplateConfig;
  updatePrintConfig: (newConfig: Partial<PrintTemplateConfig>) => void;
  
  // Custom Services & Custom Functions
  customServices: CustomService[];
  customFunctions: CustomFunction[];
  addCustomService: (serv: Omit<CustomService, "id">) => void;
  updateCustomService: (serv: CustomService) => void;
  toggleCustomServiceStatus: (id: string) => void;
  deleteCustomService: (id: string, employees?: Employee[]) => { success: boolean; message: string };
  
  addCustomFunction: (fn: Omit<CustomFunction, "id">) => void;
  updateCustomFunction: (fn: CustomFunction) => void;
  toggleCustomFunctionStatus: (id: string) => void;
  deleteCustomFunction: (id: string, employees?: Employee[]) => { success: boolean; message: string };
  getFunctionPermissions: (functionName: string) => string[];

  // Developer Mobile Money & Platform Commission
  developerMomoAccounts: DeveloperMobileMoneyAccount[];
  platformCommissionConfig: PlatformCommissionConfig;
  updateDeveloperMomoAccount: (account: DeveloperMobileMoneyAccount) => void;
  toggleDeveloperMomoStatus: (id: string) => void;
  setPrimaryDeveloperMomoAccount: (id: string) => void;
  updatePlatformCommissionRate: (rate: number, actorName?: string) => void;
  togglePlatformCommissionActive: (active?: boolean, actorName?: string) => void;
  getPrimaryDeveloperMomoAccount: () => DeveloperMobileMoneyAccount | undefined;
  setSchoolCustomCommission: (schoolId: string, schoolName: string, rate: number, isActive: boolean, actorName?: string, notes?: string) => void;
  removeSchoolCustomCommission: (schoolId: string, actorName?: string) => void;
  updateDeveloperReceivingAccounts: (accounts: PlatformCommissionConfig['developerReceivingAccounts'], actorName?: string) => void;
  calculatePaymentCommission: (amount: number, schoolId?: string) => { ratePercent: number; commissionAmount: number; netSchoolAmount: number; isCommissionActive: boolean; status: "À transférer" | "Transféré" | "Exonéré" };
  addCommissionAuditLog: (log: Omit<CommissionAuditLogEntry, "id" | "timestamp">) => void;

  // School Mobile Money Accounts (Configured by each individual school)
  schoolMobileMoneyAccounts: SchoolMobileMoneyAccount[];
  getSchoolMobileMoneyAccounts: (schoolId?: string) => SchoolMobileMoneyAccount[];
  addSchoolMobileMoneyAccount: (account: Omit<SchoolMobileMoneyAccount, "id" | "createdAt">) => SchoolMobileMoneyAccount;
  updateSchoolMobileMoneyAccount: (id: string, updates: Partial<SchoolMobileMoneyAccount>) => void;
  toggleSchoolMobileMoneyAccount: (id: string) => void;
  deleteSchoolMobileMoneyAccount: (id: string) => void;

  exportStudentsExcel: (studentsList: Student[], titleSuffix?: string, userName?: string) => void;
  exportEmployeesExcel: (employeesList: Employee[], titleSuffix?: string, userName?: string) => void;
  exportStudentsPDF: (studentsList: Student[], titleSuffix?: string, userName?: string, orientation?: "portrait" | "landscape") => void;
  exportEmployeesPDF: (employeesList: Employee[], titleSuffix?: string, userName?: string, orientation?: "portrait" | "landscape") => void;
  exportTableExcel: (title: string, headers: string[], rows: (string | number)[][], filename: string, userName?: string) => void;
  exportTablePDF: (title: string, headers: string[], rows: (string | number)[][], filename: string, userName?: string, orientation?: "portrait" | "landscape") => void;
  printDedicatedTable: (title: string, headers: string[], rows: (string | number)[][], subtitle?: string) => void;
}

const SmartSchoolCoreContext = createContext<SmartSchoolCoreContextType | undefined>(undefined);

export const SmartSchoolCoreProvider: React.FC<{ children: React.ReactNode; initialSchoolName?: string }> = ({ 
  children, 
  initialSchoolName 
}) => {
  const [printConfig, setPrintConfig] = useState<PrintTemplateConfig>(() => {
    const saved = safeLocalStorage.getItem("ss_print_template_config");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_PRINT_TEMPLATE, ...parsed };
      } catch (e) {
        console.error("Error parsing print template config:", e);
      }
    }
    return {
      ...DEFAULT_PRINT_TEMPLATE,
      schoolName: initialSchoolName || DEFAULT_PRINT_TEMPLATE.schoolName
    };
  });

  // Services State
  const [customServices, setCustomServices] = useState<CustomService[]>(() => {
    const saved = safeLocalStorage.getItem("ss_custom_services");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error("Error parsing custom services:", e);
      }
    }
    return DEFAULT_CUSTOM_SERVICES;
  });

  // Functions State
  const [customFunctions, setCustomFunctions] = useState<CustomFunction[]>(() => {
    const saved = safeLocalStorage.getItem("ss_custom_functions");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error("Error parsing custom functions:", e);
      }
    }
    return DEFAULT_CUSTOM_FUNCTIONS;
  });

  // Developer Mobile Money State
  const [developerMomoAccounts, setDeveloperMomoAccounts] = useState<DeveloperMobileMoneyAccount[]>(() => {
    const saved = safeLocalStorage.getItem("ss_developer_momo_accounts");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error("Error parsing developer momo accounts:", e);
      }
    }
    return DEFAULT_DEVELOPER_MOMO_ACCOUNTS;
  });

  // Platform Commission State
  const [platformCommissionConfig, setPlatformCommissionConfig] = useState<PlatformCommissionConfig>(() => {
    const saved = safeLocalStorage.getItem("ss_platform_commission_config");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_PLATFORM_COMMISSION_CONFIG, ...parsed };
      } catch (e) {
        console.error("Error parsing platform commission config:", e);
      }
    }
    return DEFAULT_PLATFORM_COMMISSION_CONFIG;
  });

  // Sync state to localStorage
  useEffect(() => {
    safeLocalStorage.setItem("ss_developer_momo_accounts", JSON.stringify(developerMomoAccounts));
  }, [developerMomoAccounts]);

  useEffect(() => {
    safeLocalStorage.setItem("ss_platform_commission_config", JSON.stringify(platformCommissionConfig));
  }, [platformCommissionConfig]);

  // Handlers for Developer Mobile Money
  const updateDeveloperMomoAccount = (account: DeveloperMobileMoneyAccount) => {
    setDeveloperMomoAccounts(prev => prev.map(a => a.id === account.id ? { ...account, updatedAt: new Date().toISOString() } : a));
  };

  const toggleDeveloperMomoStatus = (id: string) => {
    setDeveloperMomoAccounts(prev => prev.map(a => {
      if (a.id === id) {
        const newStatus = a.status === "Actif" ? "Désactivé" : "Actif";
        return { ...a, status: newStatus, updatedAt: new Date().toISOString() };
      }
      return a;
    }));
  };

  const setPrimaryDeveloperMomoAccount = (id: string) => {
    setDeveloperMomoAccounts(prev => prev.map(a => ({
      ...a,
      isPrimary: a.id === id,
      status: a.id === id ? "Actif" : a.status, // Auto-activate if setting as primary
      updatedAt: new Date().toISOString()
    })));
    setPlatformCommissionConfig(prev => ({ ...prev, primaryAccountId: id }));
  };

  const addCommissionAuditLog = (log: Omit<CommissionAuditLogEntry, "id" | "timestamp">) => {
    const newEntry: CommissionAuditLogEntry = {
      ...log,
      id: `comm-log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString()
    };
    setPlatformCommissionConfig(prev => ({
      ...prev,
      auditLogs: [newEntry, ...(prev.auditLogs || [])]
    }));
  };

  const updatePlatformCommissionRate = (rate: number, actorName = "Propriétaire SmartSchool") => {
    const validRate = Math.max(0, Math.min(100, rate));
    const oldRate = platformCommissionConfig.defaultRatePercent;
    setPlatformCommissionConfig(prev => ({ ...prev, defaultRatePercent: validRate }));
    addCommissionAuditLog({
      actor: actorName,
      actorRole: "Propriétaire de la Plateforme",
      action: "Modification Taux Global de Commission",
      oldValue: `${oldRate}%`,
      newValue: `${validRate}%`,
      notes: "Mise à jour du barème par défaut de la commission SmartSchool RDC"
    });
  };

  const togglePlatformCommissionActive = (active?: boolean, actorName = "Propriétaire SmartSchool") => {
    const nextState = active !== undefined ? active : !platformCommissionConfig.isCommissionActive;
    const oldState = platformCommissionConfig.isCommissionActive;
    setPlatformCommissionConfig(prev => ({
      ...prev,
      isCommissionActive: nextState
    }));
    addCommissionAuditLog({
      actor: actorName,
      actorRole: "Propriétaire de la Plateforme",
      action: "Changement Statut Global Commission",
      oldValue: oldState ? "Activée" : "Désactivée",
      newValue: nextState ? "Activée" : "Désactivée",
      notes: nextState ? "Activation de la commission SmartSchool sur les encaissements" : "Désactivation globale de la commission"
    });
  };

  const setSchoolCustomCommission = (
    schoolId: string, 
    schoolName: string, 
    rate: number, 
    isActive: boolean, 
    actorName = "Propriétaire SmartSchool",
    notes?: string
  ) => {
    const validRate = Math.max(0, Math.min(100, rate));
    const oldSetting = platformCommissionConfig.schoolCustomRates[schoolId];
    const oldValStr = typeof oldSetting === "object" && oldSetting !== null 
      ? `${oldSetting.ratePercent}% (${oldSetting.isCommissionActive ? 'Active' : 'Désactivée'})`
      : typeof oldSetting === "number" 
      ? `${oldSetting}%`
      : "Barème global par défaut (2.0%)";

    const newSetting: SchoolCommissionCustomSetting = {
      schoolId,
      schoolName,
      ratePercent: validRate,
      isCommissionActive: isActive,
      updatedAt: new Date().toISOString(),
      updatedBy: actorName,
      notes
    };

    setPlatformCommissionConfig(prev => ({
      ...prev,
      schoolCustomRates: {
        ...prev.schoolCustomRates,
        [schoolId]: newSetting
      }
    }));

    addCommissionAuditLog({
      actor: actorName,
      actorRole: "Propriétaire de la Plateforme",
      action: "Configuration Commission Établissement",
      targetSchoolId: schoolId,
      targetSchoolName: schoolName,
      oldValue: oldValStr,
      newValue: `${validRate}% (${isActive ? 'Active' : 'Commission Désactivée'})`,
      notes: notes || `Modification de la commission pour l'école ${schoolName}`
    });
  };

  const removeSchoolCustomCommission = (schoolId: string, actorName = "Propriétaire SmartSchool") => {
    const oldSetting = platformCommissionConfig.schoolCustomRates[schoolId];
    if (!oldSetting) return;

    setPlatformCommissionConfig(prev => {
      const updated = { ...prev.schoolCustomRates };
      delete updated[schoolId];
      return { ...prev, schoolCustomRates: updated };
    });

    addCommissionAuditLog({
      actor: actorName,
      actorRole: "Propriétaire de la Plateforme",
      action: "Rétablissement Commission Standard",
      targetSchoolId: schoolId,
      oldValue: "Taux personnalisé",
      newValue: `Barème standard (${platformCommissionConfig.defaultRatePercent}%)`,
      notes: "Retour au taux par défaut de la plateforme"
    });
  };

  const updateDeveloperReceivingAccounts = (
    accounts: PlatformCommissionConfig['developerReceivingAccounts'],
    actorName = "Propriétaire SmartSchool"
  ) => {
    setPlatformCommissionConfig(prev => ({
      ...prev,
      developerReceivingAccounts: accounts
    }));
    addCommissionAuditLog({
      actor: actorName,
      actorRole: "Propriétaire de la Plateforme",
      action: "Mise à Jour Comptes de Réception Plateforme",
      oldValue: "Anciennes coordonnées bancaires/momo",
      newValue: "Nouvelles coordonnées enregistrées",
      notes: "Comptes de reversement des commissions du propriétaire mis à jour"
    });
  };

  const calculatePaymentCommission = (amount: number, schoolId?: string) => {
    if (!platformCommissionConfig.isCommissionActive) {
      return {
        ratePercent: 0,
        commissionAmount: 0,
        netSchoolAmount: amount,
        isCommissionActive: false,
        status: "Exonéré" as const
      };
    }

    let rate = platformCommissionConfig.defaultRatePercent;
    let isActiveForSchool = true;

    if (schoolId && platformCommissionConfig.schoolCustomRates[schoolId]) {
      const custom = platformCommissionConfig.schoolCustomRates[schoolId];
      if (typeof custom === "number") {
        rate = custom;
      } else if (typeof custom === "object" && custom !== null) {
        rate = custom.ratePercent;
        isActiveForSchool = custom.isCommissionActive;
      }
    }

    if (!isActiveForSchool || rate <= 0) {
      return {
        ratePercent: 0,
        commissionAmount: 0,
        netSchoolAmount: amount,
        isCommissionActive: false,
        status: "Exonéré" as const
      };
    }

    const commissionAmount = Number(((amount * rate) / 100).toFixed(2));
    const netSchoolAmount = Number((amount - commissionAmount).toFixed(2));

    return {
      ratePercent: rate,
      commissionAmount,
      netSchoolAmount,
      isCommissionActive: true,
      status: "À transférer" as const
    };
  };

  const getPrimaryDeveloperMomoAccount = (): DeveloperMobileMoneyAccount | undefined => {
    return developerMomoAccounts.find(a => a.id === platformCommissionConfig.primaryAccountId) || developerMomoAccounts.find(a => a.isPrimary) || developerMomoAccounts[0];
  };

  useEffect(() => {
    safeLocalStorage.setItem("ss_custom_functions", JSON.stringify(customFunctions));
  }, [customFunctions]);

  // School Mobile Money Accounts State (Configurable by each school)
  const [schoolMobileMoneyAccounts, setSchoolMobileMoneyAccounts] = useState<SchoolMobileMoneyAccount[]>(() => {
    const saved = safeLocalStorage.getItem("ss_school_momo_accounts");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error("Error parsing school momo accounts:", e);
      }
    }
    return DEFAULT_SCHOOL_MOMO_ACCOUNTS;
  });

  useEffect(() => {
    safeLocalStorage.setItem("ss_school_momo_accounts", JSON.stringify(schoolMobileMoneyAccounts));
  }, [schoolMobileMoneyAccounts]);

  const getSchoolMobileMoneyAccounts = (schoolId?: string): SchoolMobileMoneyAccount[] => {
    if (!schoolId || schoolId === "default" || schoolId === "all") {
      return schoolMobileMoneyAccounts;
    }
    const filtered = schoolMobileMoneyAccounts.filter(a => a.schoolId === schoolId);
    return filtered.length > 0 ? filtered : schoolMobileMoneyAccounts;
  };

  const addSchoolMobileMoneyAccount = (account: Omit<SchoolMobileMoneyAccount, "id" | "createdAt">): SchoolMobileMoneyAccount => {
    const newAccount: SchoolMobileMoneyAccount = {
      ...account,
      id: `sch-momo-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setSchoolMobileMoneyAccounts(prev => [...prev, newAccount]);
    return newAccount;
  };

  const updateSchoolMobileMoneyAccount = (id: string, updates: Partial<SchoolMobileMoneyAccount>) => {
    setSchoolMobileMoneyAccounts(prev => prev.map(a => a.id === id ? { ...a, ...updates, updatedAt: new Date().toISOString() } : a));
  };

  const toggleSchoolMobileMoneyAccount = (id: string) => {
    setSchoolMobileMoneyAccounts(prev => prev.map(a => {
      if (a.id === id) {
        return { ...a, isActive: !a.isActive, updatedAt: new Date().toISOString() };
      }
      return a;
    }));
  };

  const deleteSchoolMobileMoneyAccount = (id: string) => {
    setSchoolMobileMoneyAccounts(prev => prev.filter(a => a.id !== id));
  };

  // CRUD for Services
  const addCustomService = (serv: Omit<CustomService, "id">) => {
    const newService: CustomService = {
      ...serv,
      id: `serv-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    setCustomServices(prev => [...prev, newService]);
  };

  const updateCustomService = (serv: CustomService) => {
    setCustomServices(prev => prev.map(s => s.id === serv.id ? serv : s));
  };

  const toggleCustomServiceStatus = (id: string) => {
    setCustomServices(prev => prev.map(s => {
      if (s.id === id) {
        return { ...s, status: s.status === "Actif" ? "Inactif" : "Actif" };
      }
      return s;
    }));
  };

  const deleteCustomService = (id: string, employees: Employee[] = []) => {
    const serviceToDelete = customServices.find(s => s.id === id);
    if (!serviceToDelete) return { success: false, message: "Service introuvable." };

    // Check if any active function belongs to this service
    const attachedFunctions = customFunctions.filter(f => f.serviceName.toLowerCase() === serviceToDelete.name.toLowerCase() || f.serviceId === id);
    if (attachedFunctions.length > 0) {
      return { 
        success: false, 
        message: `Impossible de supprimer le service "${serviceToDelete.name}". ${attachedFunctions.length} fonction(s) y sont encore rattachée(s) (${attachedFunctions.map(f => f.name).join(", ")}).` 
      };
    }

    // Check if any employee is in this service
    const attachedEmployees = employees.filter(e => e.service?.toLowerCase() === serviceToDelete.name.toLowerCase());
    if (attachedEmployees.length > 0) {
      return {
        success: false,
        message: `Impossible de supprimer le service "${serviceToDelete.name}". ${attachedEmployees.length} agent(s) y sont assigné(s).`
      };
    }

    setCustomServices(prev => prev.filter(s => s.id !== id));
    return { success: true, message: "Service supprimé avec succès." };
  };

  // CRUD for Functions
  const addCustomFunction = (fn: Omit<CustomFunction, "id">) => {
    const newFn: CustomFunction = {
      ...fn,
      id: `func-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    setCustomFunctions(prev => [...prev, newFn]);
  };

  const updateCustomFunction = (fn: CustomFunction) => {
    setCustomFunctions(prev => prev.map(f => f.id === fn.id ? fn : f));
  };

  const toggleCustomFunctionStatus = (id: string) => {
    setCustomFunctions(prev => prev.map(f => {
      if (f.id === id) {
        return { ...f, status: f.status === "Actif" ? "Inactif" : "Actif" };
      }
      return f;
    }));
  };

  const deleteCustomFunction = (id: string, employees: Employee[] = []) => {
    const fnToDelete = customFunctions.find(f => f.id === id);
    if (!fnToDelete) return { success: false, message: "Fonction introuvable." };

    // Check if any employee currently holds this function
    const assignedEmployees = employees.filter(e => e.function.trim().toLowerCase() === fnToDelete.name.trim().toLowerCase());
    if (assignedEmployees.length > 0) {
      return {
        success: false,
        message: `Impossible de supprimer la fonction "${fnToDelete.name}". ${assignedEmployees.length} agent(s) y sont actuellement affecté(s) (${assignedEmployees.slice(0, 3).map(e => `${e.lastName} ${e.firstName}`).join(", ")}${assignedEmployees.length > 3 ? '...' : ''}).`
      };
    }

    setCustomFunctions(prev => prev.filter(f => f.id !== id));
    return { success: true, message: "Fonction supprimée avec succès." };
  };

  const getFunctionPermissions = (functionName: string): string[] => {
    const found = customFunctions.find(f => f.name.trim().toLowerCase() === functionName.trim().toLowerCase());
    return found ? found.permissions : [];
  };

  // Sync initial school name if changed
  useEffect(() => {
    if (initialSchoolName && initialSchoolName !== printConfig.schoolName) {
      setPrintConfig(prev => ({ ...prev, schoolName: initialSchoolName }));
    }
  }, [initialSchoolName]);

  const updatePrintConfig = (newConfig: Partial<PrintTemplateConfig>) => {
    setPrintConfig(prev => {
      const updated = { ...prev, ...newConfig };
      safeLocalStorage.setItem("ss_print_template_config", JSON.stringify(updated));
      return updated;
    });
  };

  // Helper: Export Students to XLSX
  const exportStudentsExcel = (studentsList: Student[], titleSuffix = "OFFICIELLE", userName = "Directeur Pédagogique") => {
    const headers: string[] = ["N°", "Matricule", "Nom", "Post-nom & Prénom", "Sexe", "Classe", "Option", "Statut", "Tuteur", "Téléphone Tuteur", "Date Inscription"];
    
    // Check fields configuration
    if (!printConfig.showPhone) headers.splice(headers.indexOf("Téléphone Tuteur"), 1);
    if (!printConfig.showStatus) headers.splice(headers.indexOf("Statut"), 1);

    const rows = studentsList.map((s, idx) => {
      const nameParts = s.lastName ? s.lastName.split(" ") : ["", ""];
      const row: (string | number)[] = [
        idx + 1,
        s.registrationNumber || s.id || `ELE-2026-${idx + 1}`,
        nameParts[0] || s.lastName || "N/A",
        `${nameParts.slice(1).join(" ")} ${s.firstName}`.trim(),
        s.gender || "M",
        s.className || "N/A",
        s.optionName || "Général",
        s.status || "Actif",
        s.parentName || "N/A",
        s.parentPhone || "N/A",
        s.createdAtDate || new Date().toLocaleDateString("fr-FR")
      ];
      return row;
    });

    const title = `LISTE DES ÉLÈVES - ${titleSuffix.toUpperCase()}`;
    const filename = `Liste_Eleves_${titleSuffix.replace(/\s+/g, "_")}_${printConfig.schoolYear}`;

    exportToExcel({
      title,
      subtitle: `Total : ${studentsList.length} Élève(s)`,
      headers,
      rows,
      filename,
      schoolConfig: printConfig,
      userName
    });
  };

  // Helper: Export Employees to XLSX
  const exportEmployeesExcel = (employeesList: Employee[], titleSuffix = "PERSONNEL", userName = "Direction RH") => {
    const headers = ["N°", "Matricule", "Nom", "Prénom", "Sexe", "Fonction / Poste", "Département / Service", "Téléphone", "E-mail", "Statut", "Date d'embauche"];
    
    const rows = employeesList.map((e, idx) => [
      idx + 1,
      e.matricule || `EMP-2026-${idx + 1}`,
      e.lastName || "N/A",
      e.firstName || "N/A",
      e.gender || "M",
      e.function || "Enseignant",
      e.department || e.service || "Pédagogie",
      e.phone || "N/A",
      e.email || "N/A",
      e.status || "Actif",
      e.hireDate || "01/09/2024"
    ]);

    const title = `LISTE DU PERSONNEL & ENSEIGNANTS - ${titleSuffix.toUpperCase()}`;
    const filename = `Liste_Personnel_${titleSuffix.replace(/\s+/g, "_")}_${printConfig.schoolYear}`;

    exportToExcel({
      title,
      subtitle: `Total : ${employeesList.length} Agent(s)`,
      headers,
      rows,
      filename,
      schoolConfig: printConfig,
      userName
    });
  };

  // Helper: Export Students to PDF
  const exportStudentsPDF = (
    studentsList: Student[], 
    titleSuffix = "OFFICIELLE", 
    userName = "Directeur Pédagogique",
    orientation: "portrait" | "landscape" = "landscape"
  ) => {
    const headers = ["N°", "Matricule", "Nom & Prénom", "Sexe", "Classe", "Option", "Statut", "Tuteur & Contact"];
    
    const rows = studentsList.map((s, idx) => [
      idx + 1,
      s.registrationNumber || s.id || `ELE-${idx + 1}`,
      `${s.lastName} ${s.firstName}`,
      s.gender || "M",
      s.className || "N/A",
      s.optionName || "Général",
      s.status || "Actif",
      `${s.parentName || "Tuteur"} (${s.parentPhone || "S/C"})`
    ]);

    const title = `LISTE OFFICIELLE DES ÉLÈVES - ${titleSuffix.toUpperCase()}`;
    const filename = `Liste_Eleves_${titleSuffix.replace(/\s+/g, "_")}_${printConfig.schoolYear}`;

    exportToPDF({
      title,
      subtitle: `Effectif : ${studentsList.length} Élèves | Année Scolaire ${printConfig.schoolYear}`,
      headers,
      rows,
      filename,
      schoolConfig: printConfig,
      userName,
      orientation
    });
  };

  // Helper: Export Employees to PDF
  const exportEmployeesPDF = (
    employeesList: Employee[], 
    titleSuffix = "PERSONNEL", 
    userName = "Direction RH",
    orientation: "portrait" | "landscape" = "portrait"
  ) => {
    const headers = ["N°", "Matricule", "Nom & Prénom", "Sexe", "Fonction / Poste", "Département", "Téléphone", "Statut"];
    
    const rows = employeesList.map((e, idx) => [
      idx + 1,
      e.matricule || `EMP-${idx + 1}`,
      `${e.lastName} ${e.firstName}`,
      e.gender || "M",
      e.function || "Enseignant",
      e.department || e.service || "Pédagogie",
      e.phone || "N/A",
      e.status || "Actif"
    ]);

    const title = `LISTE OFFICIELLE DU PERSONNEL & ENSEIGNANTS - ${titleSuffix.toUpperCase()}`;
    const filename = `Liste_Personnel_${titleSuffix.replace(/\s+/g, "_")}_${printConfig.schoolYear}`;

    exportToPDF({
      title,
      subtitle: `Effectif : ${employeesList.length} Agents | Année Scolaire ${printConfig.schoolYear}`,
      headers,
      rows,
      filename,
      schoolConfig: printConfig,
      userName,
      orientation
    });
  };

  // Helper: Generic Table Excel Export
  const exportTableExcel = (title: string, headers: string[], rows: (string | number)[][], filename: string, userName = "Admin") => {
    exportToExcel({
      title,
      headers,
      rows,
      filename,
      schoolConfig: printConfig,
      userName
    });
  };

  // Helper: Generic Table PDF Export
  const exportTablePDF = (
    title: string, 
    headers: string[], 
    rows: (string | number)[][], 
    filename: string, 
    userName = "Admin",
    orientation: "portrait" | "landscape" = "portrait"
  ) => {
    exportToPDF({
      title,
      headers,
      rows,
      filename,
      schoolConfig: printConfig,
      userName,
      orientation
    });
  };

  // Helper: Dedicated Print Window trigger
  const printDedicatedTable = (title: string, headers: string[], rows: (string | number)[][], subtitle?: string) => {
    const tableHeadersHTML = headers.map(h => `<th>${h}</th>`).join("");
    const tableRowsHTML = rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("");

    const dateStr = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

    const html = `
      <div class="header">
        <div>
          <div class="header-title">${printConfig.schoolName.toUpperCase()}</div>
          <div class="header-sub">RÉPUBLIQUE DÉMOCRATIQUE DU CONGO • Province : ${printConfig.province}</div>
          <div class="header-sub">Devise : "${printConfig.schoolMotto}" | Tél : ${printConfig.phone} | Année Scolaire : ${printConfig.schoolYear}</div>
        </div>
        <div style="text-align: right; font-size: 10px; color: #64748b;">
          <div>Code MINEPSP : <strong>${printConfig.minepspConformityCode}</strong></div>
          <div>Imprimé le : ${dateStr}</div>
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <h2 style="font-size: 15px; font-weight: 800; color: #0f172a; text-transform: uppercase;">${title}</h2>
        ${subtitle ? `<p style="font-size: 11px; color: #475569; margin-top: 2px;">${subtitle}</p>` : ""}
      </div>

      <table>
        <thead>
          <tr>${tableHeadersHTML}</tr>
        </thead>
        <tbody>
          ${tableRowsHTML}
        </tbody>
      </table>

      <div class="stamp-box">
        <div>
          <div>${printConfig.signatory2Title}</div>
          <div style="margin-top: 40px; color: #94a3b8;">${printConfig.signatory2Name}</div>
        </div>
        ${printConfig.showStamp ? `
          <div style="border: 2px dashed #0078D4; padding: 10px 20px; border-radius: 8px; color: #0078D4; font-size: 10px;">
            SCEAU DE L'ÉTABLISSEMENT<br>
            <span style="font-size: 8px; color: #64748b;">VALIDE POUR TOUS DROITS</span>
          </div>
        ` : ""}
        <div>
          <div>${printConfig.signatory1Title}</div>
          <div style="margin-top: 40px; color: #94a3b8;">${printConfig.signatory1Name}</div>
        </div>
      </div>

      <div class="footer">
        <div>Nombre d'enregistrements : <strong>${rows.length}</strong></div>
        <div>Logiciel de Gestion Officiel SmartSchool RDC</div>
      </div>
    `;

    printDedicatedHTML(html, title);
  };

  return (
    <SmartSchoolCoreContext.Provider value={{
      printConfig,
      updatePrintConfig,
      customServices,
      customFunctions,
      addCustomService,
      updateCustomService,
      toggleCustomServiceStatus,
      deleteCustomService,
      addCustomFunction,
      updateCustomFunction,
      toggleCustomFunctionStatus,
      deleteCustomFunction,
      getFunctionPermissions,
      developerMomoAccounts,
      platformCommissionConfig,
      updateDeveloperMomoAccount,
      toggleDeveloperMomoStatus,
      setPrimaryDeveloperMomoAccount,
      updatePlatformCommissionRate,
      togglePlatformCommissionActive,
      getPrimaryDeveloperMomoAccount,
      setSchoolCustomCommission,
      removeSchoolCustomCommission,
      updateDeveloperReceivingAccounts,
      calculatePaymentCommission,
      addCommissionAuditLog,
      schoolMobileMoneyAccounts,
      getSchoolMobileMoneyAccounts,
      addSchoolMobileMoneyAccount,
      updateSchoolMobileMoneyAccount,
      toggleSchoolMobileMoneyAccount,
      deleteSchoolMobileMoneyAccount,
      exportStudentsExcel,
      exportEmployeesExcel,
      exportStudentsPDF,
      exportEmployeesPDF,
      exportTableExcel,
      exportTablePDF,
      printDedicatedTable
    }}>
      {children}
    </SmartSchoolCoreContext.Provider>
  );
};

export const useSmartSchoolCore = () => {
  const context = useContext(SmartSchoolCoreContext);
  if (!context) {
    throw new Error("useSmartSchoolCore must be used within a SmartSchoolCoreProvider");
  }
  return context;
};
