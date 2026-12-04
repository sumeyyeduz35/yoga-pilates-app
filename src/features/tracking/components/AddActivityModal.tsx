import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { useAuth } from '@/providers/auth-provider';
import { useTheme } from '@/providers/theme-provider';

import {
  ACTIVITY_DURATION_OPTIONS,
  ACTIVITY_FORM_LIMITS,
  ACTIVITY_INTENSITY_OPTIONS,
  ACTIVITY_MESSAGES,
  DEFAULT_ACTIVITY_DURATION_MINUTES,
  DEFAULT_ACTIVITY_INTENSITY,
  supportsActivityDistance,
} from '../constants/activity';

import {
  useActivityTypesQuery,
  useActivityWeightQuery,
  useAddManualActivityMutation,
  useUpdateActivityWeightMutation,
  useUpdateManualActivityMutation,
} from '../queries/activity-queries';

import type { ActivityIntensity, ActivityLogWithType, } from '../types/activity';

import {
  calculateActivityCalories,
  isValidActivityWeight,
} from '../utils/calorie-calculator';

import { ActivityTypeSelector } from './ActivityTypeSelector';

// =========================================================
// Add Activity Modal
// =========================================================

type AddActivityModalProps = {
  visible: boolean;
  onClose: () => void;
  editingActivity?: ActivityLogWithType | null;
};

const WEEKDAYS = [
  'Pzt',
  'Sal',
  'Çar',
  'Per',
  'Cum',
  'Cmt',
  'Paz',
];

const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

// =========================================================
// Date Helpers
// =========================================================

function formatLocalDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function formatDisplayDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);

  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function getCalendarDays(month: Date): (Date | null)[] {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const firstDay = new Date(year, monthIndex, 1);

  const offset = (firstDay.getDay() + 6) % 7;

  const totalDays = new Date(
    year,
    monthIndex + 1,
    0,
  ).getDate();

  const days: (Date | null)[] = Array.from(
    { length: offset },
    () => null,
  );

  for (let day = 1; day <= totalDays; day += 1) {
    days.push(new Date(year, monthIndex, day));
  }

  while (days.length % 7 !== 0) {
    days.push(null);
  }

  return days;
}

function parseDecimal(value: string): number | null {
  const normalized = value.trim().replace(',', '.');

  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return null;
  }

  const number = Number(normalized);

  return Number.isFinite(number) ? number : null;
}

// =========================================================
// Main Component
// =========================================================

export function AddActivityModal({
  visible,
  onClose,
  editingActivity = null,
}: AddActivityModalProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const userId = user?.id;
  const isEditMode = editingActivity !== null;

  // 1. Queries and mutations

  const activityTypesQuery = useActivityTypesQuery(userId);

  const activityWeightQuery = useActivityWeightQuery(
  isEditMode ? undefined : userId,
);

  const addActivityMutation = useAddManualActivityMutation();

  const updateActivityMutation =
    useUpdateManualActivityMutation();

  const updateWeightMutation =
    useUpdateActivityWeightMutation();

  const activityTypes = activityTypesQuery.data ?? [];

  // 2. Form states

  const [selectedActivityId, setSelectedActivityId] =
    useState<string | null>(null);

  const [selectedSubtypeId, setSelectedSubtypeId] =
    useState<string | null>(null);

  const [customName, setCustomName] = useState('');

  const [performedOn, setPerformedOn] = useState(
    formatLocalDate(new Date()),
  );

  const [durationInput, setDurationInput] = useState(
    String(DEFAULT_ACTIVITY_DURATION_MINUTES),
  );

  const [intensity, setIntensity] =
    useState<ActivityIntensity>(
      DEFAULT_ACTIVITY_INTENSITY,
    );

  const [distanceInput, setDistanceInput] = useState('');

  const [notes, setNotes] = useState('');

  // 3. Weight states

  const [weightInput, setWeightInput] = useState('');

  const [isEditingWeight, setIsEditingWeight] =
    useState(false);

  // 4. Calendar states

  const [isCalendarOpen, setIsCalendarOpen] =
    useState(false);

  const [calendarMonth, setCalendarMonth] = useState(
    new Date(),
  );

  // 5. Saving states

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const submittingRef = useRef(false);

  const isSaving =
    isSubmitting ||
    addActivityMutation.isPending ||
    updateActivityMutation.isPending ||
    updateWeightMutation.isPending;

  // 6. Derived activity data

  const mainActivity = activityTypes.find(
    (activity) =>
      activity.id === selectedActivityId &&
      activity.parent_id === null &&
      activity.is_active,
  );

  const selectedSubtype = activityTypes.find(
    (activity) =>
      activity.id === selectedSubtypeId &&
      activity.parent_id === selectedActivityId &&
      activity.is_active,
  );

  const selectedActivity =
    selectedSubtype ?? mainActivity;

  const isOtherActivity =
    mainActivity?.slug === 'other';

  const showDistanceField = mainActivity
    ? supportsActivityDistance(mainActivity.slug)
    : false;

const profileWeight =
  activityWeightQuery.data?.weight_kg ?? null;

const effectiveWeight = isEditMode
  ? editingActivity.weight_kg
  : profileWeight;

  const todayKey = formatLocalDate(new Date());

  // 7. Duration validation

  const durationMinutes = /^\d+$/.test(
    durationInput.trim(),
  )
    ? Number(durationInput.trim())
    : 0;

  const isDurationValid =
    Number.isSafeInteger(durationMinutes) &&
    durationMinutes >=
      ACTIVITY_FORM_LIMITS.minDurationMinutes &&
    durationMinutes <=
      ACTIVITY_FORM_LIMITS.maxDurationMinutes;

  const originalDurationMinutes = editingActivity
  ? Math.max(
      1,
      Math.round(
        editingActivity.duration_seconds / 60,
      ),
    )
  : null;

const effectiveDurationSeconds =
  editingActivity &&
  durationMinutes === originalDurationMinutes
    ? editingActivity.duration_seconds
    : durationMinutes * 60;

  // 8. Distance validation

  const parsedDistance = parseDecimal(distanceInput);

  const distanceIsEmpty =
    distanceInput.trim().length === 0;

  const isDistanceValid =
    !showDistanceField ||
    distanceIsEmpty ||
    (
      parsedDistance !== null &&
      parsedDistance >=
        ACTIVITY_FORM_LIMITS.minDistanceKm &&
      parsedDistance <=
        ACTIVITY_FORM_LIMITS.maxDistanceKm
    );

  // 9. Custom name validation

  const isCustomNameValid =
    !isOtherActivity ||
    (
      customName.trim().length > 0 &&
      customName.trim().length <=
        ACTIVITY_FORM_LIMITS.maxCustomNameLength
    );

  // 10. Weight validation

  const parsedWeight = parseDecimal(weightInput);

  const isWeightInputValid =
    parsedWeight !== null &&
    isValidActivityWeight(parsedWeight);

  // 11. Fixed MET detection

  const hasFixedMet =
    selectedActivity !== undefined &&
    selectedActivity.met_light !== null &&
    selectedActivity.met_light ===
      selectedActivity.met_moderate &&
    selectedActivity.met_moderate ===
      selectedActivity.met_vigorous;

  // 12. Live calorie calculation

const shouldRecalculateCalories =
  !editingActivity ||
  editingActivity.activity_type_id !==
    selectedActivity?.id ||
  editingActivity.intensity !== intensity ||
  editingActivity.duration_seconds !==
    effectiveDurationSeconds;

const caloriePreview =
  selectedActivity && isDurationValid
    ? editingActivity && !shouldRecalculateCalories
      ? {
          weightKg: editingActivity.weight_kg,
          metValue: editingActivity.met_value,
          caloriesBurned:
            editingActivity.calories_burned,
        }
      : calculateActivityCalories({
          activityType: selectedActivity,
          intensity,
          durationSeconds: effectiveDurationSeconds,
          weightKg: effectiveWeight,
        })
    : null;

  const calorieValue =
    caloriePreview?.caloriesBurned ?? null;

  const formattedCalories =
    calorieValue === null
      ? '—'
      : Math.round(calorieValue).toLocaleString(
          'tr-TR',
        );

  // 13. Form validation

  const isFormValid =
    Boolean(userId) &&
    Boolean(selectedActivity) &&
    isDurationValid &&
    isDistanceValid &&
    isCustomNameValid &&
    performedOn <= todayKey &&
    notes.length <=
      ACTIVITY_FORM_LIMITS.maxNotesLength &&
    !activityTypesQuery.isLoading &&
    !activityTypesQuery.isError &&
    (
  isEditMode ||
  (
    !activityWeightQuery.isLoading &&
    !activityWeightQuery.isError
  )
) &&
    !isEditingWeight &&
    !isSaving;

  // =========================================================
  // Form Handlers
  // =========================================================

  function resetForm() {
    setSelectedActivityId(null);
    setSelectedSubtypeId(null);
    setCustomName('');
    setPerformedOn(formatLocalDate(new Date()));

    setDurationInput(
      String(DEFAULT_ACTIVITY_DURATION_MINUTES),
    );

    setIntensity(DEFAULT_ACTIVITY_INTENSITY);

    setDistanceInput('');
    setNotes('');
    setWeightInput('');
    setIsEditingWeight(false);
    setIsCalendarOpen(false);
    setCalendarMonth(new Date());
  }

  function initializeForm() {
  resetForm();

  if (!editingActivity) {
    return;
  }

  const activityType =
    activityTypes.find(
      (activity) =>
        activity.id === editingActivity.activity_type_id,
    ) ?? editingActivity.activity_type;

  const parentActivityId =
    activityType?.parent_id ?? null;

  setSelectedActivityId(
    parentActivityId ??
      editingActivity.activity_type_id,
  );

  setSelectedSubtypeId(
    parentActivityId
      ? editingActivity.activity_type_id
      : null,
  );

  setCustomName(
    editingActivity.custom_name ?? '',
  );

  setPerformedOn(
    editingActivity.performed_on,
  );

  setDurationInput(
    String(
      Math.max(
        1,
        Math.round(
          editingActivity.duration_seconds / 60,
        ),
      ),
    ),
  );

  setIntensity(
    editingActivity.intensity,
  );

  setDistanceInput(
    editingActivity.distance_km !== null
      ? String(
          editingActivity.distance_km,
        ).replace('.', ',')
      : '',
  );

  setNotes(
    editingActivity.notes ?? '',
  );
}

  function handleClose() {
    if (isSaving || submittingRef.current) {
      return;
    }

    onClose();
  }

  function handleSelectActivity(activityId: string) {
    setSelectedActivityId(activityId);
    setSelectedSubtypeId(null);
    setCustomName('');
    setDistanceInput('');
  }

  // =========================================================
  // Calendar Handlers
  // =========================================================

  function handleOpenCalendar() {
    if (isSaving) {
      return;
    }

    if (isCalendarOpen) {
      setIsCalendarOpen(false);
      return;
    }

    const [year, month] = performedOn
      .split('-')
      .map(Number);

    setCalendarMonth(
      new Date(year, month - 1, 1),
    );

    setIsCalendarOpen(true);
  }

  function changeCalendarMonth(direction: number) {
    setCalendarMonth((previous) => {
      const nextMonth = new Date(
        previous.getFullYear(),
        previous.getMonth() + direction,
        1,
      );

      const now = new Date();

      const currentMonth = new Date(
        now.getFullYear(),
        now.getMonth(),
        1,
      );

      return nextMonth > currentMonth
        ? previous
        : nextMonth;
    });
  }

  function handleSelectDate(date: Date) {
    const dateKey = formatLocalDate(date);

    if (dateKey > todayKey || isSaving) {
      return;
    }

    setPerformedOn(dateKey);
    setIsCalendarOpen(false);
  }

  // =========================================================
  // Weight Handlers
  // =========================================================

  function handleEditWeight() {
    if (isSaving) {
      return;
    }

    setWeightInput(
      profileWeight !== null
        ? String(profileWeight).replace('.', ',')
        : '',
    );

    setIsEditingWeight(true);
  }

  async function handleSaveWeight() {
    if (
      !userId ||
      !isWeightInputValid ||
      parsedWeight === null ||
      submittingRef.current
    ) {
      return;
    }

    submittingRef.current = true;

    try {
      await updateWeightMutation.mutateAsync({
        userId,
        weightKg: parsedWeight,
      });

      setIsEditingWeight(false);
      setWeightInput('');
    } catch {
      Alert.alert(
        'Kayıt başarısız',
        'Kilo bilgisi güncellenemedi. Tekrar dene.',
      );
    } finally {
      submittingRef.current = false;
    }
  }

  // =========================================================
  // Save Activity
  // =========================================================

  async function handleSaveActivity() {
  if (
    !userId ||
    !selectedActivity ||
    !isFormValid ||
    submittingRef.current
  ) {
    return;
  }

  // Prevent editing automatic activity records.

  if (
    editingActivity &&
    editingActivity.source !== 'manual'
  ) {
    Alert.alert(
      'İşlem yapılamadı',
      'Otomatik aktivite kayıtları bu alandan düzenlenemez.',
    );

    return;
  }

  submittingRef.current = true;
  setIsSubmitting(true);

  try {
    // Prepare shared activity input.

    const activityInput = {
      userId,

      activityTypeId: selectedActivity.id,

      customName: isOtherActivity
        ? customName.trim()
        : null,

      intensity,

      durationSeconds: effectiveDurationSeconds,

      performedOn,

      distanceKm:
        showDistanceField && !distanceIsEmpty
          ? parsedDistance
          : null,

      notes: notes.trim() || null,
    };

    // Update or create an activity.

    if (editingActivity) {
      await updateActivityMutation.mutateAsync({
        ...activityInput,
        logId: editingActivity.id,
      });
    } else {
      await addActivityMutation.mutateAsync(
        activityInput,
      );
    }

    // Close and reset the form.

    resetForm();
    onClose();

    // Display success feedback.

    Alert.alert(
      isEditMode
        ? 'Aktivite güncellendi'
        : 'Aktivite kaydedildi',

      isEditMode
        ? 'Aktivite bilgilerin başarıyla güncellendi.'
        : ACTIVITY_MESSAGES.saveSuccess,
    );
  } catch {
    Alert.alert(
      isEditMode
        ? 'Güncelleme başarısız'
        : 'Kayıt başarısız',

      isEditMode
        ? 'Aktiviten güncellenemedi. Tekrar dene.'
        : 'Aktiviten kaydedilemedi. Tekrar dene.',
    );
  } finally {
    submittingRef.current = false;
    setIsSubmitting(false);
  }
}
  // =========================================================
  // Calendar Data
  // =========================================================

  const calendarDays = getCalendarDays(
    calendarMonth,
  );

  const currentMonth = new Date();

  const isCurrentMonth =
    calendarMonth.getFullYear() ===
      currentMonth.getFullYear() &&
    calendarMonth.getMonth() ===
      currentMonth.getMonth();

  // =========================================================
  // Render
  // =========================================================

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
      onShow={initializeForm}
    >
      <KeyboardAvoidingView
        behavior={
          Platform.OS === 'ios'
            ? 'padding'
            : undefined
        }
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: colors.overlay,
        }}
      >
        <View
          className="rounded-t-3xl bg-background"
          style={{
            maxHeight: '94%',
            paddingBottom: Math.max(insets.bottom, 16),
          }}
        >
          {/* Modal handle */}

          <View className="items-center pt-sm">
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 9999,
                backgroundColor: colors.borderStrong,
              }}
            />
          </View>

          {/* Modal header */}

          <View className="flex-row items-center justify-between px-lg pb-md pt-md">
            <View className="flex-1 pr-sm">
              <Typography variant="h2">
  {isEditMode
    ? 'Aktiviteyi Düzenle'
    : 'Aktivite Ekle'}
</Typography>

              <Typography
                variant="caption"
                tone="muted"
                className="mt-xs"
              >
                {isEditMode
  ? 'Aktivite bilgilerini güncelle.'
  : 'Bugünkü hareketini kaydet.'}

              </Typography>
            </View>

            <Pressable
              onPress={handleClose}
              disabled={isSaving}
              accessibilityRole="button"
              accessibilityLabel="Aktivite formunu kapat"
              className="h-11 w-11 items-center justify-center rounded-full bg-surface"
            >
              <Ionicons
                name="close"
                size={23}
                color={colors.text}
              />
            </Pressable>
          </View>

          {/* Form content */}

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="px-md pb-lg"
          >
            {/* Activity catalog */}

            {activityTypesQuery.isLoading ? (
              <View className="items-center py-xl">
                <ActivityIndicator
                  color={colors.primary}
                />

                <Typography
                  variant="bodySmall"
                  tone="muted"
                  className="mt-md"
                >
                  Aktivite türleri yükleniyor...
                </Typography>
              </View>
            ) : activityTypesQuery.isError ? (
              <Card padding="md" variant="outlined">
                <Typography
                  variant="bodySmall"
                  tone="danger"
                  className="text-center"
                >
                  Aktivite türleri yüklenemedi.
                </Typography>

                <Button
                  label="Tekrar Dene"
                  variant="outline"
                  fullWidth
                  className="mt-md"
                  onPress={() => {
                    void activityTypesQuery.refetch();
                  }}
                />
              </Card>
            ) : (
              <ActivityTypeSelector
                activityTypes={activityTypes}
                selectedActivityId={
                  selectedActivityId
                }
                selectedSubtypeId={
                  selectedSubtypeId
                }
                onSelectActivity={
                  handleSelectActivity
                }
                onSelectSubtype={
                  setSelectedSubtypeId
                }
                disabled={isSaving}
              />
            )}

            {/* Custom activity name */}

            {isOtherActivity && (
              <View className="mt-lg">
                <Typography variant="h3">
                  Aktivite Adı
                </Typography>

                <TextInput
                  value={customName}
                  onChangeText={setCustomName}
                  editable={!isSaving}
                  maxLength={
                    ACTIVITY_FORM_LIMITS.maxCustomNameLength
                  }
                  placeholder="Örn. Bahçe işleri"
                  placeholderTextColor={
                    colors.textSubtle
                  }
                  accessibilityLabel="Aktivite adı"
                  className="mt-md min-h-12 rounded-xl border bg-surface px-md"
                  style={{
                    borderColor: colors.border,
                    color: colors.text,
                    fontFamily: 'Manrope_500Medium',
                    fontSize: 14,
                  }}
                />
              </View>
            )}

            {/* Activity date */}

            <View className="mt-lg">
              <Typography variant="h3">
                Tarih
              </Typography>

              <Pressable
                onPress={handleOpenCalendar}
                disabled={isSaving}
                accessibilityRole="button"
                accessibilityLabel="Aktivite tarihi seç"
                accessibilityState={{
                  expanded: isCalendarOpen,
                }}
                className="mt-md flex-row items-center gap-md rounded-xl border bg-surface p-md"
                style={{
                  borderColor: colors.border,
                }}
              >
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-soft">
                  <Ionicons
                    name="calendar-outline"
                    size={22}
                    color={colors.primary}
                  />
                </View>

                <View className="flex-1">
                  <Typography variant="label">
                    {performedOn === todayKey
                      ? 'Bugün'
                      : formatDisplayDate(
                          performedOn,
                        )}
                  </Typography>

                  {performedOn === todayKey && (
                    <Typography
                      variant="caption"
                      tone="muted"
                      className="mt-xs"
                    >
                      {formatDisplayDate(
                        performedOn,
                      )}
                    </Typography>
                  )}
                </View>

                <Ionicons
                  name={
                    isCalendarOpen
                      ? 'chevron-up'
                      : 'chevron-down'
                  }
                  size={20}
                  color={colors.textMuted}
                />
              </Pressable>

              {/* Inline calendar */}

              {isCalendarOpen && (
                <Card
                  padding="md"
                  variant="outlined"
                  className="mt-sm"
                >
                  <View className="mb-md flex-row items-center justify-between">
                    <Pressable
                      onPress={() =>
                        changeCalendarMonth(-1)
                      }
                      accessibilityRole="button"
                      accessibilityLabel="Önceki ay"
                      className="h-10 w-10 items-center justify-center rounded-full bg-surface-muted"
                    >
                      <Ionicons
                        name="chevron-back"
                        size={20}
                        color={colors.text}
                      />
                    </Pressable>

                    <Typography variant="label">
                      {
                        MONTHS[
                          calendarMonth.getMonth()
                        ]
                      }{' '}
                      {calendarMonth.getFullYear()}
                    </Typography>

                    <Pressable
                      onPress={() =>
                        changeCalendarMonth(1)
                      }
                      disabled={isCurrentMonth}
                      accessibilityRole="button"
                      accessibilityLabel="Sonraki ay"
                      accessibilityState={{
                        disabled: isCurrentMonth,
                      }}
                      className="h-10 w-10 items-center justify-center rounded-full bg-surface-muted"
                    >
                      <Ionicons
                        name="chevron-forward"
                        size={20}
                        color={
                          isCurrentMonth
                            ? colors.borderStrong
                            : colors.text
                        }
                      />
                    </Pressable>
                  </View>

                  <View className="mb-sm flex-row">
                    {WEEKDAYS.map((day) => (
                      <View
                        key={day}
                        className="flex-1 items-center"
                      >
                        <Typography
                          variant="caption"
                          tone="muted"
                        >
                          {day}
                        </Typography>
                      </View>
                    ))}
                  </View>

                  <View className="flex-row flex-wrap">
                    {calendarDays.map(
                      (date, index) => {
                        if (!date) {
                          return (
                            <View
                              key={`empty-${index}`}
                              style={{
                                width: '14.2857%',
                                height: 42,
                              }}
                            />
                          );
                        }

                        const dateKey =
                          formatLocalDate(date);

                        const selected =
                          dateKey === performedOn;

                        const isFuture =
                          dateKey > todayKey;

                        return (
                          <View
                            key={dateKey}
                            style={{
                              width: '14.2857%',
                              padding: 2,
                            }}
                          >
                            <Pressable
                              onPress={() =>
                                handleSelectDate(
                                  date,
                                )
                              }
                              disabled={isFuture}
                              accessibilityRole="button"
                              accessibilityLabel={
                                formatDisplayDate(
                                  dateKey,
                                )
                              }
                              accessibilityState={{
                                selected,
                                disabled: isFuture,
                              }}
                              style={{
                                height: 38,
                                borderRadius: 12,
                                alignItems: 'center',
                                justifyContent:
                                  'center',
                                backgroundColor:
                                  selected
                                    ? colors.primary
                                    : dateKey ===
                                        todayKey
                                      ? colors.primarySoft
                                      : 'transparent',
                                opacity: isFuture
                                  ? 0.3
                                  : 1,
                              }}
                            >
                              <Typography
                                variant="bodySmall"
                                style={{
                                  color: selected
                                    ? colors.surface
                                    : colors.text,
                                }}
                              >
                                {date.getDate()}
                              </Typography>
                            </Pressable>
                          </View>
                        );
                      },
                    )}
                  </View>
                </Card>
              )}
            </View>

            {/* Activity duration */}

            <View className="mt-lg">
              <View className="flex-row items-center justify-between">
                <Typography variant="h3">
                  Süre
                </Typography>

                <Typography
                  variant="caption"
                  tone="muted"
                >
                  Dakika
                </Typography>
              </View>

              <View
  className="mt-md"
  style={{
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: '2%',
    rowGap: 10,
  }}
>
                {ACTIVITY_DURATION_OPTIONS.map(
                  (minutes) => {
                    const selected =
                      durationMinutes === minutes;

                    return (
                      <Pressable
                        key={minutes}
                        onPress={() =>
                          setDurationInput(
                            String(minutes),
                          )
                        }
                        disabled={isSaving}
                        accessibilityRole="button"
                        accessibilityLabel={`${minutes} dakika`}
                        accessibilityState={{
                          selected,
                        }}
                        style={{
  width: '23.5%',
  minHeight: 46,
  paddingHorizontal: 4,
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 9999,
  borderWidth: 1,
  flexShrink: 0,
  backgroundColor: selected
    ? colors.primarySoft
    : colors.surface,
  borderColor: selected
    ? colors.primary
    : colors.border,
  opacity: isSaving ? 0.5 : 1,
}}
                      >
                        <Typography
  variant="bodySmall"
  numberOfLines={1}
  adjustsFontSizeToFit
  minimumFontScale={0.8}
  style={{
    width: '100%',
    textAlign: 'center',
    color: selected
      ? colors.primary
      : colors.text,
    fontFamily: selected
      ? 'Manrope_700Bold'
      : 'Manrope_500Medium',
  }}
>
  {`${minutes} dk`}
</Typography>
                      </Pressable>
                    );
                  },
                )}
              </View>

              <View className="mt-md min-h-12 flex-row items-center rounded-xl border bg-surface px-md">
                <Ionicons
                  name="time-outline"
                  size={21}
                  color={colors.primary}
                />

                <TextInput
                  value={durationInput}
                  onChangeText={setDurationInput}
                  editable={!isSaving}
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="Süre gir"
                  placeholderTextColor={
                    colors.textSubtle
                  }
                  accessibilityLabel="Aktivite süresi"
                  style={{
                    flex: 1,
                    marginLeft: 12,
                    color: colors.text,
                    fontFamily: 'Manrope_600SemiBold',
                    fontSize: 16,
                  }}
                />

                <Typography
                  variant="bodySmall"
                  tone="muted"
                >
                  dk
                </Typography>
              </View>

              {!isDurationValid && (
                <Typography
                  variant="caption"
                  tone="danger"
                  className="mt-sm"
                >
                  Süre 1–1440 dakika arasında
                  olmalıdır.
                </Typography>
              )}
            </View>

            {/* Activity intensity */}

            <View className="mt-lg">
              <Typography variant="h3">
                Yoğunluk
              </Typography>

              <Typography
                variant="caption"
                tone="muted"
                className="mt-xs"
              >
                Aktivitenin efor düzeyini seç.
              </Typography>

              <View className="mt-md flex-row gap-sm">
                {ACTIVITY_INTENSITY_OPTIONS.map(
                  (option) => {
                    const selected =
                      intensity === option.value;

                    return (
                      <Pressable
                        key={option.value}
                        onPress={() =>
                          setIntensity(option.value)
                        }
                        disabled={isSaving}
                        accessibilityRole="button"
                        accessibilityState={{
                          selected,
                        }}
                        className="min-h-12 flex-1 items-center justify-center rounded-full border"
                        style={{
                          borderColor: selected
                            ? colors.primary
                            : colors.border,
                          backgroundColor: selected
                            ? colors.primary
                            : colors.surface,
                        }}
                      >
                        <Typography
                          variant="label"
                          style={{
                            color: selected
                              ? colors.surface
                              : colors.text,
                          }}
                        >
                          {option.label}
                        </Typography>
                      </Pressable>
                    );
                  },
                )}
              </View>

              <Typography
                variant="caption"
                tone="muted"
                className="mt-sm"
              >
                {
                  ACTIVITY_INTENSITY_OPTIONS.find(
                    (option) =>
                      option.value === intensity,
                  )?.description
                }
              </Typography>

              {hasFixedMet && (
                <View className="mt-sm flex-row items-start gap-xs">
                  <Ionicons
                    name="information-circle-outline"
                    size={17}
                    color={colors.primary}
                  />

                  <Typography
                    variant="caption"
                    tone="muted"
                    className="flex-1"
                  >
                    {ACTIVITY_MESSAGES.fixedMet}
                  </Typography>
                </View>
              )}
            </View>

            {/* Optional distance */}

            {showDistanceField && (
              <View className="mt-lg">
                <Typography variant="h3">
                  Mesafe
                </Typography>

                <Typography
                  variant="caption"
                  tone="muted"
                  className="mt-xs"
                >
                  İsteğe bağlı
                </Typography>

                <View className="mt-md min-h-12 flex-row items-center rounded-xl border bg-surface px-md">
                  <Ionicons
                    name="navigate-outline"
                    size={21}
                    color={colors.primary}
                  />

                  <TextInput
                    value={distanceInput}
                    onChangeText={
                      setDistanceInput
                    }
                    editable={!isSaving}
                    keyboardType="decimal-pad"
                    placeholder="Örn. 3,5"
                    placeholderTextColor={
                      colors.textSubtle
                    }
                    maxLength={9}
                    accessibilityLabel="Aktivite mesafesi"
                    style={{
                      flex: 1,
                      marginLeft: 12,
                      color: colors.text,
                      fontFamily: 'Manrope_500Medium',
                      fontSize: 14,
                    }}
                  />

                  <Typography
                    variant="bodySmall"
                    tone="muted"
                  >
                    km
                  </Typography>
                </View>

                {!isDistanceValid && (
                  <Typography
                    variant="caption"
                    tone="danger"
                    className="mt-sm"
                  >
                    Geçerli bir mesafe gir.
                  </Typography>
                )}
              </View>
            )}

            {/* Body weight */}

            <Card
              padding="md"
              variant="outlined"
              className="mt-lg"
            >
              <View className="flex-row items-center gap-sm">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-soft">
                  <Ionicons
                    name="scale-outline"
                    size={23}
                    color={colors.primary}
                  />
                </View>

                <View className="flex-1">
                  <Typography variant="label">
  {isEditMode
    ? 'Kayıt Anındaki Vücut Ağırlığı'
    : 'Vücut Ağırlığı'}
</Typography>

                  <Typography
                    variant="bodySmall"
                    tone="muted"
                    className="mt-xs"
                  >
                    {isEditMode
  ? effectiveWeight === null
    ? 'Kayıt sırasında ağırlık belirtilmemiş'
    : `${effectiveWeight.toLocaleString('tr-TR')} kg`
  : activityWeightQuery.isLoading
    ? 'Yükleniyor...'
    : activityWeightQuery.isError
      ? 'Bilgi alınamadı'
      : profileWeight === null
        ? 'Henüz eklenmedi'
        : `${profileWeight.toLocaleString('tr-TR')} kg`}
                  </Typography>
                </View>

                {!isEditMode &&
  !isEditingWeight &&
  !activityWeightQuery.isLoading &&
  !activityWeightQuery.isError && (
                    <Pressable
                      onPress={handleEditWeight}
                      disabled={isSaving}
                      accessibilityRole="button"
                      accessibilityLabel="Kilo bilgisini düzenle"
                      className="min-h-11 flex-row items-center gap-xs"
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
                        {profileWeight === null
                          ? 'Ekle'
                          : 'Düzenle'}
                      </Typography>
                    </Pressable>
                  )}
              </View>

              {!isEditMode && activityWeightQuery.isError && (
                <Button
                  label="Tekrar Dene"
                  variant="outline"
                  size="sm"
                  fullWidth
                  className="mt-md"
                  onPress={() => {
                    void activityWeightQuery.refetch();
                  }}
                />
              )}

              {!isEditMode && isEditingWeight && (
                <View className="mt-md">
                  <View className="min-h-12 flex-row items-center rounded-xl border bg-background px-md">
                    <TextInput
                      value={weightInput}
                      onChangeText={setWeightInput}
                      editable={!isSaving}
                      keyboardType="decimal-pad"
                      maxLength={6}
                      placeholder="Örn. 65,5"
                      placeholderTextColor={
                        colors.textSubtle
                      }
                      accessibilityLabel="Vücut ağırlığı"
                      style={{
                        flex: 1,
                        color: colors.text,
                        fontFamily:
                          'Manrope_500Medium',
                        fontSize: 14,
                      }}
                    />

                    <Typography
                      variant="bodySmall"
                      tone="muted"
                    >
                      kg
                    </Typography>
                  </View>

                  <Typography
                    variant="caption"
                    tone="muted"
                    className="mt-sm"
                  >
                    Kilo bilgisi profiline kaydedilir
                    ve yeni kalori hesaplamalarında
                    kullanılır.
                  </Typography>

                  <View className="mt-md flex-row gap-sm">
                    <Button
                      label="Vazgeç"
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      disabled={isSaving}
                      onPress={() => {
                        setIsEditingWeight(false);
                        setWeightInput('');
                      }}
                    />

                    <Button
                      label="Kaydet"
                      size="sm"
                      className="flex-1"
                      loading={
                        updateWeightMutation.isPending
                      }
                      disabled={
                        !isWeightInputValid ||
                        isSaving
                      }
                      onPress={() => {
                        void handleSaveWeight();
                      }}
                    />
                  </View>
                </View>
              )}

              {!isEditMode &&
  profileWeight === null &&
  !isEditingWeight &&
  !activityWeightQuery.isLoading &&
  !activityWeightQuery.isError && (
    <Typography
      variant="caption"
      tone="muted"
      className="mt-md"
    >
      {ACTIVITY_MESSAGES.missingWeight}
    </Typography>
  )}

{isEditMode && (
  <View className="mt-md flex-row items-start gap-xs">
    <Ionicons
      name="lock-closed-outline"
      size={16}
      color={colors.textMuted}
    />

    <Typography
      variant="caption"
      tone="muted"
      className="flex-1"
    >
      Aktivitenin kayıt anındaki ağırlık bilgisi
      korunur. Profil ağırlığındaki değişiklikler
      bu kaydı etkilemez.
    </Typography>
  </View>
)}
            </Card>

            {/* Calorie preview */}

            <View
              className="mt-lg rounded-xl p-md"
              style={{
                backgroundColor:
                  colors.primarySoft,
              }}
            >
              <View className="flex-row items-center gap-md">
                <View
                  className="h-12 w-12 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: colors.surface,
                  }}
                >
                  <Ionicons
                    name="flame-outline"
                    size={27}
                    color={colors.primary}
                  />
                </View>

                <View className="flex-1">
                  <Typography variant="label">
                    Tahmini Yakılan Kalori
                  </Typography>

                  <Typography
                    variant="h1"
                    tone="primary"
                    className="mt-xs"
                  >
                    {formattedCalories}
                    {calorieValue !== null
                      ? ' kcal'
                      : ''}
                  </Typography>
                </View>
              </View>

              <Typography
                variant="caption"
                tone="muted"
                className="mt-md"
              >
                {!selectedActivity
  ? 'Kalori tahmini için aktivite türünü seç.'
  : !isDurationValid
    ? 'Geçerli bir süre gir.'
    : caloriePreview?.metValue === null
      ? ACTIVITY_MESSAGES.missingMet
      : isEditMode
        ? !shouldRecalculateCalories
          ? 'Aktivitenin mevcut kalori bilgisi korunur.'
          : 'Kalori tahmini kayıt anındaki ağırlık bilgisine göre yeniden hesaplanır.'
        : activityWeightQuery.isLoading
          ? 'Kilo bilgisi yükleniyor...'
          : activityWeightQuery.isError
            ? 'Kilo bilgisi alınamadı.'
            : profileWeight === null
              ? ACTIVITY_MESSAGES.missingWeight
              : ACTIVITY_MESSAGES.calorieDisclaimer}
              </Typography>
            </View>

            {/* Optional notes */}

            <View className="mt-lg">
              <Typography variant="h3">
                Not
              </Typography>

              <Typography
                variant="caption"
                tone="muted"
                className="mt-xs"
              >
                İsteğe bağlı
              </Typography>

              <TextInput
                value={notes}
                onChangeText={setNotes}
                editable={!isSaving}
                multiline
                maxLength={
                  ACTIVITY_FORM_LIMITS.maxNotesLength
                }
                placeholder="Aktiviten nasıl geçti?"
                placeholderTextColor={
                  colors.textSubtle
                }
                accessibilityLabel="Aktivite notu"
                className="mt-md rounded-xl border bg-surface p-md"
                style={{
                  minHeight: 100,
                  borderColor: colors.border,
                  textAlignVertical: 'top',
                  color: colors.text,
                  fontFamily: 'Manrope_400Regular',
                  fontSize: 14,
                }}
              />

              <Typography
                variant="caption"
                tone="subtle"
                className="mt-xs text-right"
              >
                {notes.length}/
                {ACTIVITY_FORM_LIMITS.maxNotesLength}
              </Typography>
            </View>
          </ScrollView>

          {/* Fixed footer */}

          <View className="gap-sm border-t border-border bg-background px-md pt-md">
            <Button
  label={
    isEditMode
      ? 'Değişiklikleri Kaydet'
      : 'Aktiviteyi Kaydet'
  }
  fullWidth
  size="lg"
  loading={
    isSubmitting ||
    addActivityMutation.isPending ||
    updateActivityMutation.isPending
  }
  disabled={!isFormValid}
  onPress={() => {
    void handleSaveActivity();
  }}
/>

            <Button
              label="Vazgeç"
              variant="ghost"
              fullWidth
              disabled={isSaving}
              onPress={handleClose}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}