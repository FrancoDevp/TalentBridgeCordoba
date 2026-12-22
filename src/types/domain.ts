export type Locale = 'es' | 'en' | 'pt';
export type ThemeMode = 'light' | 'dark';
export type UserRole = 'student' | 'company' | 'admin';

export type ProgramType = 'practica_pre_profesional' | 'inside_cordoba';
export type Modality = 'presencial' | 'hibrida' | 'remota';
export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'Nativo';

export interface LanguageEntry {
  language: string;
  level: CefrLevel;
  isNative: boolean;
}

export interface SkillEntry {
  slug: string;
  displayName: string;
  level: number; // 1 to 10
  isCustom?: boolean;
}

export interface VacancySkillRequirement {
  slug: string;
  displayName: string;
  requiredLevel: number; // 1 to 10
  priority: 'key' | 'nice_to_have';
}

export interface ClusterItem {
  id: string;
  slug: string;
  name: string;
}

export interface UniversityItem {
  id: string;
  shortName: string;
  name: string;
}

export interface StudentProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  career: string; // entrada manual libre
  universityId: string; // 'other' if manual
  universityOther?: string;
  programType: ProgramType;
  languages: LanguageEntry[];
  skills: SkillEntry[];
  cvFilename: string;
  cvSummary: string;
  customCvFilename?: string;
  customCvDataUrl?: string;
  availableFrom: string; // YYYY-MM-DD
  availableTo: string; // YYYY-MM-DD
  hoursPerWeek: number;
  modalities: Modality[];
  docsReady: boolean;
  privacyConsentAt: string | null;
  profileStatus: 'draft' | 'pending_validation' | 'validated' | 'needs_update';
  validationNote?: string;
  validatedAt?: string;
  deletionRequestedAt?: string;
  accessibilityNotes?: string;
}

export interface CompanyProfile {
  id: string;
  name: string;
  clusterId: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  website?: string;
  description: string;
  size: string;
  location: string;
}

export interface Vacancy {
  id: string;
  companyId: string;
  clusterId: string;
  title: string;
  area: string;
  programType: ProgramType;
  slotsTotal: number;
  slotsFilled: number;
  description: string;
  firstWeekTasks: string;
  requiredSkills: VacancySkillRequirement[];
  requiredLanguages: { language: string; minLevel: CefrLevel }[];
  modality: Modality;
  hoursPerWeek: number;
  startDate: string;
  endDate: string;
  slaDays: number;
  deadlineAt: string; // ISO date
  status: 'active' | 'paused' | 'closed';
  createdAt: string;
  accessibilityNotes?: string;
}

export type ApplicationStatus =
  | 'en_validacion'
  | 'ajuste_solicitado'
  | 'enviada_empresa'
  | 'rechazada_coord'
  | 'interes_empresa'
  | 'micro_prueba_solicitada'
  | 'descartada_empresa'
  | 'entrevista_agendada'
  | 'vinculada'
  | 'feedback_enviado';

export interface Application {
  id: string;
  studentId: string;
  vacancyId: string;
  status: ApplicationStatus;
  companyDecision?: 'ok' | 'micro_test' | 'discarded';
  feedbackReasons: string[];
  companyFeedbackText?: string;
  coordinatorFeedbackText?: string;
  microTestPrompt?: string;
  microTestSubmissionUrl?: string;
  interviewAt?: string;
  interviewLink?: string;
  interviewNote?: string;
  rriNotified?: boolean;
  createdAt: string;
  lastActionAt: string;
  slaDueAt: string;
}

export interface AppNotification {
  id: string;
  targetRole: UserRole;
  targetEntityId?: string;
  title: string;
  body: string;
  deepLink: string;
  isRead: boolean;
  createdAt: string;
}

export interface WorkflowConfig {
  requireCoordinatorValidation: boolean; // true = V1, false = V2
  companyDirectInterviewScheduling: boolean; // false = V1, true = V2
  autoSendRejectionFeedback: boolean; // false = V1, true = V2
  validationSlaDays: number;
  companyResponseSlaDays: number;
}

export interface SkillComparison {
  slug: string;
  displayName: string;
  priority: 'key' | 'nice_to_have';
  requiredLevel: number;
  studentLevel: number; // 0 if missing
  delta: number; // studentLevel - requiredLevel
  status: 'met' | 'low_gap' | 'missing';
}

export interface MatchResult {
  score: number; // 0..100
  label: 'strong' | 'low_gap' | 'high_gap';
  operationalCompatible: boolean;
  datesCompatible: boolean;
  modalityCompatible: boolean;
  hoursCompatible: boolean;
  languagesMet: { language: string; minLevel: CefrLevel; studentLevel?: CefrLevel; met: boolean }[];
  skillComparisons: SkillComparison[];
  extraStudentSkills: SkillEntry[];
  maxKeyGap: number;
  suggestMicroStep: boolean;
}
