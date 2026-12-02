import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';

import type {
    ActivityStatisticsPeriod,
} from '@/features/tracking/types/activity-statistics';

import { useTheme } from '@/providers/theme-provider';

// =========================================================
// Activity Period Selector
// =========================================================

type ActivityPeriodSelectorProps = {
  value: ActivityStatisticsPeriod;
  onChange: (period: ActivityStatisticsPeriod) => void;
  disabled?: boolean;
};

type PeriodOption = {
  value: ActivityStatisticsPeriod;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
};

// =========================================================
// Period Options
// =========================================================

const PERIOD_OPTIONS: readonly PeriodOption[] = [
  {
    value: 'daily',
    label: 'Günlük',
    icon: 'today-outline',
  },
  {
    value: 'weekly',
    label: 'calendar-outline',
    icon: 'calendar-outline',
  },
  {
    value: 'monthly',
    label: 'Aylık',
    icon: 'stats-chart-outline',
  },
];

// =========================================================
// Component
// =========================================================

export function ActivityPeriodSelector({
  value,
  onChange,
  disabled = false,
}: ActivityPeriodSelectorProps) {
  const { colors } = useTheme();

  return (
    <View
      className="flex-row gap-xs rounded-2xl border border-border p-xs"
      style={{
        backgroundColor: colors.surfaceMuted,
      }}
    >
      {PERIOD_OPTIONS.map((option) => {
        const isSelected = value === option.value;

        const label =
          option.value === 'weekly'
            ? 'Haftalık'
            : option.label;

        const foregroundColor = isSelected
          ? colors.surface
          : colors.textMuted;

        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (!isSelected && !disabled) {
                onChange(option.value);
              }
            }}
            disabled={disabled}
            accessibilityRole="tab"
            accessibilityLabel={`${label} istatistikler`}
            accessibilityState={{
              selected: isSelected,
              disabled,
            }}
            className="flex-row items-center justify-center gap-xs"
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 48,
              paddingHorizontal: 6,
              paddingVertical: 10,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: isSelected
                ? colors.primary
                : 'transparent',
              backgroundColor: isSelected
                ? colors.primary
                : 'transparent',
              opacity: disabled ? 0.5 : 1,
            }}
          >
            <Ionicons
              name={option.icon}
              size={18}
              color={foregroundColor}
            />

            <Typography
              variant="label"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={{
                color: foregroundColor,
                flexShrink: 1,
              }}
            >
              {label}
            </Typography>
          </Pressable>
        );
      })}
    </View>
  );
}