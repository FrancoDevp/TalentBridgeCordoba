import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { useApp } from '../store/AppContext';

// Duración de la animación: 2 segundos (velocidad ajustada para ver el video completo).
const DISPLAY_MS = 2000;
const FADE_OUT_MS = 240;

type RouteGroup = 'landing' | 'ingresar' | 'onboarding' | 'student' | 'company' | 'admin';

function getRouteGroup(pathname: string): RouteGroup {
  if (pathname.startsWith('/estudiante')) return 'student';
  if (pathname.startsWith('/empresa')) return 'company';
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/ingresar')) return 'ingresar';
  if (pathname.startsWith('/onboarding')) return 'onboarding';
  return 'landing';
}

export function PageTransitionLoader() {
  const location = useLocation();
  const { loading: authLoading } = useAuth();
  const { isHydrating } = useApp();

  const routeGroup = getRouteGroup(location.pathname);
  const isRealLoading = authLoading || isHydrating;

  const [visible, setVisible] = useState(true);
  const [fadingOut, setFadingOut] = useState(false);
  const [minTimeDone, setMinTimeDone] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  // Seguro bajo React StrictMode: pasa a true recién cuando el primer timer termina
  const hasCompletedInitialRef = useRef(false);

  const syncPlaybackRate = useCallback((video: HTMLVideoElement | null) => {
    if (!video) return;
    const dur = video.duration;
    if (Number.isFinite(dur) && dur > 0) {
      const targetSec = DISPLAY_MS / 1000;
      const rate = dur / targetSec;
      const clamped = Math.min(8, Math.max(1, rate));
      video.defaultPlaybackRate = clamped;
      video.playbackRate = clamped;
    } else {
      video.defaultPlaybackRate = 3;
      video.playbackRate = 3;
    }
  }, []);

  // Solo se dispara en:
  // 1) Primera apertura de la web
  // 2) Ingreso a la demo / Acceso Portal (/ingresar, /onboarding)
  // 3) Ingreso a la sesión de cada actor (/estudiante, /empresa, /admin)
  // NO se dispara al navegar por el sidebar dentro del mismo portal porque routeGroup no cambia.
  useEffect(() => {
    const isInitial = !hasCompletedInitialRef.current;
    const shouldShow =
      isInitial ||
      routeGroup === 'ingresar' ||
      routeGroup === 'onboarding' ||
      routeGroup === 'student' ||
      routeGroup === 'company' ||
      routeGroup === 'admin';

    if (!shouldShow) {
      setVisible(false);
      setFadingOut(false);
      setMinTimeDone(true);
      return;
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nextMs = prefersReduced ? 180 : DISPLAY_MS;

    setVisible(true);
    setFadingOut(false);
    setMinTimeDone(false);

    const v = videoRef.current;
    if (v) {
      v.currentTime = 0;
      syncPlaybackRate(v);
      v.play()
        .then(() => syncPlaybackRate(v))
        .catch(() => {
          // Ignorar bloqueo de autoplay si el navegador lo restringe
        });
    }

    const timer = window.setTimeout(() => {
      hasCompletedInitialRef.current = true;
      setMinTimeDone(true);
    }, nextMs);

    return () => window.clearTimeout(timer);
  }, [routeGroup, syncPlaybackRate]);

  // Si empieza una carga real de red (Auth o Supabase) fuera de un cambio de grupo, mostrar en loop
  useEffect(() => {
    if (isRealLoading && !visible) {
      setVisible(true);
      setFadingOut(false);
      setMinTimeDone(true);
    }
  }, [isRealLoading, visible]);

  // Cierra suavemente solo cuando pasó el tiempo mínimo Y terminó cualquier carga real
  useEffect(() => {
    if (!visible || !minTimeDone || isRealLoading) return;

    setFadingOut(true);
    const fadeTimer = window.setTimeout(() => {
      setVisible(false);
      setFadingOut(false);
    }, FADE_OUT_MS);

    return () => window.clearTimeout(fadeTimer);
  }, [visible, minTimeDone, isRealLoading]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Cargando Talent Bridge"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-bg/92 backdrop-blur-md transition-opacity duration-[240ms] ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4 px-4">
        <div className="w-[84vw] max-w-[360px] sm:max-w-[430px] overflow-hidden rounded-2xl border border-gold-border/70 bg-[#F4F3F1] shadow-2xl">
          <video
            ref={videoRef}
            src="/loader.mp4"
            autoPlay
            muted
            playsInline
            loop={isRealLoading}
            preload="auto"
            onLoadedMetadata={(e) => syncPlaybackRate(e.currentTarget)}
            onCanPlay={(e) => syncPlaybackRate(e.currentTarget)}
            onPlay={(e) => syncPlaybackRate(e.currentTarget)}
            className="block w-full h-auto object-contain"
          />
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="h-1 w-36 overflow-hidden rounded-full bg-border">
            <div className="h-full w-1/2 rounded-full bg-gold animate-pulse" />
          </div>
          <p className="text-xs font-medium tracking-wide text-text-muted">
            {isRealLoading ? 'Sincronizando datos...' : 'Talent Bridge · Ciudad de Córdoba'}
          </p>
        </div>
      </div>
    </div>
  );
}
