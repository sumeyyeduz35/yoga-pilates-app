import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { useTheme } from '@/providers/theme-provider';

import {
  ACTIVITY_INTENSITY_LABELS,
  ACTIVITY_SOURCE_LABELS,
  ACTIVITY_STATUS_LABELS,
  getActivityIcon,
} from '../constants/activity';

import type { ActivityLogWithType } from '../types/activity';

// =========================================================
// Activity Log Card
// =========================================================

type ActivityLogCardProps = {
  log: ActivityLogWithType;
  onEdit: (log: ActivityLogWithType) => void;
  onEditNotes: (log: ActivityLogWithType) => void;
  onDelete: (log: ActivityLogWithType) => void;
  disabled?: boolean;
};

// =========================================================
// Formatting Helpers
// =========================================================

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  const parts: string[] = [];

  if (hours > 0) {
    parts.push(`${hours} sa`);
  }

  if (minutes > 0) {
    parts.push(`${minutes} dk`);
  }

  if (remainingSeconds > 0) {
    parts.push(`${remainingSeconds} sn`);
  }

  return parts.join(' ') || '0 dk';
}

function formatDistance(distance: number): string {
  return `${distance.toLocaleString('tr-TR', {
    maximumFractionDigits: 3,
  })} km`;
}

// =========================================================
// Main Component
// =========================================================

export function ActivityLogCard({
  log,
  onEdit,
  onEditNotes,
  onDelete,
  disabled = false,
}: ActivityLogCardProps) {
  const { colors } = useTheme();

  // 1. Activity information

  const activityName =
    log.custom_name?.trim() ||
    log.activity_type?.name ||
    'Aktivite';

  const activitySlug =
    log.activity_type?.slug ?? 'other';

  const mainSlug = activitySlug.split('-')[0];

  const intensityLabel =
    ACTIVITY_INTENSITY_LABELS[log.intensity];

  const sourceLabel =
    ACTIVITY_SOURCE_LABELS[log.source];

  const statusLabel =
    ACTIVITY_STATUS_LABELS[log.status];

  const isPartial = log.status === 'partial';
  const isManual = log.source === 'manual';

  // 2. Discipline colors

  function getActivityColors() {
    switch (mainSlug) {
      case 'yoga':
        return {
          color: colors.yoga,
          softColor: colors.yogaSoft,
        };

      case 'pilates':
        return {
          color: colors.pilates,
          softColor: colors.pilatesSoft,
        };

      case 'reformer':
        return {
          color: colors.reformer,
          softColor: colors.reformerSoft,
        };

      default:
        return {
          color: colors.primary,
          softColor: colors.primarySoft,
        };
    }
  }

  const activityColors = getActivityColors();

  // 3. Formatted values

  const durationLabel = formatDuration(
    log.duration_seconds,
  );

  const calorieLabel =
    log.calories_burned === null
      ? 'Hesaplanmadı'
      : `${Math.round(
          log.calories_burned,
        ).toLocaleString('tr-TR')} kcal`;

  const hasNotes = Boolean(log.notes?.trim());

  // =========================================================
  // Render
  // =========================================================

  return (
    <Card
      padding="md"
      variant="outlined"
      style={{ borderRadius: 16 }}
    >
      {/* Activity information */}

      <View className="flex-row items-center gap-sm">
        <View
          className="h-12 w-12 items-center justify-center rounded-xl"
          style={{
            backgroundColor: activityColors.softColor,
          }}
        >
          <Ionicons
            name={getActivityIcon(activitySlug)}
            size={25}
            color={activityColors.color}
          />
        </View>

        <View className="flex-1">
          <Typography
            variant="label"
            numberOfLines={2}
          >
            {activityName}
          </Typography>

          <Typography
            variant="caption"
            tone="muted"
            className="mt-xs"
          >
            {intensityLabel} yoğunluk
          </Typography>
        </View>

        {/* Duration and calories */}

        <View className="items-end">
          <Typography variant="label">
            {durationLabel}
          </Typography>

          <View className="mt-xs flex-row items-center gap-xs">
            <Ionicons
              name="flame-outline"
              size={15}
              color={
                log.calories_burned === null
                  ? colors.textSubtle
                  : colors.accent
              }
            />

            <Typography
              variant="caption"
              tone="muted"
            >
              {calorieLabel}
            </Typography>
          </View>
        </View>
      </View>

      {/* Optional distance */}

      {log.distance_km !== null && (
        <View className="mt-md flex-row items-center gap-xs">
          <Ionicons
            name="navigate-outline"
            size={16}
            color={colors.primary}
          />

          <Typography
            variant="caption"
            tone="muted"
          >
            Mesafe: {formatDistance(log.distance_km)}
          </Typography>
        </View>
      )}

      {/* Source and completion status */}

      <View className="mt-md flex-row flex-wrap items-center justify-between gap-sm">
        <View className="flex-row items-center gap-xs">
          <Ionicons
            name={
              log.source === 'automatic'
                ? 'play-circle-outline'
                : 'create-outline'
            }
            size={16}
            color={colors.textMuted}
          />

          <Typography
            variant="caption"
            tone="muted"
          >
            {sourceLabel}
          </Typography>
        </View>

        <View className="flex-row items-center gap-xs">
          <Ionicons
            name={
              isPartial
                ? 'time-outline'
                : 'checkmark-circle-outline'
            }
            size={16}
            color={
              isPartial
                ? colors.warning
                : colors.success
            }
          />

          <Typography
            variant="caption"
            style={{
              color: isPartial
                ? colors.warning
                : colors.success,
            }}
          >
            {statusLabel}
          </Typography>
        </View>
      </View>

      {/* Optional activity notes */}

      {hasNotes && (
        <View
          className="mt-md rounded-xl p-sm"
          style={{
            backgroundColor: colors.surfaceMuted,
          }}
        >
          <View className="flex-row items-center gap-xs">
            <Ionicons
              name="document-text-outline"
              size={15}
              color={colors.textMuted}
            />

            <Typography
              variant="caption"
              tone="muted"
            >
              Aktivite Notu
            </Typography>
          </View>

          <Typography
            variant="bodySmall"
            className="mt-xs"
          >
            {log.notes}
          </Typography>
        </View>
      )}

      {/* Record actions */}

      <View className="mt-md flex-row items-center justify-between border-t border-border pt-sm">
        <Pressable
  onPress={() => {
    if (isManual) {
      onEdit(log);
    } else {
      onEditNotes(log);
    }
  }}
  disabled={disabled}
  accessibilityRole="button"
  accessibilityLabel={
    isManual
      ? `${activityName} aktivitesini düzenle`
      : `${activityName} aktivite notunu düzenle`
  }
  accessibilityState={{ disabled }}
  className="min-h-11 flex-row items-center gap-xs rounded-lg px-sm"
  style={{
    opacity: disabled ? 0.5 : 1,
  }}
>
  <Ionicons
    name="create-outline"
    size={19}
    color={colors.primary}
  />

  <Typography
    variant="caption"
    tone="primary"
  >
    {isManual
      ? 'Düzenle'
      : hasNotes
        ? 'Notu Düzenle'
        : 'Not Ekle'}
  </Typography>
</Pressable>

        <Pressable
          onPress={() => onDelete(log)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`${activityName} aktivite kaydını sil`}
          accessibilityState={{ disabled }}
          className="min-h-11 flex-row items-center gap-xs rounded-lg px-sm"
          style={({ pressed }) => ({
            opacity: disabled
              ? 0.5
              : pressed
                ? 0.7
                : 1,
          })}
        >
          <Ionicons
            name="trash-outline"
            size={19}
            color={colors.danger}
          />

          <Typography
            variant="caption"
            tone="danger"
          >
            Sil
          </Typography>
        </Pressable>
      </View>
    </Card>
  );
}