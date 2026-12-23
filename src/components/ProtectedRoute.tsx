import React from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { getHomePathForRole, useAuth } from '../store/AuthContext';
import type { UserRole } from '../types/domain';

export function ProtectedRoute({
  allowedRoles,
  requireLinkedStudent = false,
  allowPending = false,
  unauthenticatedRedirect = '/ingresar',
  children,
}: {
  allowedRoles: UserRole[];
  requireLinkedStudent?: boolean;
  allowPending?: boolean;
  unauthenticatedRedirect?: string;
  children: React.ReactNode;
}) {
  const { authEnabled, loading, session, profile } = useAuth();

  // Offline preview fallback (only when Supabase env vars are absent)
  if (!authEnabled) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-bg text-text flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-border bg-gold-soft text-gold animate-pulse">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-text">Verificando sesión segura...</p>
        </div>
      </div>
    );
  }

  if (!session || !profile) {
    return <Navigate to={unauthenticatedRedirect} replace />;
  }

  if (profile.role !== 'admin' && !allowedRoles.includes(profile.role)) {
    return (
      <Navigate
        to={getHomePathForRole(profile.role, profile.studentId, profile.accountStatus)}
        replace
      />
    );
  }

  if (profile.role === 'student' && profile.accountStatus !== 'approved' && !allowPending) {
    return <Navigate to="/verificacion-pendiente" replace />;
  }

  if (requireLinkedStudent && profile.role === 'student' && !profile.studentId) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}
