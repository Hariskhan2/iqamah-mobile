import { useTranslation } from 'react-i18next';
import { AppText } from '@/src/shared/ui/AppText';

export default function RegionSettingsScreen() {
  const { t } = useTranslation();
  return <AppText variant="title">{t('settings.region')}</AppText>;
}
