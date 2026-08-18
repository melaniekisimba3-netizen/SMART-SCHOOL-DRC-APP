import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Calendar, 
  Clock, 
  BookOpen, 
  Users, 
  UserCheck, 
  Plus, 
  Trash2, 
  Edit3, 
  AlertTriangle, 
  CheckCircle2, 
  Filter, 
  Printer, 
  Search, 
  Sliders, 
  RefreshCw, 
  ShieldCheck, 
  Sparkles,
  School,
  ArrowRight,
  Info,
  ChevronDown,
  Layers,
  Building,
  UserX,
  Send
} from "lucide-react";
import { usePedagogicalTimetable } from "../context/PedagogicalTimetableContext";
import { ClassRoom, Subject, Teacher, TimetableEntry, CourseAssignment } from "../types";

interface IntegratedTimetableProps {
  userRole?: string;
  userName?: string;
  classes?: ClassRoom[];
  subjects?: Subject[];
  teachers?: Teacher[];
  onAddNotification?: (notif: any) => void;
}

export const IntegratedTimetableManagementView: React.FC<IntegratedTimetableProps> = ({
  userRole = "Préfet des Études",
  userName = "Direction Pédagogique",
  classes = [],
  subjects = [],
  teachers = [],
  onAddNotification
}) => {
  const {
    scheduleConfig,
    updateScheduleConfig,
    getCalculatedPeriodSlots,
    courseAssignments,
    assignCourse,
    deleteCourseAssignment,
    timetableEntries,
    addTimetableEntry,
    updateTimetableEntry,
    deleteTimetableEntry,
    substituteTeacherInTimetable,
    getUserResponsibilityScope
  } = usePedagogicalTimetable();

  const [activeTab, setActiveTab] = useState<"timetable" | "assignments" | "config" | "substitutions">("timetable");
  const [selectedViewMode, setSelectedViewMode] = useState<"by_class" | "by_teacher">("by_class");

  // Helper for teacher display name
  const getTeacherDisplayName = (t: Teacher) => {
    if (t.name) return t.name;
    const full = `${t.firstName || ""} ${t.lastName || ""}`.trim();
    return full || "Enseignant";
  };

  // Determine user role scope (Primaire, Secondaire, Tous)
  const userScope = useMemo(() => getUserResponsibilityScope(userRole, userName), [userRole, userName]);

  // Filter classes according to user role scope
  const availableClasses = useMemo(() => {
    if (userScope.levelCategoryScope === "Primaire") {
      return classes.filter(c => c.levelCategory === "Primaire" || String(c.level).toLowerCase().includes("primaire"));
    }
    if (userScope.levelCategoryScope === "Secondaire") {
      return classes.filter(c => c.levelCategory === "Secondaire" || String(c.level).toLowerCase().includes("humanités") || String(c.level).toLowerCase().includes("eb"));
    }
    if (userScope.levelCategoryScope === "Maternelle") {
      return classes.filter(c => c.levelCategory === "Maternelle" || String(c.level).toLowerCase().includes("maternelle"));
    }
    return classes;
  }, [classes, userScope]);

  const [selectedClass, setSelectedClass] = useState<string>(() => {
    return availableClasses[0] ? `${availableClasses[0].level} ${availableClasses[0].roomLetter}` : "6ème Primaire A";
  });

  const [selectedTeacher, setSelectedTeacher] = useState<string>(() => {
    return teachers[0] ? getTeacherDisplayName(teachers[0]) : "Jean Mukendi";
  });

  const periodSlots = useMemo(() => getCalculatedPeriodSlots(), [scheduleConfig]);
  const regularPeriods = useMemo(() => periodSlots.filter(p => !p.isBreak), [periodSlots]);

  // Search & Filters for Assignments
  const [assignmentSearch, setAssignmentSearch] = useState("");
  const [assignmentLevelFilter, setAssignmentLevelFilter] = useState<string>("Tous");

  // Modal State for New Timetable Slot
  const [showAddSlotModal, setShowAddSlotModal] = useState(false);
  const [slotDay, setSlotDay] = useState("Lundi");
  const [slotPeriodIndex, setSlotPeriodIndex] = useState(1);
  const [slotClass, setSlotClass] = useState(selectedClass);
  const [slotSubject, setSlotSubject] = useState("");
  const [slotTeacher, setSlotTeacher] = useState("");
  const [slotRoom, setSlotRoom] = useState("Salle 101");
  const [slotFormError, setSlotFormError] = useState<string | null>(null);

  // Modal State for Course Assignment
  const [showAddAssignmentModal, setShowAddAssignmentModal] = useState(false);
  const [newAsgTeacher, setNewAsgTeacher] = useState("");
  const [newAsgSubject, setNewAsgSubject] = useState("");
  const [newAsgClass, setNewAsgClass] = useState("");
  const [newAsgOption, setNewAsgOption] = useState("Enseignement Général");
  const [newAsgHours, setNewAsgHours] = useState(4);
  const [asgFormError, setAsgFormError] = useState<string | null>(null);

  // Substitution Modal
  const [showSubstitutionModal, setShowSubstitutionModal] = useState(false);
  const [targetEntryToSubstitute, setTargetEntryToSubstitute] = useState<TimetableEntry | null>(null);
  const [substituteTeacherChoice, setSubstituteTeacherChoice] = useState("");
  const [substituteReason, setSubstituteReason] = useState("Absence pour mission pédagogique");
  const [substituteError, setSubstituteError] = useState<string | null>(null);

  // Filtered timetable entries based on current view
  const currentEntries = useMemo(() => {
    if (selectedViewMode === "by_class") {
      return timetableEntries.filter(t => t.className.toLowerCase() === selectedClass.toLowerCase());
    } else {
      return timetableEntries.filter(
        t => t.teacherName.toLowerCase() === selectedTeacher.toLowerCase() ||
             (t.isSubstituted && t.substituteTeacherName?.toLowerCase() === selectedTeacher.toLowerCase())
      );
    }
  }, [timetableEntries, selectedViewMode, selectedClass, selectedTeacher]);

  // Handle Add Timetable Slot
  const handleCreateSlot = (e: React.FormEvent) => {
    e.preventDefault();
    setSlotFormError(null);

    if (!slotClass || !slotSubject || !slotTeacher) {
      setSlotFormError("Veuillez sélectionner la classe, la matière et l'enseignant.");
      return;
    }

    const slotInfo = regularPeriods.find(p => p.index === slotPeriodIndex);
    const periodLabel = slotInfo ? slotInfo.label : `${slotPeriodIndex}ère Heure`;
    const startTime = slotInfo ? slotInfo.startTime : "07:30";
    const endTime = slotInfo ? slotInfo.endTime : "08:20";

    const targetClassObj = classes.find(c => `${c.level} ${c.roomLetter}` === slotClass);
    const levelCat = targetClassObj?.levelCategory || (slotClass.toLowerCase().includes("primaire") ? "Primaire" : "Secondaire");

    const result = addTimetableEntry({
      className: slotClass,
      day: slotDay,
      period: periodLabel,
      periodIndex: slotPeriodIndex,
      startTime,
      endTime,
      subjectName: slotSubject,
      teacherName: slotTeacher,
      room: slotRoom,
      levelCategory: levelCat,
      schoolYear: "2025-2026",
      status: "Planifié"
    });

    if (!result.success) {
      setSlotFormError(result.message);
      return;
    }

    if (onAddNotification) {
      onAddNotification({
        title: "Emploi du temps mis à jour",
        message: result.message,
        type: "success",
        targetRoles: ["Enseignant", "Élève", "Parent"]
      });
    }

    setShowAddSlotModal(false);
  };

  // Handle Assign Course
  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    setAsgFormError(null);

    if (!newAsgTeacher || !newAsgSubject || !newAsgClass) {
      setAsgFormError("Veuillez renseigner tous les champs obligatoires.");
      return;
    }

    const targetTeacherObj = teachers.find(t => t.name === newAsgTeacher);
    const targetClassObj = classes.find(c => `${c.level} ${c.roomLetter}` === newAsgClass);
    const levelCat = targetClassObj?.levelCategory || (newAsgClass.toLowerCase().includes("primaire") ? "Primaire" : "Secondaire");

    const result = assignCourse({
      teacherId: targetTeacherObj?.id || `emp-${Date.now()}`,
      teacherName: newAsgTeacher,
      subjectId: `sub-${Date.now()}`,
      subjectName: newAsgSubject,
      className: newAsgClass,
      levelCategory: levelCat,
      optionName: newAsgOption,
      schoolYear: "2025-2026",
      weeklyHours: Number(newAsgHours),
      assignedBy: userName,
      assignedByRole: userRole,
      schoolId: "sch-001"
    });

    if (!result.success) {
      setAsgFormError(result.message);
      return;
    }

    if (onAddNotification) {
      onAddNotification({
        title: "Nouvelle Affectation Pédagogique",
        message: result.message,
        type: "info",
        targetRoles: ["Enseignant", "Directeur du Primaire", "Préfet des Études"]
      });
    }

    setShowAddAssignmentModal(false);
  };

  // Handle Substitution
  const handleExecuteSubstitution = (e: React.FormEvent) => {
    e.preventDefault();
    setSubstituteError(null);

    if (!targetEntryToSubstitute || !substituteTeacherChoice) {
      setSubstituteError("Veuillez choisir un enseignant remplaçant.");
      return;
    }

    const res = substituteTeacherInTimetable(
      targetEntryToSubstitute.id,
      substituteTeacherChoice,
      substituteReason
    );

    if (!res.success) {
      setSubstituteError(res.message);
      return;
    }

    if (onAddNotification) {
      onAddNotification({
        title: "Alerte Remplacement d'Enseignant",
        message: res.message,
        type: "warning",
        targetRoles: ["Enseignant", "Élève", "Parent"]
      });
    }

    setShowSubstitutionModal(false);
    setTargetEntryToSubstitute(null);
  };

  return (
    <div className="space-y-6">
      {/* HEADER WITH BADGES & BREADCRUMB */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              Pédagogie & Horaires Officiels RDC
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              Année 2025-2026
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              Portée : {userScope.levelCategoryScope}
            </span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Emplois du Temps & Affectations Pédagogiques
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Planification hebdomadaire des cours, attribution des charges horaires aux professeurs et détection intelligente de conflits.
          </p>
        </div>

        {/* TOP ACTIONS */}
        <div className="flex flex-wrap items-center gap-2">
          {userScope.canManageAssignments && (
            <button
              onClick={() => {
                setNewAsgClass(selectedClass);
                setShowAddAssignmentModal(true);
              }}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <UserCheck className="h-4 w-4" />
              <span>Attribuer Matière & Classe</span>
            </button>
          )}

          {userScope.canManageTimetables && (
            <button
              onClick={() => {
                setSlotClass(selectedClass);
                setShowAddSlotModal(true);
              }}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter une Plage de Cours</span>
            </button>
          )}
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab("timetable")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-colors flex items-center gap-2 cursor-pointer border-b-2 ${
            activeTab === "timetable"
              ? "border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>Grille Emploi du Temps</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-200 dark:bg-slate-800">
            {timetableEntries.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("assignments")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-colors flex items-center gap-2 cursor-pointer border-b-2 ${
            activeTab === "assignments"
              ? "border-indigo-600 text-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 dark:text-indigo-400 dark:border-indigo-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Attribution des Matières</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
            {courseAssignments.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("substitutions")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-colors flex items-center gap-2 cursor-pointer border-b-2 ${
            activeTab === "substitutions"
              ? "border-amber-600 text-amber-600 bg-amber-50/50 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <RefreshCw className="h-4 w-4" />
          <span>Remplacements & Substitutions</span>
        </button>

        <button
          onClick={() => setActiveTab("config")}
          className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-colors flex items-center gap-2 cursor-pointer border-b-2 ${
            activeTab === "config"
              ? "border-purple-600 text-purple-600 bg-purple-50/50 dark:bg-purple-950/30 dark:text-purple-400 dark:border-purple-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Sliders className="h-4 w-4" />
          <span>Paramétrage des Heures & Pauses</span>
        </button>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* TAB 1: GRILLE EMPLOI DU TEMPS                                         */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === "timetable" && (
        <div className="space-y-6">
          {/* CONTROLS BAR */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button
                  onClick={() => setSelectedViewMode("by_class")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    selectedViewMode === "by_class"
                      ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Vue par Classe
                </button>
                <button
                  onClick={() => setSelectedViewMode("by_teacher")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    selectedViewMode === "by_teacher"
                      ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Vue par Enseignant
                </button>
              </div>

              {selectedViewMode === "by_class" ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">Classe :</span>
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-white rounded-xl py-2 px-3 focus:outline-none focus:border-blue-500"
                  >
                    {availableClasses.map((c) => (
                      <option key={c.id} value={`${c.level} ${c.roomLetter}`}>
                        {c.level} {c.roomLetter} ({c.levelCategory || "Général"})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">Enseignant :</span>
                  <select
                    value={selectedTeacher}
                    onChange={(e) => setSelectedTeacher(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-white rounded-xl py-2 px-3 focus:outline-none focus:border-blue-500"
                  >
                    {teachers.map((t) => {
                      const tName = getTeacherDisplayName(t);
                      return (
                        <option key={t.id} value={tName}>
                          {tName} ({t.qualification || t.specialty || "Professeur"})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto justify-end">
              <button
                onClick={() => window.print()}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>Imprimer l'Horaire</span>
              </button>
            </div>
          </div>

          {/* TIMETABLE GRID */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                  <th className="p-3 text-[11px] font-black uppercase tracking-wider text-slate-500 w-36">
                    Période / Heure
                  </th>
                  {scheduleConfig.activeDays.map((day) => (
                    <th key={day} className="p-3 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 text-center">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {periodSlots.map((slot) => {
                  if (slot.isBreak) {
                    return (
                      <tr key={`break-${slot.index}`} className="bg-amber-500/10 dark:bg-amber-500/5 text-center">
                        <td className="p-2 font-bold text-[10px] text-amber-700 dark:text-amber-400 uppercase tracking-widest bg-amber-500/10">
                          {slot.startTime} - {slot.endTime}
                        </td>
                        <td colSpan={scheduleConfig.activeDays.length} className="p-2 font-bold text-xs text-amber-700 dark:text-amber-400">
                          ☕ {slot.breakName || "Récréation & Pause"}
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={`slot-${slot.index}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                      <td className="p-3 font-semibold text-slate-600 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-950/50 border-r border-slate-200 dark:border-slate-800">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{slot.index}ère Heure</div>
                        <div className="text-[10px] text-slate-400">{slot.startTime} - {slot.endTime}</div>
                      </td>

                      {scheduleConfig.activeDays.map((day) => {
                        const entry = currentEntries.find(
                          e => e.day.toLowerCase() === day.toLowerCase() &&
                               (e.periodIndex === slot.index || e.period?.includes(`${slot.index}ère`) || e.startTime === slot.startTime)
                        );

                        return (
                          <td key={`${day}-${slot.index}`} className="p-2 border-r border-slate-100 dark:border-slate-800/60 align-top">
                            {entry ? (
                              <div className={`p-2.5 rounded-xl border transition-all ${
                                entry.isSubstituted
                                  ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200"
                                  : "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/80 text-blue-950 dark:text-blue-100"
                              }`}>
                                <div className="flex items-start justify-between gap-1">
                                  <span className="font-bold text-xs leading-tight">
                                    {entry.subjectName}
                                  </span>
                                  {userScope.canManageTimetables && (
                                    <button
                                      onClick={() => deleteTimetableEntry(entry.id)}
                                      className="text-slate-400 hover:text-red-500 transition-colors p-0.5 cursor-pointer"
                                      title="Supprimer la plage"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>

                                <div className="mt-1.5 flex flex-col gap-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                                  {selectedViewMode === "by_class" ? (
                                    <span className="flex items-center gap-1 font-medium">
                                      <UserCheck className="h-3 w-3 text-blue-500" />
                                      {entry.isSubstituted ? (
                                        <span className="text-amber-700 dark:text-amber-400 font-bold">
                                          Remplaçant: {entry.substituteTeacherName}
                                        </span>
                                      ) : (
                                        entry.teacherName
                                      )}
                                    </span>
                                  ) : (
                                    <span className="flex items-center gap-1 font-medium">
                                      <Building className="h-3 w-3 text-indigo-500" />
                                      {entry.className}
                                    </span>
                                  )}

                                  {entry.room && (
                                    <span className="text-[10px] text-slate-400">
                                      Local : {entry.room}
                                    </span>
                                  )}
                                </div>

                                {userScope.canManageTimetables && (
                                  <div className="mt-2 pt-1.5 border-t border-blue-200/60 dark:border-blue-800/50 flex justify-end">
                                    <button
                                      onClick={() => {
                                        setTargetEntryToSubstitute(entry);
                                        setShowSubstitutionModal(true);
                                      }}
                                      className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                                    >
                                      <RefreshCw className="h-2.5 w-2.5" />
                                      <span>Remplacer prof</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : (
                              userScope.canManageTimetables ? (
                                <button
                                  onClick={() => {
                                    setSlotDay(day);
                                    setSlotPeriodIndex(slot.index);
                                    setSlotClass(selectedClass);
                                    setShowAddSlotModal(true);
                                  }}
                                  className="w-full h-16 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center justify-center cursor-pointer text-[11px] font-semibold"
                                >
                                  + Libre
                                </button>
                              ) : (
                                <div className="w-full h-16 rounded-xl bg-slate-50/30 dark:bg-slate-950/20 flex items-center justify-center text-slate-300 text-[10px]">
                                  —
                                </div>
                              )
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* TAB 2: ATTRIBUTION DES MATIÈRES ET DES CLASSES                        */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === "assignments" && (
        <div className="space-y-6">
          {/* SEARCH & FILTERS */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-1 items-center gap-3 w-full">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Rechercher par enseignant, matière, classe ou option..."
                  value={assignmentSearch}
                  onChange={(e) => setAssignmentSearch(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 pl-9 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={assignmentLevelFilter}
                onChange={(e) => setAssignmentLevelFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-white rounded-xl py-2 px-3 focus:outline-none focus:border-indigo-500"
              >
                <option value="Tous">Tous les Niveaux</option>
                <option value="Primaire">Primaire</option>
                <option value="Secondaire">Secondaire</option>
                <option value="Maternelle">Maternelle</option>
              </select>
            </div>

            {userScope.canManageAssignments && (
              <button
                onClick={() => setShowAddAssignmentModal(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Nouvelle Affectation</span>
              </button>
            )}
          </div>

          {/* ASSIGNMENTS TABLE */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-indigo-600" />
                <span>Registre Officiel des Affectations d'Enseignement</span>
              </h3>
              <span className="text-xs text-slate-500">
                {courseAssignments.length} affectation(s) enregistrée(s)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[11px] font-black uppercase text-slate-500 tracking-wider">
                    <th className="p-3.5">Enseignant / Professeur</th>
                    <th className="p-3.5">Matière Enseignée</th>
                    <th className="p-3.5">Classe & Niveau</th>
                    <th className="p-3.5">Option / Section</th>
                    <th className="p-3.5 text-center">Volume Hebdo</th>
                    <th className="p-3.5">Affecté Par</th>
                    {userScope.canManageAssignments && <th className="p-3.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {courseAssignments
                    .filter((asg) => {
                      if (assignmentLevelFilter !== "Tous" && asg.levelCategory !== assignmentLevelFilter) return false;
                      if (!assignmentSearch) return true;
                      const q = assignmentSearch.toLowerCase();
                      return (
                        asg.teacherName.toLowerCase().includes(q) ||
                        asg.subjectName.toLowerCase().includes(q) ||
                        asg.className.toLowerCase().includes(q) ||
                        asg.optionName?.toLowerCase().includes(q)
                      );
                    })
                    .map((asg) => (
                      <tr key={asg.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                        <td className="p-3.5 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-black flex items-center justify-center text-xs">
                            {asg.teacherName.charAt(0)}
                          </div>
                          <span>{asg.teacherName}</span>
                        </td>
                        <td className="p-3.5 font-semibold text-indigo-600 dark:text-indigo-400">
                          {asg.subjectName}
                        </td>
                        <td className="p-3.5">
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {asg.className}
                          </span>
                          <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {asg.levelCategory}
                          </span>
                        </td>
                        <td className="p-3.5 text-slate-500">
                          {asg.optionName || "Général"}
                        </td>
                        <td className="p-3.5 text-center font-bold text-slate-700 dark:text-slate-300">
                          {asg.weeklyHours} h / sem.
                        </td>
                        <td className="p-3.5 text-slate-500 text-[11px]">
                          <div>{asg.assignedByRole}</div>
                          <div className="text-[10px] text-slate-400">{asg.assignedDate}</div>
                        </td>
                        {userScope.canManageAssignments && (
                          <td className="p-3.5 text-right">
                            <button
                              onClick={() => deleteCourseAssignment(asg.id)}
                              className="p-1 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                              title="Retirer cette affectation"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* TAB 3: CONFIGURATION DES HORAIRES ET PAUSES                           */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === "config" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6 max-w-3xl">
          <div>
            <h3 className="font-black text-lg text-slate-900 dark:text-white">
              Configuration de la Grille Horaire & Découpage des Périodes
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Paramètres officiels de l'établissement scolaire selon les directives du Ministère de l'Éducation Nationale.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                Heure de début des cours
              </label>
              <input
                type="time"
                value={scheduleConfig.startTime}
                onChange={(e) => updateScheduleConfig({ startTime: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                Durée d'une période (minutes)
              </label>
              <select
                value={scheduleConfig.periodDurationMinutes}
                onChange={(e) => updateScheduleConfig({ periodDurationMinutes: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-purple-500"
              >
                <option value={45}>45 minutes (Norme Primaire)</option>
                <option value={50}>50 minutes (Norme Secondaire / Humanités)</option>
                <option value={55}>55 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                Nombre de périodes par jour
              </label>
              <input
                type="number"
                min={4}
                max={9}
                value={scheduleConfig.periodsPerDay}
                onChange={(e) => updateScheduleConfig({ periodsPerDay: Number(e.target.value) })}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                Durée de la grande récréation (minutes)
              </label>
              <input
                type="number"
                min={15}
                max={45}
                value={scheduleConfig.breakSlots[0]?.durationMinutes || 30}
                onChange={(e) => {
                  const newDur = Number(e.target.value);
                  updateScheduleConfig({
                    breakSlots: [
                      {
                        ...scheduleConfig.breakSlots[0],
                        durationMinutes: newDur
                      }
                    ]
                  });
                }}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="bg-purple-50 dark:bg-purple-950/30 p-4 rounded-xl border border-purple-200 dark:border-purple-800/60">
            <h4 className="font-bold text-xs text-purple-900 dark:text-purple-300 mb-2 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-purple-600" />
              Aperçu Calculé Automatiquement de la Journée Scolaire
            </h4>
            <div className="space-y-1 text-[11px] text-purple-800 dark:text-purple-300">
              {periodSlots.map((s, idx) => (
                <div key={idx} className="flex justify-between py-0.5 border-b border-purple-200/40 dark:border-purple-900/40 last:border-0">
                  <span className="font-semibold">{s.label}</span>
                  <span className="font-mono font-bold">{s.startTime} - {s.endTime}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* TAB 4: SUBSTITUTIONS & REMPLACEMENTS                                  */}
      {/* --------------------------------------------------------------------- */}
      {activeTab === "substitutions" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <h3 className="font-black text-lg text-slate-900 dark:text-white mb-1">
              Gestion des Remplacements & Continuité Pédagogique
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              En cas d'absence d'un enseignant titulaire, désignez un enseignant remplaçant. Les notifications sont automatiquement acheminées aux élèves et parents.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[11px] font-black uppercase text-slate-500 tracking-wider">
                    <th className="p-3">Jour & Heure</th>
                    <th className="p-3">Classe</th>
                    <th className="p-3">Matière</th>
                    <th className="p-3">Titulaire</th>
                    <th className="p-3">Statut Remplacement</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {timetableEntries.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30">
                      <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">
                        {t.day} • {t.period}
                      </td>
                      <td className="p-3 font-bold text-slate-900 dark:text-white">
                        {t.className}
                      </td>
                      <td className="p-3 text-indigo-600 dark:text-indigo-400 font-semibold">
                        {t.subjectName}
                      </td>
                      <td className="p-3 text-slate-700 dark:text-slate-300">
                        {t.teacherName}
                      </td>
                      <td className="p-3">
                        {t.isSubstituted ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            Remplacé par {t.substituteTeacherName}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            Titulaire Présent
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => {
                            setTargetEntryToSubstitute(t);
                            setShowSubstitutionModal(true);
                          }}
                          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                        >
                          {t.isSubstituted ? "Modifier" : "Remplacer"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: AJOUT PLAGE HORAIRE                                            */}
      {/* --------------------------------------------------------------------- */}
      <AnimatePresence>
        {showAddSlotModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-emerald-600" />
                  <span>Programmer un Cours à l'Emploi du Temps</span>
                </h4>
                <button
                  onClick={() => setShowAddSlotModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {slotFormError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-400 font-semibold flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{slotFormError}</span>
                </div>
              )}

              <form onSubmit={handleCreateSlot} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                      Jour de la semaine
                    </label>
                    <select
                      value={slotDay}
                      onChange={(e) => setSlotDay(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500"
                    >
                      {scheduleConfig.activeDays.map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                      Période / Heure
                    </label>
                    <select
                      value={slotPeriodIndex}
                      onChange={(e) => setSlotPeriodIndex(Number(e.target.value))}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500"
                    >
                      {regularPeriods.map(p => (
                        <option key={p.index} value={p.index}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Classe Concernée
                  </label>
                  <select
                    value={slotClass}
                    onChange={(e) => setSlotClass(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    {availableClasses.map(c => (
                      <option key={c.id} value={`${c.level} ${c.roomLetter}`}>
                        {c.level} {c.roomLetter}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Matière / Cours
                  </label>
                  <select
                    value={slotSubject}
                    onChange={(e) => setSlotSubject(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">-- Sélectionner la matière --</option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.name}>{s.name} ({s.category})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Enseignant / Professeur Titulaire
                  </label>
                  <select
                    value={slotTeacher}
                    onChange={(e) => setSlotTeacher(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">-- Sélectionner l'enseignant --</option>
                    {teachers.map(t => {
                      const tName = getTeacherDisplayName(t);
                      return (
                        <option key={t.id} value={tName}>{tName} ({t.qualification || t.specialty || "Professeur"})</option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Local / Salle de cours
                  </label>
                  <input
                    type="text"
                    value={slotRoom}
                    onChange={(e) => setSlotRoom(e.target.value)}
                    placeholder="Ex: Salle 101, Labo Info, etc."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAddSlotModal(false)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Valider & Planifier
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: ATTRIBUER MATIÈRE & CLASSE                                     */}
      {/* --------------------------------------------------------------------- */}
      <AnimatePresence>
        {showAddAssignmentModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-indigo-600" />
                  <span>Attribution Pédagogique d'Enseignant</span>
                </h4>
                <button
                  onClick={() => setShowAddAssignmentModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {asgFormError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-400 font-semibold flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{asgFormError}</span>
                </div>
              )}

              <form onSubmit={handleCreateAssignment} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Enseignant / Professeur
                  </label>
                  <select
                    value={newAsgTeacher}
                    onChange={(e) => setNewAsgTeacher(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- Sélectionner l'enseignant --</option>
                    {teachers.map(t => {
                      const tName = getTeacherDisplayName(t);
                      return (
                        <option key={t.id} value={tName}>{tName} ({t.qualification || t.specialty || "Professeur"})</option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Matière à Enseigner
                  </label>
                  <select
                    value={newAsgSubject}
                    onChange={(e) => setNewAsgSubject(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- Sélectionner la matière --</option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.name}>{s.name} ({s.category || "Cours"})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Classe Attribuée
                  </label>
                  <select
                    value={newAsgClass}
                    onChange={(e) => setNewAsgClass(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- Sélectionner la classe --</option>
                    {availableClasses.map(c => (
                      <option key={c.id} value={`${c.level} ${c.roomLetter}`}>
                        {c.level} {c.roomLetter} ({c.levelCategory || "Général"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                      Option / Section
                    </label>
                    <input
                      type="text"
                      value={newAsgOption}
                      onChange={(e) => setNewAsgOption(e.target.value)}
                      placeholder="Ex: Scientifique, Pédagogie, Général"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                      Volume Hebdomadaire (heures)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={newAsgHours}
                      onChange={(e) => setNewAsgHours(Number(e.target.value))}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAddAssignmentModal(false)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Enregistrer l'Affectation
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --------------------------------------------------------------------- */}
      {/* MODAL: REMPLACEMENT ENSEIGNANT                                        */}
      {/* --------------------------------------------------------------------- */}
      <AnimatePresence>
        {showSubstitutionModal && targetEntryToSubstitute && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <RefreshCw className="h-5 w-5 text-amber-600" />
                  <span>Désigner un Remplaçant d'Enseignant</span>
                </h4>
                <button
                  onClick={() => setShowSubstitutionModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {substituteError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-400 font-semibold flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{substituteError}</span>
                </div>
              )}

              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl text-xs space-y-1">
                <div><strong>Séance :</strong> {targetEntryToSubstitute.day} • {targetEntryToSubstitute.period}</div>
                <div><strong>Classe :</strong> {targetEntryToSubstitute.className}</div>
                <div><strong>Matière :</strong> {targetEntryToSubstitute.subjectName}</div>
                <div><strong>Enseignant Titulaire :</strong> {targetEntryToSubstitute.teacherName}</div>
              </div>

              <form onSubmit={handleExecuteSubstitution} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Enseignant Remplaçant
                  </label>
                  <select
                    value={substituteTeacherChoice}
                    onChange={(e) => setSubstituteTeacherChoice(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="">-- Sélectionner le professeur remplaçant --</option>
                    {teachers
                      .map(t => {
                        const tName = getTeacherDisplayName(t);
                        return { t, tName };
                      })
                      .filter(({ tName }) => tName !== targetEntryToSubstitute.teacherName)
                      .map(({ t, tName }) => (
                        <option key={t.id} value={tName}>{tName} ({t.qualification || t.specialty || "Professeur"})</option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                    Motif du remplacement
                  </label>
                  <input
                    type="text"
                    value={substituteReason}
                    onChange={(e) => setSubstituteReason(e.target.value)}
                    placeholder="Ex: Congé maladie, mission officielle, etc."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowSubstitutionModal(false)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Confirmer le Remplacement
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
