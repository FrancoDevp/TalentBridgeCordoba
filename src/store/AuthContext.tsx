import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserRole } from '../types/domain';

export type AccountStatus = 'pending_approval' | 'approved' | 'rejected';

export interface AuthUserProfile {
  id: string;
  email: string;
  role: UserRole;
  studentId: string | null;
  companyId: string | null;
  fullName: string | null;
  accountStatus: AccountStatus;
  invitedByCode: string | null;
  verificationNote: string | null;
}

interface AuthContextValue {
  authEnabled: boolean;
  loading: boolean;
  session: Session | null;
  profile: AuthUserProfile | null;
  signIn: (
    email: string,
    password: string,
    captchaToken?: string
  ) => Promise<{ error: string | null; profile?: AuthUserProfile | null }>;
  signUpStudent: (
    email: string,
    password: string,
    fullName: string,
    inviteCode?: string,
    captchaToken?: string
  ) => Promise<{
    error: string | null;
    needsEmailConfirmation?: boolean;
    profile?: AuthUserProfile | null;
  }>;
  redeemInviteCode: (
    code: string
  ) => Promise<{ ok: boolean; error?: string; label?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<AuthUserProfile | null>;
  linkStudentProfile: (studentId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const APP_STORAGE_KEY = 'talent_bridge_state_v2';

function mapAuthError(rawMessage: string): string {
  const m = rawMessage.toLowerCase();
  if (m.includes('invalid login credentials') || m.includes('invalid credentials')) {
    return 'Correo o contraseña incorrectos.';
  }
  if (m.includes('email not confirmed')) {
    return 'Tu correo todavía no fue confirmado. Revisá tu bandeja de entrada.';
  }
  if (m.includes('user already registered')) {
    return 'Ya existe una cuenta registrada con ese correo.';
  }
  if (m.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (m.includes('rate limit') || m.includes('too many requests')) {
    return 'Demasiados intentos en poco tiempo. Esperá un momento y volvé a intentar.';
  }
  if (m.includes('captcha')) {
    return 'No se pudo validar la verificación anti-bot. Intentá nuevamente.';
  }
  return 'No se pudo completar la operación. Verificá los datos e intentá nuevamente.';
}

export function getHomePathForRole(
  role: UserRole,
  studentId?: string | null,
  accountStatus?: AccountStatus
): string {
  if (role === 'admin') return '/admin';
  if (role === 'company') return '/empresa/candidatos';
  if (accountStatus && accountStatus !== 'approved') return '/verificacion-pendiente';
  return studentId ? '/estudiante' : '/onboarding';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthUserProfile | null>(null);

  const loadUserProfile = useCallback(async (activeSession: Session | null) => {
    if (!supabase || !activeSession?.user) {
      setProfile(null);
      return null;
    }

    let data: {
      id: string;
      role: string;
      student_id: string | null;
      company_id: string | null;
      full_name: string | null;
      account_status?: string | null;
      invited_by_code?: string | null;
      verification_note?: string | null;
    } | null = null;

    const fullQuery = await supabase
      .from('user_profiles')
      .select('id, role, student_id, company_id, full_name, account_status, invited_by_code, verification_note')
      .eq('id', activeSession.user.id)
      .maybeSingle();

    if (fullQuery.error) {
      // Fallback if migration SQL hasn't been executed yet (missing new columns)
      const legacyQuery = await supabase
        .from('user_profiles')
        .select('id, role, student_id, company_id, full_name')
        .eq('id', activeSession.user.id)
        .maybeSingle();

      if (legacyQuery.error) {
        console.warn('[Auth] No se pudo cargar user_profiles:', legacyQuery.error.message);
        setProfile(null);
        return null;
      }
      data = legacyQuery.data;
    } else {
      data = fullQuery.data;
    }

    if (!data) {
      // Fallback safe default (never elevates beyond student)
      const fallback: AuthUserProfile = {
        id: activeSession.user.id,
        email: activeSession.user.email ?? '',
        role: 'student',
        studentId: null,
        companyId: null,
        fullName:
          typeof activeSession.user.user_metadata?.full_name === 'string'
            ? activeSession.user.user_metadata.full_name
            : null,
        accountStatus: 'pending_approval',
        invitedByCode: null,
        verificationNote: null,
      };
      setProfile(fallback);
      return fallback;
    }

    const rawStatus = data.account_status;
    const accountStatus: AccountStatus =
      rawStatus === 'pending_approval' || rawStatus === 'rejected' || rawStatus === 'approved'
        ? rawStatus
        : 'approved';

    const mapped: AuthUserProfile = {
      id: data.id,
      email: activeSession.user.email ?? '',
      role: data.role as UserRole,
      studentId: data.student_id ?? null,
      companyId: data.company_id ?? null,
      fullName: data.full_name ?? null,
      accountStatus: data.role === 'student' ? accountStatus : 'approved',
      invitedByCode: data.invited_by_code ?? null,
      verificationNote: data.verification_note ?? null,
    };
    setProfile(mapped);
    return mapped;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      await loadUserProfile(data.session ?? null);
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      void loadUserProfile(nextSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  const signIn = async (email: string, password: string, captchaToken?: string) => {
    if (!supabase) return { error: 'Supabase no está configurado.' };
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
      options: captchaToken ? { captchaToken } : undefined,
    });
    if (error) {
      return { error: mapAuthError(error.message) };
    }
    setSession(data.session);
    const loaded = await loadUserProfile(data.session);
    return { error: null, profile: loaded };
  };

  const signUpStudent = async (
    email: string,
    password: string,
    fullName: string,
    inviteCode?: string,
    captchaToken?: string
  ) => {
    if (!supabase) return { error: 'Supabase no está configurado.' };
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim().slice(0, 120);
    const cleanCode = inviteCode?.trim().toUpperCase().slice(0, 40) ?? '';

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return {
        error: 'La contraseña debe tener al menos 8 caracteres e incluir letras y números.',
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
          ...(cleanCode ? { invite_code: cleanCode } : {}),
        },
        ...(captchaToken ? { captchaToken } : {}),
      },
    });

    if (error) {
      return { error: mapAuthError(error.message) };
    }

    if (data.session) {
      setSession(data.session);
      const loaded = await loadUserProfile(data.session);
      return { error: null, needsEmailConfirmation: false, profile: loaded };
    }

    return { error: null, needsEmailConfirmation: true };
  };

  const redeemInviteCode = async (code: string) => {
    if (!supabase || !session?.user) {
      return { ok: false, error: 'Iniciá sesión para validar el código.' };
    }
    const clean = code.trim().toUpperCase();
    if (clean.length < 4) {
      return { ok: false, error: 'Ingresá un código válido.' };
    }
    const { data, error } = await supabase.rpc('redeem_invite_code', {
      p_code: clean,
    });
    if (error) {
      console.warn('[Auth] Error al validar código:', error.message);
      return {
        ok: false,
        error: 'No se pudo validar el código en este momento. Verificá que el SQL esté ejecutado.',
      };
    }
    const result = data as { ok?: boolean; error?: string; label?: string } | null;
    if (!result?.ok) {
      return {
        ok: false,
        error: result?.error ?? 'Código inválido, vencido o sin cupo disponible.',
      };
    }
    await loadUserProfile(session);
    return { ok: true, label: result.label };
  };

  const signOut = async () => {
    try {
      localStorage.removeItem(APP_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    return loadUserProfile(session);
  };

  const linkStudentProfile = async (studentId: string) => {
    if (!supabase || !session?.user) return;
    const { error } = await supabase.rpc('link_my_student_profile', {
      p_student_id: studentId,
    });
    if (error) {
      console.warn('[Auth] Error al vincular perfil de estudiante:', error.message);
    }
    await loadUserProfile(session);
  };

  return (
    <AuthContext.Provider
      value={{
        authEnabled: isSupabaseConfigured,
        loading,
        session,
        profile,
        signIn,
        signUpStudent,
        redeemInviteCode,
        signOut,
        refreshProfile,
        linkStudentProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
