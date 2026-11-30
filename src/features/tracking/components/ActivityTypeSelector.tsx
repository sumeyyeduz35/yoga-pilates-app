import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { useTheme } from '@/providers/theme-provider';

import { getActivityIcon } from '../constants/activity';
import type { ActivityType } from '../types/activity';

// =========================================================
// Activity Type Selector
// =========================================================

type ActivityTypeSelectorProps = {
  activityTypes: ActivityType[];
  selectedActivityId: string | null;
  selectedSubtypeId: string | null;
  onSelectActivity: (activityId: string) => void;
  onSelectSubtype: (subtypeId: string | null) => void;
  disabled?: boolean;
};

export function ActivityTypeSelector({
  activityTypes,
  selectedActivityId,
  selectedSubtypeId,
  onSelectActivity,
  onSelectSubtype,
  disabled = false,
}: ActivityTypeSelectorProps) {
  const { colors } = useTheme();

  // 1. Main activity types

  const mainActivities = useMemo(
    () =>
      activityTypes
        .filter(
          (activity) =>
            activity.parent_id === null &&
            activity.is_active,
        )
        .sort(
          (first, second) =>
            first.sort_order - second.sort_order,
        ),
    [activityTypes],
  );

  // 2. Selected main activity

  const selectedActivity = mainActivities.find(
    (activity) => activity.id === selectedActivityId,
  );

  // 3. Available activity subtypes

  const subtypes = useMemo(
    () =>
      activityTypes
        .filter(
          (activity) =>
            activity.parent_id !== null &&
            activity.parent_id === selectedActivityId &&
            activity.is_active,
        )
        .sort(
          (first, second) =>
            first.sort_order - second.sort_order,
        ),
    [activityTypes, selectedActivityId],
  );

  // 4. Resolve discipline-specific colors

  function getActivityColors(slug: string) {
    const mainSlug = slug.split('-')[0];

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

  // 5. Main activity selection

  function handleSelectActivity(activityId: string) {
    if (disabled || selectedActivityId === activityId) {
      return;
    }

    onSelectActivity(activityId);
    onSelectSubtype(null);
  }

  // 6. Subtype selection

  function handleSelectSubtype(
    subtypeId: string | null,
  ) {
    if (disabled) {
      return;
    }

    onSelectSubtype(subtypeId);
  }

  return (
    <View>
      {/* Main activity heading */}

      <Typography variant="h3">
        Aktivite Türü
      </Typography>

      <Typography
        variant="caption"
        tone="muted"
        className="mt-xs"
      >
        Gerçekleştirdiğin aktiviteyi seç.
      </Typography>

      {/* Main activity grid */}

      <View className="mt-md flex-row flex-wrap justify-between gap-y-sm">
        {mainActivities.map((activity) => {
          const isSelected =
            activity.id === selectedActivityId;

          const activityColors =
            getActivityColors(activity.slug);

          return (
            <Pressable
              key={activity.id}
              onPress={() =>
                handleSelectActivity(activity.id)
              }
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={activity.name}
              accessibilityState={{
                selected: isSelected,
                disabled,
              }}
              style={({ pressed }) => ({
                width: '31.8%',
                minHeight: 92,
                padding: 10,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: isSelected
                  ? activityColors.color
                  : colors.border,
                backgroundColor: isSelected
                  ? activityColors.softColor
                  : colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: disabled
                  ? 0.5
                  : pressed
                    ? 0.8
                    : 1,
              })}
            >
              {isSelected && (
                <View
                  style={{
                    position: 'absolute',
                    top: 7,
                    right: 7,
                  }}
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={activityColors.color}
                  />
                </View>
              )}

              {/* Activity icon */}

              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isSelected
                    ? colors.surface
                    : activityColors.softColor,
                }}
              >
                <Ionicons
                  name={getActivityIcon(activity.slug)}
                  size={23}
                  color={activityColors.color}
                />
              </View>

              {/* Activity label */}

              <Typography
                variant="caption"
                className="mt-sm text-center"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={{
                  fontFamily: isSelected
                    ? 'Manrope_700Bold'
                    : 'Manrope_500Medium',
                  color: colors.text,
                  width: '100%',
                }}
              >
                {activity.name}
              </Typography>
            </Pressable>
          );
        })}
      </View>

      {/* Empty activity catalog */}

      {mainActivities.length === 0 && (
        <View
          className="mt-md items-center rounded-xl border p-lg"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
        >
          <Ionicons
            name="fitness-outline"
            size={30}
            color={colors.textMuted}
          />

          <Typography
            variant="bodySmall"
            tone="muted"
            className="mt-sm text-center"
          >
            Görüntülenecek aktivite türü bulunamadı.
          </Typography>
        </View>
      )}

      {/* Activity subtypes */}

      {selectedActivity && subtypes.length > 0 && (
        <View className="mt-lg">
          <Typography variant="h3">
            Aktivite Alt Türü
          </Typography>

          <Typography
            variant="caption"
            tone="muted"
            className="mt-xs"
          >
            İstersen aktiviteni daha ayrıntılı seçebilirsin.
          </Typography>

          <View className="mt-md flex-row flex-wrap gap-sm">
            {[
              {
                id: null,
                name: 'Genel',
              },
              ...subtypes.map((subtype) => ({
                id: subtype.id,
                name: subtype.name,
              })),
            ].map((option) => {
              const isSelected =
                selectedSubtypeId === option.id;

              const activityColors =
                getActivityColors(
                  selectedActivity.slug,
                );

              return (
                <Pressable
                  key={option.id ?? 'general'}
                  onPress={() =>
                    handleSelectSubtype(option.id)
                  }
                  disabled={disabled}
                  accessibilityRole="button"
                  accessibilityLabel={option.name}
                  accessibilityState={{
                    selected: isSelected,
                    disabled,
                  }}
                  className="flex-row items-center gap-xs rounded-full border px-md py-sm"
                  style={({ pressed }) => ({
                    minHeight: 44,
                    borderColor: isSelected
                      ? activityColors.color
                      : colors.border,
                    backgroundColor: isSelected
                      ? activityColors.softColor
                      : colors.surface,
                    opacity: disabled
                      ? 0.5
                      : pressed
                        ? 0.8
                        : 1,
                  })}
                >
                  {isSelected && (
                    <Ionicons
                      name="checkmark"
                      size={15}
                      color={activityColors.color}
                    />
                  )}

                  <Typography
                    variant="bodySmall"
                    style={{
                      color: colors.text,
                      fontFamily: isSelected
                        ? 'Manrope_600SemiBold'
                        : 'Manrope_400Regular',
                    }}
                  >
                    {option.name}
                  </Typography>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}