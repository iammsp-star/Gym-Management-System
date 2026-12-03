'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { gymConfig } from '@/config/gym.config';

export const GYM_SETTINGS_STORAGE_KEY = 'gym_settings';
const LEGACY_SETTINGS_KEY = 'aapka-gym-settings';

export interface GymThemeColors {
  primary: string;
  primaryHover: string;
  primaryLight: string;
  accent: string;
}

export interface GymBrandingSettings {
  gymName: string;
  tagline: string;
  logoUrl: string | null;
  themeColors: GymThemeColors;
  address: string;
  phone: string;
  email: string;
  upiId: string;
  whatsappNumber: string;
  darkMode: boolean;
  notificationsEnabled: boolean;
  autoBackup: boolean;
}

export const DEFAULT_BRANDING: GymBrandingSettings = {
  gymName: gymConfig.gymName,
  tagline: gymConfig.tagline,
  logoUrl: null,
  themeColors: { ...gymConfig.themeColors },
  address: gymConfig.address,
  phone: gymConfig.phone,
  email: gymConfig.email,
  upiId: gymConfig.upiId,
  whatsappNumber: gymConfig.whatsappNumber,
  darkMode: false,
  notificationsEnabled: true,
  autoBackup: true,
};

function darkenHex(hex: string, factor = 0.16): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return gymConfig.themeColors.primaryHover;
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.round(((num >> 16) & 255) * (1 - factor)));
  const g = Math.max(0, Math.round(((num >> 8) & 255) * (1 - factor)));
  const b = Math.max(0, Math.round((num & 255) * (1 - factor)));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function lightenHex(hex: string, factor = 0.86): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return gymConfig.themeColors.primaryLight;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.round(((num >> 16) & 255) + (255 - ((num >> 16) & 255)) * factor));
  const g = Math.min(255, Math.round(((num >> 8) & 255) + (255 - ((num >> 8) & 255)) * factor));
  const b = Math.min(255, Math.round((num & 255) + (255 - (num & 255)) * factor));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function buildThemeColors(primary: string, accent?: string): GymThemeColors {
  return {
    primary,
    primaryHover: darkenHex(primary, 0.16),
    primaryLight: lightenHex(primary, 0.86),
    accent: accent || gymConfig.themeColors.accent,
  };
}

let cachedRaw: string | null = null;
let cachedSnapshot: GymBrandingSettings = DEFAULT_BRANDING;
const listeners = new Set<() => void>();

function normalizeSettings(parsed: Partial<GymBrandingSettings> & { gymAddress?: string; gymPhone?: string; gymEmail?: string }): GymBrandingSettings {
  return {
    gymName: parsed.gymName || DEFAULT_BRANDING.gymName,
    tagline: parsed.tagline ?? DEFAULT_BRANDING.tagline,
    logoUrl: parsed.logoUrl ?? null,
    themeColors: {
      primary: parsed.themeColors?.primary || DEFAULT_BRANDING.themeColors.primary,
      primaryHover: parsed.themeColors?.primaryHover || darkenHex(parsed.themeColors?.primary || DEFAULT_BRANDING.themeColors.primary),
      primaryLight: parsed.themeColors?.primaryLight || lightenHex(parsed.themeColors?.primary || DEFAULT_BRANDING.themeColors.primary),
      accent: parsed.themeColors?.accent || DEFAULT_BRANDING.themeColors.accent,
    },
    address: parsed.address ?? parsed.gymAddress ?? DEFAULT_BRANDING.address,
    phone: parsed.phone ?? parsed.gymPhone ?? DEFAULT_BRANDING.phone,
    email: parsed.email ?? parsed.gymEmail ?? DEFAULT_BRANDING.email,
    upiId: parsed.upiId || DEFAULT_BRANDING.upiId,
    whatsappNumber: parsed.whatsappNumber ?? DEFAULT_BRANDING.whatsappNumber,
    darkMode: Boolean(parsed.darkMode),
    notificationsEnabled: parsed.notificationsEnabled !== false,
    autoBackup: parsed.autoBackup !== false,
  };
}

function readStoredSnapshot(): GymBrandingSettings {
  if (typeof window === 'undefined') return DEFAULT_BRANDING;
  try {
    const raw =
      localStorage.getItem(GYM_SETTINGS_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = DEFAULT_BRANDING;
      return cachedSnapshot;
    }
    cachedSnapshot = normalizeSettings(JSON.parse(raw));
    return cachedSnapshot;
  } catch {
    return DEFAULT_BRANDING;
  }
}

function persistSettings(next: GymBrandingSettings) {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(next);
  localStorage.setItem(GYM_SETTINGS_STORAGE_KEY, serialized);
  localStorage.setItem(LEGACY_SETTINGS_KEY, serialized);
  cachedRaw = serialized;
  cachedSnapshot = next;
  listeners.forEach((fn) => fn());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  if (typeof window !== 'undefined') {
    const onStorage = (e: StorageEvent) => {
      if (e.key === GYM_SETTINGS_STORAGE_KEY || e.key === LEGACY_SETTINGS_KEY) {
        callback();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(callback);
      window.removeEventListener('storage', onStorage);
    };
  }
  return () => {
    listeners.delete(callback);
  };
}

function applyBrandingToDom(settings: GymBrandingSettings) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--primary', settings.themeColors.primary);
  root.style.setProperty('--primary-hover', settings.themeColors.primaryHover);
  root.style.setProperty('--primary-light', settings.themeColors.primaryLight);
  root.style.setProperty('--accent', settings.themeColors.accent);
  root.classList.toggle('dark', settings.darkMode);
}

interface BrandingContextValue {
  branding: GymBrandingSettings;
  preview: GymBrandingSettings | null;
  setPreview: (next: GymBrandingSettings | null) => void;
  updateSettings: (next: Partial<GymBrandingSettings>) => GymBrandingSettings;
  resetSettings: () => void;
}

const BrandingContext = createContext<BrandingContextValue | null>(null);

export function BrandingProvider({ children }: { children: ReactNode }) {
  const saved = useSyncExternalStore(
    subscribe,
    readStoredSnapshot,
    () => DEFAULT_BRANDING
  );
  const [preview, setPreview] = useState<GymBrandingSettings | null>(null);

  const activeBranding = preview || saved;

  useEffect(() => {
    applyBrandingToDom(activeBranding);
  }, [activeBranding]);

  const updateSettings = useCallback(
    (patch: Partial<GymBrandingSettings>) => {
      const current = readStoredSnapshot();
      const merged = normalizeSettings({
        ...current,
        ...patch,
        themeColors: patch.themeColors
          ? { ...current.themeColors, ...patch.themeColors }
          : current.themeColors,
      });
      persistSettings(merged);
      setPreview(null);
      return merged;
    },
    []
  );

  const resetSettings = useCallback(() => {
    persistSettings(DEFAULT_BRANDING);
    setPreview(null);
  }, []);

  const value = useMemo(
    () => ({
      branding: activeBranding,
      preview,
      setPreview,
      updateSettings,
      resetSettings,
    }),
    [activeBranding, preview, updateSettings, resetSettings]
  );

  return (
    <BrandingContext.Provider value={value}>
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding(): BrandingContextValue {
  const ctx = useContext(BrandingContext);
  if (!ctx) {
    return {
      branding: DEFAULT_BRANDING,
      preview: null,
      setPreview: () => {},
      updateSettings: (patch) => normalizeSettings({ ...DEFAULT_BRANDING, ...patch }),
      resetSettings: () => {},
    };
  }
  return ctx;
}
