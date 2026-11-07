import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { formatDistance } from '@/src/settings/format';
import { usePrefsStore } from '@/src/settings/prefs';
import { Chip } from '@/src/shared/ui/Chip';

type Props = {
  radiusM: number;
  soon: boolean;
  verified: boolean;
  onWithin: () => void;
  onSoon: () => void;
  onVerified: () => void;
};

export function FilterChips({ radiusM, soon, verified, onWithin, onSoon, onVerified }: Props) {
  const { t } = useTranslation();
  const unit = usePrefsStore((state) => state.unit);
  const within = t('nearby.within', { distance: formatDistance(radiusM, unit) });
  return (
    <View className="flex-row flex-wrap gap-2">
      <Chip label={within} selected onPress={onWithin} />
      <Chip label={t('nearby.soon')} selected={soon} onPress={onSoon} />
      <Chip label={t('nearby.verifiedOnly')} selected={verified} onPress={onVerified} />
    </View>
  );
}
