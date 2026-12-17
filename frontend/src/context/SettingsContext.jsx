import React, { createContext, useContext, useEffect, useState } from 'react';
import { SUPPORTED_LANGUAGES, getTranslations } from '../i18n/translations';

const SETTINGS_KEY = 'playgrid_user_settings_v1';

const DEFAULT_SETTINGS = {
  language: 'en',
  assistantAutoLang: true,
  preferredPlatform: '',
  compactAssistant: false,
  reducedMotion: false,
};

function loadSavedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    const validLang = SUPPORTED_LANGUAGES.some((l) => l.code === parsed.language)
      ? parsed.language
      : DEFAULT_SETTINGS.language;
    return { ...DEFAULT_SETTINGS, ...parsed, language: validLang };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(loadSavedSettings);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
    const meta = SUPPORTED_LANGUAGES.find((l) => l.code === settings.language) || SUPPORTED_LANGUAGES[0];
    document.documentElement.lang = settings.language;
    document.documentElement.dir = meta.dir;
    document.documentElement.classList.toggle('reduce-motion', Boolean(settings.reducedMotion));
  }, [settings]);

  const updateSettings = (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const setLanguage = (code) => {
    if (!SUPPORTED_LANGUAGES.some((l) => l.code === code)) return;
    updateSettings({ language: code });
  };

  const resetSettings = () => setSettings(DEFAULT_SETTINGS);

  const t = getTranslations(settings.language);
  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === settings.language) || SUPPORTED_LANGUAGES[0];

  return (
    <SettingsContext.Provider
      value={{
        ...settings,
        t,
        langMeta,
        setLanguage,
        updateSettings,
        resetSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
