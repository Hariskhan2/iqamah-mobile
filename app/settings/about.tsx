import { useTranslation } from 'react-i18next';
import Constants from 'expo-constants';
import { AppText } from '@/src/shared/ui/AppText';

export default function AboutScreen() {
  const { t } = useTranslation();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  return <AppText variant="title">{t('settings.aboutSummary', { version })}</AppText>;
}
