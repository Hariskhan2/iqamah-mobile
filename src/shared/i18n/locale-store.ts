import { I18nManager } from 'react-native';
import { create } from 'zustand';
import i18n, { AppLocale, rtlLocales } from './index';

type LocaleState = {
  locale: AppLocale;
  isRTL: boolean;
  setLocale: (locale: AppLocale) => void;
};

export const useLocaleStore = create<LocaleState>((set) => ({
  locale: 'en',
  isRTL: I18nManager.isRTL,
  setLocale: (locale) => {
    const isRTL = rtlLocales.has(locale);
    void i18n.changeLanguage(locale);
    if (I18nManager.isRTL !== isRTL) {
      I18nManager.allowRTL(isRTL);
      I18nManager.forceRTL(isRTL);
    }
    set({ locale, isRTL });
  },
}));
