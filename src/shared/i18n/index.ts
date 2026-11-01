import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './locales/ar.json';
import bn from './locales/bn.json';
import en from './locales/en.json';
import fr from './locales/fr.json';
import id from './locales/id.json';
import tr from './locales/tr.json';
import ur from './locales/ur.json';

export const locales = ['en', 'ar', 'ur', 'id', 'tr', 'fr', 'bn'] as const;
export type AppLocale = (typeof locales)[number];

export const rtlLocales: ReadonlySet<AppLocale> = new Set(['ar', 'ur']);

export const resources = { en, ar, ur, id, tr, fr, bn };

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ar: { translation: ar },
    ur: { translation: ur },
    id: { translation: id },
    tr: { translation: tr },
    fr: { translation: fr },
    bn: { translation: bn },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  compatibilityJSON: 'v4',
});

export default i18n;
