import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';

import type {
    ActivityStatisticsMetric,
} from '@/features/tracking/types/activity-statistics';

import { useTheme } from '@/providers/theme-provider';

// =========================================================
// Activity Statistics Metric Selector
// =========================================================

type ActivityStatisticsMetricSelectorProps = {
  value: ActivityStatisticsMetric;
  onChange: (metric: ActivityStatisticsMetric) => void;
  disabled?: boolean;
};

type MetricOption = {
  value: ActivityStatisticsMetric;
  label: string;
  accessibilityLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const METRIC_OPTIONS: readonly MetricOption[] = [
  {
    value: 'duration',
    label: 'Süre',
    accessibilityLabel: 'Egzersiz süresi',
    icon: 'time-outline',
  },
  {
    value: 'calories',
    label: 'Kalori',
    accessibilityLabel: 'Tahmini yakılan kalori',
    icon: 'flame-outline',
  },
  {
    value: 'count',
    label: 'Aktivite',
    accessibilityLabel: 'Aktivite sayısı',
    icon: 'fitness-outline',
  },
  {
    value: 'distance',
    label: 'Mesafe',
    accessibilityLabel: 'Kaydedilen mesafe',
    icon: 'navigate-outline',
  },
];

export function ActivityStatisticsMetricSelector({
  value,
  onChange,
  disabled = false,
}: ActivityStatisticsMetricSelectorProps) {
  const { colors } = useTheme();

  return (
    <View
      className="gap-xs rounded-2xl border border-border p-xs"
      style={{
        backgroundColor: colors.surfaceMuted,
      }}
    >
      {[0, 2].map((startIndex) => (
        <View
          key={startIndex}
          className="flex-row gap-xs"
        >
          {METRIC_OPTIONS.slice(
            startIndex,
            startIndex + 2,
          ).map((option) => {
            const isSelected =
              value === option.value;

            const foregroundColor = isSelected
              ? colors.surface
              : colors.textMuted;

            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  if (!disabled && !isSelected) {
                    onChange(option.value);
                  }
                }}
                disabled={disabled}
                accessibilityRole="tab"
                accessibilityLabel={
                  option.accessibilityLabel
                }
                accessibilityState={{
                  selected: isSelected,
                  disabled,
                }}
                className="flex-row items-center justify-center gap-xs"
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 44,
                  paddingHorizontal: 8,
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
                  {option.label}
                </Typography>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}