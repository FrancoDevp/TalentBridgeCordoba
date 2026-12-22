import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type TextSizeMode = 'normal' | 'lg' | 'xl';

export interface AccessibilityPrefs {
  textSize: TextSizeMode;
  readingSpacing: boolean;
  highContrast: boolean;
  colorblindMode: boolean;
}

interface AccessibilityContextValue {
  prefs: AccessibilityPrefs;
  setTextSize: (size: TextSizeMode) => void;
  toggleReadingSpacing: () => void;
  toggleHighContrast: () => void;
  toggleColorblindMode: () => void;
  resetAccessibility: () => void;
  activeFeaturesCount: number;
}

const STORAGE_KEY = 'tb_a11y_v1';

const DEFAULT_PREFS: AccessibilityPrefs = {
  textSize: 'normal',
  readingSpacing: false,
  highContrast: false,
  colorblindMode: false,
};

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function loadPrefs(): AccessibilityPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPrefs>;
    const textSize: TextSizeMode =
      parsed.textSize === 'lg' || parsed.textSize === 'xl' ? parsed.textSize : 'normal';
    return {
      textSize,
      readingSpacing: Boolean(parsed.readingSpacing),
      highContrast: Boolean(parsed.highContrast),
      colorblindMode: Boolean(parsed.colorblindMode),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<AccessibilityPrefs>(() => loadPrefs());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage errors
    }

    const root = document.documentElement;
    root.classList.toggle('tb-text-lg', prefs.textSize === 'lg');
    root.classList.toggle('tb-text-xl', prefs.textSize === 'xl');
    root.classList.toggle('tb-reading-space', prefs.readingSpacing);
    root.classList.toggle('tb-high-contrast', prefs.highContrast);
    root.classList.toggle('tb-colorblind', prefs.colorblindMode);
  }, [prefs]);

  const setTextSize = (textSize: TextSizeMode) =>
    setPrefs((prev) => ({ ...prev, textSize }));

  const toggleReadingSpacing = () =>
    setPrefs((prev) => ({ ...prev, readingSpacing: !prev.readingSpacing }));

  const toggleHighContrast = () =>
    setPrefs((prev) => ({ ...prev, highContrast: !prev.highContrast }));

  const toggleColorblindMode = () =>
    setPrefs((prev) => ({ ...prev, colorblindMode: !prev.colorblindMode }));

  const resetAccessibility = () => setPrefs(DEFAULT_PREFS);

  const activeFeaturesCount = useMemo(() => {
    let count = 0;
    if (prefs.textSize !== 'normal') count += 1;
    if (prefs.readingSpacing) count += 1;
    if (prefs.highContrast) count += 1;
    if (prefs.colorblindMode) count += 1;
    return count;
  }, [prefs]);

  return (
    <AccessibilityContext.Provider
      value={{
        prefs,
        setTextSize,
        toggleReadingSpacing,
        toggleHighContrast,
        toggleColorblindMode,
        resetAccessibility,
        activeFeaturesCount,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used inside AccessibilityProvider');
  }
  return ctx;
}
