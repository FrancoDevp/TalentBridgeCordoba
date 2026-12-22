import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  BASE_SKILLS_CATALOG,
  CLUSTERS,
  INITIAL_WORKFLOW_CONFIG,
  SEED_APPLICATIONS,
  SEED_COMPANIES,
  SEED_NOTIFICATIONS,
  SEED_STUDENTS,
  SEED_VACANCIES,
  UNIVERSITIES,
} from '../data/seedData';
import { normalizeSkillSlug } from '../lib/matching';
import { clampText, MAX_CSV_IMPORT_ROWS, sanitizeSafeUrl } from '../lib/security';
import { isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from './AuthContext';
import {
  fetchAllFromSupabase,
  markAllNotificationsReadInDb,
  markNotificationReadInDb,
  upsertApplication,
  upsertCompanies,
  upsertNotifications,
  upsertSkill,
  upsertStudent,
  upsertVacancies,
  upsertVacancy,
} from '../lib/supabaseRepo';
import type {
  Application,
  AppNotification,
  CompanyProfile,
  StudentProfile,
  UserRole,
  Vacancy,
  WorkflowConfig,
} from '../types/domain';

interface PersistedState {
  students: StudentProfile[];
  companies: CompanyProfile[];
  vacancies: Vacancy[];
  applications: Application[];
  notifications: AppNotification[];
  skillsCatalog: { slug: string; displayName: string; category: string }[];
  workflowConfig: WorkflowConfig;
  activeRole: UserRole;
  activeStudentId: string;
  activeCompanyId: string;
  simulatedDaysOffset: number;
}

const STORAGE_KEY = 'talent_bridge_state_v2';

function buildInitialState(): PersistedState {
  return {
    students: SEED_STUDENTS,
    companies: SEED_COMPANIES,
    vacancies: SEED_VACANCIES,
    applications: SEED_APPLICATIONS,
    notifications: SEED_NOTIFICATIONS,
    skillsCatalog: BASE_SKILLS_CATALOG,
    workflowConfig: INITIAL_WORKFLOW_CONFIG,
    activeRole: 'student',
    activeStudentId: SEED_STUDENTS[0].id,
    activeCompanyId: SEED_COMPANIES[0].id,
    simulatedDaysOffset: 0,
  };
}

const EMPTY_STUDENT_FALLBACK: StudentProfile = {
  id: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  country: '',
  career: '',
  universityId: UNIVERSITIES[0].id,
  programType: 'practica_pre_profesional',
  languages: [],
  skills: [],
  cvFilename: '',
  cvSummary: '',
  availableFrom: '',
  availableTo: '',
  hoursPerWeek: 20,
  modalities: [],
  docsReady: false,
  privacyConsentAt: null,
  profileStatus: 'draft',
};

const EMPTY_COMPANY_FALLBACK: CompanyProfile = {
  id: '',
  name: '',
  clusterId: CLUSTERS[0].id,
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  description: '',
  size: '',
  location: '',
};

function buildEmptySecureState(): PersistedState {
  return {
    students: [],
    companies: [],
    vacancies: [],
    applications: [],
    notifications: [],
    skillsCatalog: BASE_SKILLS_CATALOG,
    workflowConfig: INITIAL_WORKFLOW_CONFIG,
    activeRole: 'student',
    activeStudentId: '',
    activeCompanyId: '',
    simulatedDaysOffset: 0,
  };
}

function loadState(): PersistedState {
  // Never hydrate PII from localStorage when real Supabase Auth is active
  if (isSupabaseConfigured) {
    return buildEmptySecureState();
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...buildInitialState(),
      ...parsed,
      // Always enforce V1 supervised workflow in the live presentation app
      workflowConfig: INITIAL_WORKFLOW_CONFIG,
    };
  } catch {
    return buildInitialState();
  }
}

interface AppContextValue {
  state: PersistedState;
  supabaseConnected: boolean;
  isHydrating: boolean;
  clusters: typeof CLUSTERS;
  universities: typeof UNIVERSITIES;
  currentNow: Date;
  activeStudent: StudentProfile;
  activeCompany: CompanyProfile;
  setActiveRole: (role: UserRole) => void;
  setActiveStudentId: (id: string) => void;
  setActiveCompanyId: (id: string) => void;
  toggleWorkflowMode: () => void;
  advanceSimulatedDays: (days: number) => void;
  resetDemo: () => void;
  addCustomSkillToCatalog: (displayName: string) => { slug: string; displayName: string };
  updateStudentProfile: (student: StudentProfile) => void;
  createStudentProfile: (student: Omit<StudentProfile, 'id'>) => StudentProfile;
  requestStudentDeletion: (studentId: string) => void;
  resolveStudentDeletion: (studentId: string) => void;
  applyToVacancy: (studentId: string, vacancyId: string) => Application;
  validateApplication: (applicationId: string) => void;
  validateAllPending: () => void;
  requestProfileFix: (applicationId: string, note: string) => void;
  submitCompanyDecision: (params: {
    applicationId: string;
    decision: 'ok' | 'micro_test' | 'discarded';
    reasons: string[];
    feedbackText: string;
    microTestPrompt?: string;
    directInterviewAt?: string;
    directInterviewLink?: string;
  }) => void;
  scheduleInterviewByCoord: (params: {
    applicationId: string;
    interviewAt: string;
    interviewLink: string;
    note?: string;
  }) => void;
  sendFeedbackByCoord: (applicationId: string, text: string) => void;
  confirmPlacement: (applicationId: string) => void;
  createVacancy: (vacancy: Omit<Vacancy, 'id' | 'createdAt' | 'slotsFilled'>) => Vacancy;
  updateVacancyStatus: (vacancyId: string, status: Vacancy['status']) => void;
  importVacanciesFromCsv: (csvText: string) => number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: UserRole) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { authEnabled, session, profile, linkStudentProfile } = useAuth();
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [isHydrating, setIsHydrating] = useState(false);

  // Hydrate RLS-scoped live data from Supabase whenever authenticated user changes
  useEffect(() => {
    if (!authEnabled) return;

    if (!session || !profile) {
      setSupabaseConnected(false);
      setIsHydrating(false);
      setState(buildEmptySecureState());
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      return;
    }

    let active = true;
    setIsHydrating(true);
    fetchAllFromSupabase()
      .then((remote) => {
        if (!active || !remote) return;
        setSupabaseConnected(true);
        setState((prev) => ({
          ...prev,
          students: remote.students,
          companies: remote.companies,
          vacancies: remote.vacancies,
          applications: remote.applications,
          notifications: remote.notifications,
          skillsCatalog:
            remote.skillsCatalog.length > 0 ? remote.skillsCatalog : BASE_SKILLS_CATALOG,
          activeRole: profile.role,
          activeStudentId: profile.studentId ?? remote.students[0]?.id ?? '',
          activeCompanyId: profile.companyId ?? remote.companies[0]?.id ?? '',
        }));
      })
      .finally(() => {
        if (active) setIsHydrating(false);
      });
    return () => {
      active = false;
    };
  }, [authEnabled, session, profile]);

  useEffect(() => {
    // Only persist to localStorage in offline local mode (never store PII locally in Auth mode)
    if (authEnabled) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, authEnabled]);

  // Fixed anchor date matching seed data (2026-08-22) + simulated offset
  const currentNow = useMemo(() => {
    const base = new Date('2026-08-22T18:00:00Z');
    base.setDate(base.getDate() + state.simulatedDaysOffset);
    return base;
  }, [state.simulatedDaysOffset]);

  const activeStudent =
    state.students.find((s) => s.id === state.activeStudentId) ??
    state.students[0] ??
    EMPTY_STUDENT_FALLBACK;
  const activeCompany =
    state.companies.find((c) => c.id === state.activeCompanyId) ??
    state.companies[0] ??
    EMPTY_COMPANY_FALLBACK;

  const makeDueIso = (days: number) => {
    const d = new Date(currentNow);
    d.setDate(d.getDate() + days);
    return d.toISOString();
  };

  const addNotification = (
    list: AppNotification[],
    item: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>
  ): AppNotification[] => [
    {
      ...item,
      id: `not-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      isRead: false,
      createdAt: currentNow.toISOString(),
    },
    ...list,
  ];

  const setActiveRole = (role: UserRole) =>
    setState((prev) => ({ ...prev, activeRole: role }));

  const setActiveStudentId = (id: string) =>
    setState((prev) => ({ ...prev, activeStudentId: id }));

  const setActiveCompanyId = (id: string) =>
    setState((prev) => ({ ...prev, activeCompanyId: id }));

  const toggleWorkflowMode = () =>
    setState((prev) => {
      const nextV2 = prev.workflowConfig.requireCoordinatorValidation;
      return {
        ...prev,
        workflowConfig: {
          ...prev.workflowConfig,
          requireCoordinatorValidation: !nextV2,
          companyDirectInterviewScheduling: nextV2,
          autoSendRejectionFeedback: nextV2,
        },
      };
    });

  const advanceSimulatedDays = (days: number) =>
    setState((prev) => ({ ...prev, simulatedDaysOffset: prev.simulatedDaysOffset + days }));

  const resetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(buildInitialState());
  };

  const addCustomSkillToCatalog = (displayName: string) => {
    const trimmed = displayName.trim();
    const slug = normalizeSkillSlug(trimmed);
    void upsertSkill(slug, trimmed, 'Personalizada');
    setState((prev) => {
      if (prev.skillsCatalog.some((s) => s.slug === slug)) return prev;
      return {
        ...prev,
        skillsCatalog: [
          ...prev.skillsCatalog,
          { slug, displayName: trimmed, category: 'Personalizada' },
        ],
      };
    });
    return { slug, displayName: trimmed };
  };

  const updateStudentProfile = (student: StudentProfile) => {
    void upsertStudent(student);
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === student.id ? student : s)),
    }));
  };

  const createStudentProfile = (studentInput: Omit<StudentProfile, 'id'>): StudentProfile => {
    const newStudent: StudentProfile = {
      ...studentInput,
      id: `stu-${Date.now().toString(36)}`,
      firstName: clampText(studentInput.firstName, 80),
      lastName: clampText(studentInput.lastName, 80),
      email: clampText(studentInput.email, 160),
      phone: clampText(studentInput.phone, 40),
      country: clampText(studentInput.country, 80),
      career: clampText(studentInput.career, 160),
      cvSummary: clampText(studentInput.cvSummary, 2000),
    };
    void upsertStudent(newStudent).then(() => {
      if (authEnabled && profile?.role === 'student' && !profile.studentId) {
        return linkStudentProfile(newStudent.id);
      }
      return undefined;
    });
    setState((prev) => {
      const nextNotifs = addNotification(prev.notifications, {
        targetRole: 'admin',
        title: `Nuevo perfil cargado: ${newStudent.firstName} ${newStudent.lastName}`,
        body: `${newStudent.career} (${newStudent.country}) completó su registro con consentimiento de datos.`,
        deepLink: '/admin/directorio?tab=students',
      });
      void upsertNotifications([nextNotifs[0]]);
      return {
        ...prev,
        students: [newStudent, ...prev.students],
        activeStudentId: newStudent.id,
        notifications: nextNotifs,
      };
    });
    return newStudent;
  };

  const requestStudentDeletion = (studentId: string) => {
    setState((prev) => {
      const stu = prev.students.find((s) => s.id === studentId);
      const updatedStu = stu ? { ...stu, deletionRequestedAt: currentNow.toISOString() } : null;
      if (updatedStu) void upsertStudent(updatedStu);
      const nextNotifs = addNotification(prev.notifications, {
        targetRole: 'admin',
        title: `Solicitud de baja Ley 25.326: ${stu ? `${stu.firstName} ${stu.lastName}` : studentId}`,
        body: 'El estudiante solicitó la eliminación de sus datos personales.',
        deepLink: '/admin/alertas?tab=privacy',
      });
      void upsertNotifications([nextNotifs[0]]);
      return {
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId && updatedStu ? updatedStu : s
        ),
        notifications: nextNotifs,
      };
    });
  };

  const resolveStudentDeletion = (studentId: string) => {
    setState((prev) => {
      const stu = prev.students.find((s) => s.id === studentId);
      const updatedStu = stu ? { ...stu, deletionRequestedAt: undefined } : null;
      if (updatedStu) void upsertStudent(updatedStu);
      return {
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId && updatedStu ? updatedStu : s
        ),
      };
    });
  };

  const applyToVacancy = (studentId: string, vacancyId: string): Application => {
    const existing = state.applications.find(
      (a) => a.studentId === studentId && a.vacancyId === vacancyId
    );
    if (existing) return existing;

    const directToCompany = !state.workflowConfig.requireCoordinatorValidation;
    const newApp: Application = {
      id: `app-${Date.now().toString(36)}`,
      studentId,
      vacancyId,
      status: directToCompany ? 'enviada_empresa' : 'en_validacion',
      feedbackReasons: [],
      createdAt: currentNow.toISOString(),
      lastActionAt: currentNow.toISOString(),
      slaDueAt: makeDueIso(
        directToCompany
          ? state.workflowConfig.companyResponseSlaDays
          : state.workflowConfig.validationSlaDays
      ),
    };

    setState((prev) => {
      const stu = prev.students.find((s) => s.id === studentId);
      const vac = prev.vacancies.find((v) => v.id === vacancyId);
      let nextNotifs = prev.notifications;

      if (directToCompany && vac) {
        nextNotifs = addNotification(nextNotifs, {
          targetRole: 'company',
          targetEntityId: vac.companyId,
          title: `Nueva postulación directa (V2): ${stu?.firstName} ${stu?.lastName}`,
          body: `Perfil completo y CV disponibles para ${vac.title}.`,
          deepLink: `/empresa/candidatos?vacancy=${vac.id}`,
        });
      } else if (vac) {
        nextNotifs = addNotification(nextNotifs, {
          targetRole: 'admin',
          title: `Nueva postulación por validar: ${stu?.firstName} ${stu?.lastName}`,
          body: `Postuló a ${vac.title}. Revisá sus habilidades para habilitar envío a empresa.`,
          deepLink: '/admin?tab=validation',
        });
      }

      void upsertApplication(newApp);
      if (nextNotifs.length > prev.notifications.length) {
        void upsertNotifications([nextNotifs[0]]);
      }

      return {
        ...prev,
        applications: [newApp, ...prev.applications],
        notifications: nextNotifs,
      };
    });

    return newApp;
  };

  const validateApplication = (applicationId: string) => {
    setState((prev) => {
      const app = prev.applications.find((a) => a.id === applicationId);
      if (!app) return prev;
      const stu = prev.students.find((s) => s.id === app.studentId);
      const vac = prev.vacancies.find((v) => v.id === app.vacancyId);

      let nextNotifs = prev.notifications;
      const createdNotifs: AppNotification[] = [];
      if (vac) {
        nextNotifs = addNotification(nextNotifs, {
          targetRole: 'company',
          targetEntityId: vac.companyId,
          title: `Candidato validado por Lisandro: ${stu?.firstName} ${stu?.lastName}`,
          body: `Ya podés ver el perfil completo y CV para ${vac.title}.`,
          deepLink: `/empresa/candidatos?vacancy=${vac.id}`,
        });
        createdNotifs.push(nextNotifs[0]);
      }
      nextNotifs = addNotification(nextNotifs, {
        targetRole: 'student',
        targetEntityId: app.studentId,
        title: `Postulación enviada a empresa`,
        body: `Coordinación validó tu perfil para ${vac?.title ?? 'la vacante'}.`,
        deepLink: `/estudiante/postulaciones?app=${app.id}`,
      });
      createdNotifs.push(nextNotifs[0]);

      const updatedStu = stu
        ? {
            ...stu,
            profileStatus: 'validated' as const,
            validatedAt: currentNow.toISOString(),
            validationNote: undefined,
          }
        : null;
      const updatedApp: Application = {
        ...app,
        status: 'enviada_empresa',
        lastActionAt: currentNow.toISOString(),
        slaDueAt: makeDueIso(prev.workflowConfig.companyResponseSlaDays),
      };
      if (updatedStu) void upsertStudent(updatedStu);
      void upsertApplication(updatedApp);
      void upsertNotifications(createdNotifs);

      return {
        ...prev,
        students: prev.students.map((s) => (s.id === app.studentId && updatedStu ? updatedStu : s)),
        applications: prev.applications.map((a) => (a.id === applicationId ? updatedApp : a)),
        notifications: nextNotifs,
      };
    });
  };

  const validateAllPending = () => {
    const pendingIds = state.applications
      .filter((a) => a.status === 'en_validacion')
      .map((a) => a.id);
    pendingIds.forEach((id) => validateApplication(id));
  };

  const requestProfileFix = (applicationId: string, note: string) => {
    setState((prev) => {
      const app = prev.applications.find((a) => a.id === applicationId);
      if (!app) return prev;
      const stu = prev.students.find((s) => s.id === app.studentId);
      const updatedStu = stu
        ? { ...stu, profileStatus: 'needs_update' as const, validationNote: note }
        : null;
      const updatedApp: Application = {
        ...app,
        status: 'ajuste_solicitado',
        coordinatorFeedbackText: note,
        lastActionAt: currentNow.toISOString(),
      };
      const nextNotifs = addNotification(prev.notifications, {
        targetRole: 'student',
        targetEntityId: app.studentId,
        title: 'Coordinación te pidió un ajuste antes de enviar a empresa',
        body: note,
        deepLink: '/estudiante/perfil',
      });
      if (updatedStu) void upsertStudent(updatedStu);
      void upsertApplication(updatedApp);
      void upsertNotifications([nextNotifs[0]]);
      return {
        ...prev,
        students: prev.students.map((s) => (s.id === app.studentId && updatedStu ? updatedStu : s)),
        applications: prev.applications.map((a) => (a.id === applicationId ? updatedApp : a)),
        notifications: nextNotifs,
      };
    });
  };

  const submitCompanyDecision: AppContextValue['submitCompanyDecision'] = ({
    applicationId,
    decision,
    reasons,
    feedbackText,
    microTestPrompt,
    directInterviewAt,
    directInterviewLink,
  }) => {
    setState((prev) => {
      const app = prev.applications.find((a) => a.id === applicationId);
      if (!app) return prev;
      const stu = prev.students.find((s) => s.id === app.studentId);
      const vac = prev.vacancies.find((v) => v.id === app.vacancyId);
      const comp = prev.companies.find((c) => c.id === vac?.companyId);

      const isDirectV2 = !prev.workflowConfig.requireCoordinatorValidation;
      let nextStatus = app.status;
      if (decision === 'ok') {
        nextStatus = isDirectV2 && directInterviewAt ? 'entrevista_agendada' : 'interes_empresa';
      } else if (decision === 'micro_test') {
        nextStatus = 'micro_prueba_solicitada';
      } else {
        nextStatus = isDirectV2 ? 'feedback_enviado' : 'descartada_empresa';
      }

      let nextNotifs = prev.notifications;
      if (isDirectV2) {
        nextNotifs = addNotification(nextNotifs, {
          targetRole: 'student',
          targetEntityId: app.studentId,
          title:
            decision === 'ok'
              ? `${comp?.name ?? 'La empresa'} quiere avanzar con vos`
              : decision === 'micro_test'
              ? `${comp?.name ?? 'La empresa'} solicitó una breve charla / prueba`
              : `Devolución recibida de ${comp?.name ?? 'la empresa'}`,
          body: feedbackText,
          deepLink: `/estudiante/postulaciones?app=${app.id}`,
        });
      } else {
        nextNotifs = addNotification(nextNotifs, {
          targetRole: 'admin',
          title: `${comp?.name ?? 'Empresa'} respondió (${decision === 'ok' ? 'OK' : decision === 'discarded' ? 'Descartar' : 'Prueba'}) — ${stu?.firstName} ${stu?.lastName}`,
          body: feedbackText,
          deepLink: '/admin?tab=responses',
        });
      }

      const safeDirectLink = sanitizeSafeUrl(directInterviewLink);
      const updatedApp: Application = {
        ...app,
        status: nextStatus,
        companyDecision: decision,
        feedbackReasons: reasons,
        companyFeedbackText: clampText(feedbackText, 2000),
        coordinatorFeedbackText: isDirectV2
          ? clampText(feedbackText, 2000)
          : app.coordinatorFeedbackText,
        microTestPrompt: microTestPrompt ? clampText(microTestPrompt, 1000) : app.microTestPrompt,
        interviewAt: directInterviewAt || app.interviewAt,
        interviewLink: safeDirectLink || app.interviewLink,
        lastActionAt: currentNow.toISOString(),
        slaDueAt: makeDueIso(3),
      };
      void upsertApplication(updatedApp);
      if (nextNotifs.length > prev.notifications.length) {
        void upsertNotifications([nextNotifs[0]]);
      }

      return {
        ...prev,
        applications: prev.applications.map((a) => (a.id === applicationId ? updatedApp : a)),
        notifications: nextNotifs,
      };
    });
  };

  const scheduleInterviewByCoord: AppContextValue['scheduleInterviewByCoord'] = ({
    applicationId,
    interviewAt,
    interviewLink,
    note,
  }) => {
    setState((prev) => {
      const app = prev.applications.find((a) => a.id === applicationId);
      if (!app) return prev;
      const vac = prev.vacancies.find((v) => v.id === app.vacancyId);
      const comp = prev.companies.find((c) => c.id === vac?.companyId);

      let nextNotifs = addNotification(prev.notifications, {
        targetRole: 'student',
        targetEntityId: app.studentId,
        title: `Entrevista agendada con ${comp?.name ?? 'la empresa'}`,
        body: `${note || app.companyFeedbackText || 'Coordinación agendó la reunión junto a la universidad.'}`,
        deepLink: `/estudiante/postulaciones?app=${app.id}`,
      });
      if (vac) {
        nextNotifs = addNotification(nextNotifs, {
          targetRole: 'company',
          targetEntityId: vac.companyId,
          title: `Entrevista confirmada por Coordinación`,
          body: `Se coordinó la entrevista para ${vac.title}.`,
          deepLink: `/empresa/candidatos?vacancy=${vac.id}`,
        });
      }

      const safeLink = sanitizeSafeUrl(interviewLink) ?? undefined;
      const cleanNote = note ? clampText(note, 1000) : undefined;
      const updatedApp: Application = {
        ...app,
        status: 'entrevista_agendada',
        interviewAt,
        interviewLink: safeLink,
        interviewNote: cleanNote,
        coordinatorFeedbackText: cleanNote || app.companyFeedbackText,
        rriNotified: true,
        lastActionAt: currentNow.toISOString(),
      };
      void upsertApplication(updatedApp);
      void upsertNotifications(nextNotifs.slice(0, vac ? 2 : 1));

      return {
        ...prev,
        applications: prev.applications.map((a) => (a.id === applicationId ? updatedApp : a)),
        notifications: nextNotifs,
      };
    });
  };

  const sendFeedbackByCoord = (applicationId: string, text: string) => {
    setState((prev) => {
      const app = prev.applications.find((a) => a.id === applicationId);
      if (!app) return prev;
      const vac = prev.vacancies.find((v) => v.id === app.vacancyId);

      const updatedApp: Application = {
        ...app,
        status: 'feedback_enviado',
        coordinatorFeedbackText: text,
        lastActionAt: currentNow.toISOString(),
      };
      const nextNotifs = addNotification(prev.notifications, {
        targetRole: 'student',
        targetEntityId: app.studentId,
        title: `Devolución sobre tu postulación: ${vac?.title ?? ''}`,
        body: text,
        deepLink: `/estudiante/postulaciones?app=${app.id}`,
      });
      void upsertApplication(updatedApp);
      void upsertNotifications([nextNotifs[0]]);

      return {
        ...prev,
        applications: prev.applications.map((a) => (a.id === applicationId ? updatedApp : a)),
        notifications: nextNotifs,
      };
    });
  };

  const confirmPlacement = (applicationId: string) => {
    setState((prev) => {
      const app = prev.applications.find((a) => a.id === applicationId);
      if (!app) return prev;
      const updatedApp: Application = {
        ...app,
        status: 'vinculada',
        lastActionAt: currentNow.toISOString(),
      };
      const vac = prev.vacancies.find((v) => v.id === app.vacancyId);
      const updatedVac = vac
        ? { ...vac, slotsFilled: Math.min(vac.slotsTotal, vac.slotsFilled + 1) }
        : null;
      void upsertApplication(updatedApp);
      if (updatedVac) void upsertVacancy(updatedVac);

      return {
        ...prev,
        applications: prev.applications.map((a) => (a.id === applicationId ? updatedApp : a)),
        vacancies: prev.vacancies.map((v) =>
          v.id === app.vacancyId && updatedVac ? updatedVac : v
        ),
      };
    });
  };

  const createVacancy: AppContextValue['createVacancy'] = (input) => {
    const newVac: Vacancy = {
      ...input,
      id: `vac-${Date.now().toString(36)}`,
      slotsFilled: 0,
      createdAt: currentNow.toISOString(),
    };
    void upsertVacancy(newVac);
    setState((prev) => {
      const nextNotifs = addNotification(prev.notifications, {
        targetRole: 'admin',
        title: `Nueva vacante publicada: ${newVac.title}`,
        body: `Cupos: ${newVac.slotsTotal} · Ventana SLA: ${newVac.slaDays} días.`,
        deepLink: '/admin/directorio?tab=vacancies',
      });
      void upsertNotifications([nextNotifs[0]]);
      return {
        ...prev,
        vacancies: [newVac, ...prev.vacancies],
        notifications: nextNotifs,
      };
    });
    return newVac;
  };

  const updateVacancyStatus = (vacancyId: string, status: Vacancy['status']) => {
    setState((prev) => {
      const vac = prev.vacancies.find((v) => v.id === vacancyId);
      const updatedVac = vac ? { ...vac, status } : null;
      if (updatedVac) void upsertVacancy(updatedVac);
      return {
        ...prev,
        vacancies: prev.vacancies.map((v) =>
          v.id === vacancyId && updatedVac ? updatedVac : v
        ),
      };
    });
  };

  const importVacanciesFromCsv = (csvText: string): number => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return 0;

    let count = 0;
    const importedVacancies: Vacancy[] = [];
    const extraCompanies: CompanyProfile[] = [];

    const maxIndex = Math.min(lines.length, MAX_CSV_IMPORT_ROWS + 1);
    for (let i = 1; i < maxIndex; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      if (cols.length < 9) continue;
      const [empRaw, clusterRaw, titleRaw, areaRaw, slotsStr, modalityRaw, hoursStr, start, end, skillsRaw] = cols;
      const empName = clampText(empRaw, 120);
      const clusterName = clampText(clusterRaw, 120);
      const title = clampText(titleRaw, 160);
      const area = clampText(areaRaw, 120);
      if (!empName || !title) continue;
      const cluster =
        CLUSTERS.find((c) => c.name.toLowerCase().includes(clusterName.toLowerCase())) ??
        CLUSTERS[CLUSTERS.length - 1];

      let comp =
        state.companies.find((c) => c.name.toLowerCase() === empName.toLowerCase()) ??
        extraCompanies.find((c) => c.name.toLowerCase() === empName.toLowerCase());

      if (!comp) {
        comp = {
          id: `comp-imp-${Date.now()}-${i}`,
          name: empName,
          clusterId: cluster.id,
          contactName: 'Contacto importado',
          contactEmail: `contacto@${normalizeSkillSlug(empName)}.com.ar`,
          contactPhone: '+54 351 400-0000',
          description: `Organización importada desde planilla de Study Córdoba (${cluster.name}).`,
          size: 'Pyme / Clúster',
          location: 'Córdoba Capital',
        };
        extraCompanies.push(comp);
      }

      const parsedSkills = (skillsRaw || '')
        .split('|')
        .map((pair) => pair.trim())
        .filter(Boolean)
        .map((pair) => {
          const [name, lvl] = pair.split(':');
          return {
            slug: normalizeSkillSlug(name),
            displayName: name.trim(),
            requiredLevel: Math.min(10, Math.max(1, Number(lvl) || 7)),
            priority: 'key' as const,
          };
        });

      const modality =
        modalityRaw === 'remota' || modalityRaw === 'hibrida' ? modalityRaw : 'presencial';

      importedVacancies.push({
        id: `vac-imp-${Date.now()}-${i}`,
        companyId: comp.id,
        clusterId: cluster.id,
        title,
        area,
        programType: 'practica_pre_profesional',
        slotsTotal: Math.max(1, Number(slotsStr) || 1),
        slotsFilled: 0,
        description: `Vacante normalizada automáticamente desde planilla de plazas (${empName}).`,
        firstWeekTasks: `Inducción al área de ${area} y revisión de tareas iniciales junto al referente del equipo.`,
        requiredSkills:
          parsedSkills.length > 0
            ? parsedSkills
            : [{ slug: 'excel-avanzado', displayName: 'Excel y Planillas', requiredLevel: 7, priority: 'key' }],
        requiredLanguages: [{ language: 'Español', minLevel: 'B2' }],
        modality,
        hoursPerWeek: Math.max(10, Number(hoursStr) || 20),
        startDate: start || '2026-09-01',
        endDate: end || '2026-11-30',
        slaDays: 15,
        deadlineAt: makeDueIso(15),
        status: 'active',
        createdAt: currentNow.toISOString(),
      });
      count++;
    }

    if (count > 0) {
      void upsertCompanies(extraCompanies).then(() => upsertVacancies(importedVacancies));
      setState((prev) => ({
        ...prev,
        companies: [...extraCompanies, ...prev.companies],
        vacancies: [...importedVacancies, ...prev.vacancies],
      }));
    }
    return count;
  };

  const markNotificationRead = (id: string) => {
    void markNotificationReadInDb(id);
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  };

  const markAllNotificationsRead = (role: UserRole) => {
    void markAllNotificationsReadInDb(role);
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.targetRole === role ? { ...n, isRead: true } : n
      ),
    }));
  };

  return (
    <AppContext.Provider
      value={{
        state,
        supabaseConnected,
        isHydrating,
        clusters: CLUSTERS,
        universities: UNIVERSITIES,
        currentNow,
        activeStudent,
        activeCompany,
        setActiveRole,
        setActiveStudentId,
        setActiveCompanyId,
        toggleWorkflowMode,
        advanceSimulatedDays,
        resetDemo,
        addCustomSkillToCatalog,
        updateStudentProfile,
        createStudentProfile,
        requestStudentDeletion,
        resolveStudentDeletion,
        applyToVacancy,
        validateApplication,
        validateAllPending,
        requestProfileFix,
        submitCompanyDecision,
        scheduleInterviewByCoord,
        sendFeedbackByCoord,
        confirmPlacement,
        createVacancy,
        updateVacancyStatus,
        importVacanciesFromCsv,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
