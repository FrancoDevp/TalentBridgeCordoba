import { supabase } from './supabase';
import {
  extractStorageCvPath,
  isStorageCvRef,
  sanitizeSafeUrl,
  toStorageCvRef,
  validateCvFile,
} from './security';
import type {
  Application,
  AppNotification,
  CompanyProfile,
  StudentProfile,
  Vacancy,
} from '../types/domain';

/* eslint-disable @typescript-eslint/no-explicit-any */

function mapStudentFromDb(r: any): StudentProfile {
  return {
    id: r.id,
    firstName: r.first_name,
    lastName: r.last_name,
    email: r.email,
    phone: r.phone ?? '',
    country: r.country,
    career: r.career,
    universityId: r.university_id,
    universityOther: r.university_other ?? undefined,
    programType: r.program_type,
    languages: Array.isArray(r.languages) ? r.languages : [],
    skills: Array.isArray(r.skills) ? r.skills : [],
    cvFilename: r.cv_filename,
    cvSummary: r.cv_summary ?? '',
    customCvFilename: r.custom_cv_filename ?? undefined,
    customCvDataUrl: r.custom_cv_url ?? undefined,
    availableFrom: r.available_from,
    availableTo: r.available_to,
    hoursPerWeek: r.hours_per_week,
    modalities: Array.isArray(r.modalities) ? r.modalities : [],
    docsReady: Boolean(r.docs_ready),
    privacyConsentAt: r.privacy_consent_at ?? null,
    profileStatus: r.profile_status,
    validationNote: r.validation_note ?? undefined,
    validatedAt: r.validated_at ?? undefined,
    deletionRequestedAt: r.deletion_requested_at ?? undefined,
    accessibilityNotes: r.accessibility_notes ?? undefined,
  };
}

function mapStudentToDb(s: StudentProfile) {
  return {
    id: s.id,
    first_name: s.firstName,
    last_name: s.lastName,
    email: s.email,
    phone: s.phone,
    country: s.country,
    career: s.career,
    university_id: s.universityId,
    university_other: s.universityOther ?? null,
    program_type: s.programType,
    languages: s.languages,
    skills: s.skills,
    cv_filename: s.cvFilename,
    cv_summary: s.cvSummary,
    custom_cv_filename: s.customCvFilename ?? null,
    custom_cv_url: s.customCvDataUrl ?? null,
    available_from: s.availableFrom,
    available_to: s.availableTo,
    hours_per_week: s.hoursPerWeek,
    modalities: s.modalities,
    docs_ready: s.docsReady,
    privacy_consent_at: s.privacyConsentAt,
    profile_status: s.profileStatus,
    validation_note: s.validationNote ?? null,
    validated_at: s.validatedAt ?? null,
    deletion_requested_at: s.deletionRequestedAt ?? null,
    ...(s.accessibilityNotes !== undefined
      ? { accessibility_notes: s.accessibilityNotes || null }
      : {}),
  };
}

function mapCompanyFromDb(r: any): CompanyProfile {
  return {
    id: r.id,
    name: r.name,
    clusterId: r.cluster_id,
    contactName: r.contact_name,
    contactEmail: r.contact_email,
    contactPhone: r.contact_phone,
    website: r.website ?? undefined,
    description: r.description,
    size: r.size,
    location: r.location,
  };
}

function mapCompanyToDb(c: CompanyProfile) {
  return {
    id: c.id,
    name: c.name,
    cluster_id: c.clusterId,
    contact_name: c.contactName,
    contact_email: c.contactEmail,
    contact_phone: c.contactPhone,
    website: c.website ?? null,
    description: c.description,
    size: c.size,
    location: c.location,
  };
}

function mapVacancyFromDb(r: any): Vacancy {
  return {
    id: r.id,
    companyId: r.company_id,
    clusterId: r.cluster_id,
    title: r.title,
    area: r.area,
    programType: r.program_type,
    slotsTotal: r.slots_total,
    slotsFilled: r.slots_filled,
    description: r.description,
    firstWeekTasks: r.first_week_tasks,
    requiredSkills: Array.isArray(r.required_skills) ? r.required_skills : [],
    requiredLanguages: Array.isArray(r.required_languages) ? r.required_languages : [],
    modality: r.modality,
    hoursPerWeek: r.hours_per_week,
    startDate: r.start_date,
    endDate: r.end_date,
    slaDays: r.sla_days,
    deadlineAt: r.deadline_at,
    status: r.status,
    createdAt: r.created_at,
    accessibilityNotes: r.accessibility_notes ?? undefined,
  };
}

function mapVacancyToDb(v: Vacancy) {
  return {
    id: v.id,
    company_id: v.companyId,
    cluster_id: v.clusterId,
    title: v.title,
    area: v.area,
    program_type: v.programType,
    slots_total: v.slotsTotal,
    slots_filled: v.slotsFilled,
    description: v.description,
    first_week_tasks: v.firstWeekTasks,
    required_skills: v.requiredSkills,
    required_languages: v.requiredLanguages,
    modality: v.modality,
    hours_per_week: v.hoursPerWeek,
    start_date: v.startDate,
    end_date: v.endDate,
    sla_days: v.slaDays,
    deadline_at: v.deadlineAt,
    status: v.status,
    created_at: v.createdAt,
    ...(v.accessibilityNotes !== undefined
      ? { accessibility_notes: v.accessibilityNotes || null }
      : {}),
  };
}

function mapApplicationFromDb(r: any): Application {
  return {
    id: r.id,
    studentId: r.student_id,
    vacancyId: r.vacancy_id,
    status: r.status,
    companyDecision: r.company_decision ?? undefined,
    feedbackReasons: Array.isArray(r.feedback_reasons) ? r.feedback_reasons : [],
    companyFeedbackText: r.company_feedback_text ?? undefined,
    coordinatorFeedbackText: r.coordinator_feedback_text ?? undefined,
    microTestPrompt: r.micro_test_prompt ?? undefined,
    microTestSubmissionUrl: r.micro_test_submission_url ?? undefined,
    interviewAt: r.interview_at ?? undefined,
    interviewLink: r.interview_link ?? undefined,
    interviewNote: r.interview_note ?? undefined,
    rriNotified: Boolean(r.rri_notified),
    createdAt: r.created_at,
    lastActionAt: r.last_action_at,
    slaDueAt: r.sla_due_at,
  };
}

function mapApplicationToDb(a: Application) {
  return {
    id: a.id,
    student_id: a.studentId,
    vacancy_id: a.vacancyId,
    status: a.status,
    company_decision: a.companyDecision ?? null,
    feedback_reasons: a.feedbackReasons,
    company_feedback_text: a.companyFeedbackText ?? null,
    coordinator_feedback_text: a.coordinatorFeedbackText ?? null,
    micro_test_prompt: a.microTestPrompt ?? null,
    micro_test_submission_url: a.microTestSubmissionUrl ?? null,
    interview_at: a.interviewAt ?? null,
    interview_link: a.interviewLink ?? null,
    interview_note: a.interviewNote ?? null,
    rri_notified: a.rriNotified ?? false,
    created_at: a.createdAt,
    last_action_at: a.lastActionAt,
    sla_due_at: a.slaDueAt,
  };
}

function mapNotificationFromDb(r: any): AppNotification {
  return {
    id: r.id,
    targetRole: r.target_role,
    targetEntityId: r.target_entity_id ?? undefined,
    title: r.title,
    body: r.body,
    deepLink: r.deep_link,
    isRead: Boolean(r.is_read),
    createdAt: r.created_at,
  };
}

function mapNotificationToDb(n: AppNotification) {
  return {
    id: n.id,
    target_role: n.targetRole,
    target_entity_id: n.targetEntityId ?? null,
    title: n.title,
    body: n.body,
    deep_link: n.deepLink,
    is_read: n.isRead,
    created_at: n.createdAt,
  };
}

export async function fetchAllFromSupabase() {
  if (!supabase) return null;
  const [stuRes, compRes, vacRes, appRes, notRes, skRes] = await Promise.all([
    supabase.from('students').select('*').order('created_at', { ascending: false }),
    supabase.from('companies').select('*'),
    supabase.from('vacancies').select('*').order('created_at', { ascending: false }),
    supabase.from('applications').select('*').order('created_at', { ascending: false }),
    supabase.from('notifications').select('*').order('created_at', { ascending: false }),
    supabase.from('skills_catalog').select('*'),
  ]);

  if (stuRes.error || compRes.error || vacRes.error || appRes.error) {
    console.warn('[Supabase] Error al cargar datos iniciales:', {
      stu: stuRes.error?.message,
      comp: compRes.error?.message,
      vac: vacRes.error?.message,
      app: appRes.error?.message,
    });
    return null;
  }

  if (notRes.error || skRes.error) {
    console.warn('[Supabase] Aviso al cargar notificaciones o catálogo:', {
      notifications: notRes.error?.message,
      skills: skRes.error?.message,
    });
  }

  return {
    students: (stuRes.data ?? []).map(mapStudentFromDb),
    companies: (compRes.data ?? []).map(mapCompanyFromDb),
    vacancies: (vacRes.data ?? []).map(mapVacancyFromDb),
    applications: (appRes.data ?? []).map(mapApplicationFromDb),
    notifications: (notRes.data ?? []).map(mapNotificationFromDb),
    skillsCatalog: (skRes.data ?? []).map((s: any) => ({
      slug: s.slug,
      displayName: s.display_name,
      category: s.category ?? 'General',
    })),
  };
}

export async function upsertStudent(student: StudentProfile) {
  if (!supabase) return;
  const payload = mapStudentToDb(student);
  const { error } = await supabase.from('students').upsert(payload, { onConflict: 'id' });
  if (error) {
    if (error.message.includes('accessibility_notes') && 'accessibility_notes' in payload) {
      console.warn(
        '[Supabase] La columna students.accessibility_notes aún no existe; reintentando sin ella. Ejecutá supabase/accessibility_accommodations.sql.'
      );
      const { accessibility_notes: _omit, ...fallbackPayload } = payload;
      const retry = await supabase
        .from('students')
        .upsert(fallbackPayload, { onConflict: 'id' });
      if (retry.error) {
        console.warn('[Supabase] Error al guardar estudiante:', retry.error.message);
      }
      return;
    }
    console.warn('[Supabase] Error al guardar estudiante:', error.message);
  }
}

export async function upsertCompanies(companies: CompanyProfile[]) {
  if (!supabase || companies.length === 0) return;
  const { error } = await supabase
    .from('companies')
    .upsert(companies.map(mapCompanyToDb), { onConflict: 'id' });
  if (error) console.warn('[Supabase] Error al guardar empresas:', error.message);
}

export async function upsertVacancy(vacancy: Vacancy) {
  if (!supabase) return;
  const payload = mapVacancyToDb(vacancy);
  const { error } = await supabase.from('vacancies').upsert(payload, { onConflict: 'id' });
  if (error) {
    if (error.message.includes('accessibility_notes') && 'accessibility_notes' in payload) {
      console.warn(
        '[Supabase] La columna vacancies.accessibility_notes aún no existe; reintentando sin ella. Ejecutá supabase/accessibility_accommodations.sql.'
      );
      const { accessibility_notes: _omit, ...fallbackPayload } = payload;
      const retry = await supabase
        .from('vacancies')
        .upsert(fallbackPayload, { onConflict: 'id' });
      if (retry.error) {
        console.warn('[Supabase] Error al guardar vacante:', retry.error.message);
      }
      return;
    }
    console.warn('[Supabase] Error al guardar vacante:', error.message);
  }
}

export async function upsertVacancies(vacancies: Vacancy[]) {
  if (!supabase || vacancies.length === 0) return;
  const { error } = await supabase
    .from('vacancies')
    .upsert(vacancies.map(mapVacancyToDb), { onConflict: 'id' });
  if (error) console.warn('[Supabase] Error al guardar vacantes:', error.message);
}

export async function upsertApplication(application: Application) {
  if (!supabase) return;
  const { error } = await supabase
    .from('applications')
    .upsert(mapApplicationToDb(application), { onConflict: 'id' });
  if (error) console.warn('[Supabase] Error al guardar postulación:', error.message);
}

export async function upsertNotifications(notifications: AppNotification[]) {
  if (!supabase || notifications.length === 0) return;
  const { error } = await supabase
    .from('notifications')
    .upsert(notifications.map(mapNotificationToDb), { onConflict: 'id' });
  if (error) console.warn('[Supabase] Error al guardar notificaciones:', error.message);
}

export async function markNotificationReadInDb(id: string) {
  if (!supabase) return;
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id);
  if (error) console.warn('[Supabase] Error al marcar notificación como leída:', error.message);
}

export async function markAllNotificationsReadInDb(role: AppNotification['targetRole']) {
  if (!supabase) return;
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('target_role', role)
    .eq('is_read', false);
  if (error) console.warn('[Supabase] Error al marcar notificaciones como leídas:', error.message);
}

export async function upsertSkill(slug: string, displayName: string, category = 'Personalizada') {
  if (!supabase) return;
  const { error } = await supabase
    .from('skills_catalog')
    .upsert({ slug, display_name: displayName, category }, { onConflict: 'slug' });
  if (error) console.warn('[Supabase] Error al guardar habilidad:', error.message);
}

export async function uploadCustomCvToStorage(studentId: string, file: File): Promise<string | null> {
  if (!supabase) return null;
  const check = validateCvFile(file);
  if (!check.valid) {
    console.warn('[Supabase Storage] Archivo rechazado:', check.error);
    return null;
  }
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
  const path = `${studentId}/${Date.now()}_${cleanName}`;
  const { error } = await supabase.storage.from('cvs').upload(path, file, {
    upsert: true,
    contentType: file.type || 'application/pdf',
  });
  if (error) {
    console.warn('[Supabase Storage] Error al subir CV:', error.message);
    return null;
  }
  // Store private storage reference; downloads use short-lived Signed URLs via RLS
  return toStorageCvRef(path);
}

export async function deleteCustomCvFromStorage(refOrUrl?: string | null): Promise<void> {
  if (!supabase || !isStorageCvRef(refOrUrl)) return;
  const path = extractStorageCvPath(refOrUrl);
  const { error } = await supabase.storage.from('cvs').remove([path]);
  if (error) {
    console.warn('[Supabase Storage] No se pudo eliminar CV anterior:', error.message);
  }
}

export async function resolveSecureCvUrl(refOrUrl?: string | null): Promise<string | null> {
  if (!refOrUrl) return null;
  if (isStorageCvRef(refOrUrl)) {
    if (!supabase) return null;
    const path = extractStorageCvPath(refOrUrl);
    const { data, error } = await supabase.storage
      .from('cvs')
      .createSignedUrl(path, 300); // 5 minutes expiry
    if (error || !data?.signedUrl) {
      console.warn('[Supabase Storage] No se pudo generar Signed URL:', error?.message);
      return null;
    }
    return sanitizeSafeUrl(data.signedUrl);
  }
  return sanitizeSafeUrl(refOrUrl, { allowLocalCvData: true });
}

export async function openCustomCvSecurely(
  refOrUrl: string | undefined | null,
  filename: string
): Promise<boolean> {
  const safeUrl = await resolveSecureCvUrl(refOrUrl);
  if (!safeUrl) return false;
  const link = document.createElement('a');
  link.href = safeUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  if (safeUrl.startsWith('blob:') || safeUrl.startsWith('data:')) {
    link.download = filename;
  }
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}

// === STUDENT ACCOUNT VERIFICATION & INVITE CODES (Admin only via RLS/RPC) ===

export interface PendingUserAccount {
  id: string;
  email: string;
  fullName: string;
  accountStatus: 'pending_approval' | 'approved' | 'rejected';
  invitedByCode: string | null;
  verificationNote: string | null;
  createdAt: string;
}

export interface InviteCodeRecord {
  code: string;
  label: string;
  universityId: string | null;
  maxUses: number;
  usedCount: number;
  expiresAt: string | null;
  active: boolean;
  createdAt: string;
}

export async function fetchPendingAccountsFromSupabase(): Promise<PendingUserAccount[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('user_profiles')
    .select('id, email, full_name, account_status, invited_by_code, verification_note, created_at')
    .eq('role', 'student')
    .order('created_at', { ascending: false });

  if (error || !data) {
    console.warn('[Supabase] No se pudieron cargar cuentas de estudiantes:', error?.message);
    return [];
  }

  return data.map((r: any) => ({
    id: r.id,
    email: r.email ?? 'Sin correo registrado',
    fullName: r.full_name || 'Sin nombre',
    accountStatus:
      r.account_status === 'pending_approval' ||
      r.account_status === 'rejected' ||
      r.account_status === 'approved'
        ? r.account_status
        : 'approved',
    invitedByCode: r.invited_by_code ?? null,
    verificationNote: r.verification_note ?? null,
    createdAt: r.created_at,
  }));
}

export async function setAccountStatusInDb(
  userId: string,
  status: 'pending_approval' | 'approved' | 'rejected',
  note?: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no está configurado.' };
  const { error } = await supabase.rpc('admin_set_account_status', {
    p_user_id: userId,
    p_status: status,
    p_note: note?.trim() || null,
  });
  if (error) {
    console.warn('[Supabase] Error al actualizar estado de cuenta:', error.message);
    return { error: error.message };
  }
  return { error: null };
}

export async function fetchInviteCodesFromSupabase(): Promise<InviteCodeRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('invite_codes')
    .select('code, label, university_id, max_uses, used_count, expires_at, active, created_at')
    .order('created_at', { ascending: false });

  if (error || !data) {
    console.warn('[Supabase] No se pudieron cargar códigos de invitación:', error?.message);
    return [];
  }

  return data.map((r: any) => ({
    code: r.code,
    label: r.label,
    universityId: r.university_id ?? null,
    maxUses: r.max_uses,
    usedCount: r.used_count,
    expiresAt: r.expires_at ?? null,
    active: Boolean(r.active),
    createdAt: r.created_at,
  }));
}

export async function createInviteCodeInDb(input: {
  code: string;
  label: string;
  maxUses: number;
  expiresAt?: string | null;
}): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no está configurado.' };
  const cleanCode = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (cleanCode.length < 4) {
    return { error: 'El código debe tener al menos 4 caracteres alfanuméricos.' };
  }
  const { error } = await supabase.from('invite_codes').insert({
    code: cleanCode,
    label: input.label.trim().slice(0, 120),
    max_uses: Math.max(1, Math.min(1000, Math.round(input.maxUses))),
    expires_at: input.expiresAt || null,
    active: true,
  });
  if (error) {
    console.warn('[Supabase] Error al crear código:', error.message);
    return {
      error: error.code === '23505' ? 'Ese código ya existe.' : error.message,
    };
  }
  return { error: null };
}

export async function toggleInviteCodeActiveInDb(
  code: string,
  active: boolean
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase no está configurado.' };
  const { error } = await supabase
    .from('invite_codes')
    .update({ active })
    .eq('code', code);
  if (error) {
    console.warn('[Supabase] Error al actualizar código:', error.message);
    return { error: error.message };
  }
  return { error: null };
}
