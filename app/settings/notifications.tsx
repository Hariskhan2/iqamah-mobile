import { useTranslation } from 'react-i18next';
import { AppText } from '@/src/shared/ui/AppText';

export default function NotificationSettingsScreen() {
  const { t } = useTranslation();
  return <AppText variant="title">{t('settings.notifications')}</AppText>;
}
