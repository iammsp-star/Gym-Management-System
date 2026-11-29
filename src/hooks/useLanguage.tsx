'use client';

import { createContext, useContext, useState, useSyncExternalStore, ReactNode } from 'react';
import type { LanguageCode } from '@/utils/translations';
import { translations } from '@/utils/translations';

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const emptySubscribe = () => () => {};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('aapka-gym-lang') as LanguageCode | null;
      if (saved === 'en' || saved === 'hi') return saved;
    }
    return 'en';
  });

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('aapka-gym-lang', lang);
    }
  };

  const t = (key: string) => {
    if (!mounted) return key;
    return language === 'hi'
      ? (translations.hi[key] || translations.en[key] || key)
      : (translations.en[key] || key);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      language: 'en' as LanguageCode,
      setLanguage: () => {},
      t: (key: string) => translations.en[key] || key,
    };
  }
  return context;
}

export function t(key: string): string {
  if (typeof window === 'undefined') return translations.en[key] || key;
  const saved = (localStorage.getItem('aapka-gym-lang') as LanguageCode) || 'en';
  return saved === 'hi'
    ? (translations.hi[key] || translations.en[key] || key)
    : (translations.en[key] || key);
}
