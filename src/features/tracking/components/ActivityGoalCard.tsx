import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';

import {
    Alert,
    Pressable,
    TextInput,
    View,
} from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';

import {
    useActivityGoalQuery,
    useSaveActivityGoalMutation,
} from '../queries/activity-goal-queries';

import {
    ACTIVITY_GOAL_PRESETS,
    MAX_ACTIVITY_GOAL_MINUTES,
    MIN_ACTIVITY_GOAL_MINUTES,
} from '../types/activity-goal';

import {
    isValidActivityGoal,
    resolveActivityGoalMinutes,
} from '../utils/activity-goal';

import { useAuth } from '@/providers/auth-provider';
import { useTheme } from '@/providers/theme-provider';

// =========================================================
// Activity Goal Card
// =========================================================

export function ActivityGoalCard() {
  const { colors } = useTheme();

  const { user } = useAuth();
  const userId = user?.id;

  const goalQuery =
    useActivityGoalQuery(userId);

  const saveGoalMutation =
    useSaveActivityGoalMutation();

  const [isEditing, setIsEditing] =
    useState(false);

  const [goalInput, setGoalInput] =
    useState('');

  const [isSaving, setIsSaving] =
    useState(false);

  const savingRef = useRef(false);

  const dailyGoal = resolveActivityGoalMinutes(
    goalQuery.data?.daily_goal_minutes,
  );

  const parsedGoal = /^\d+$/.test(
    goalInput.trim(),
  )
    ? Number(goalInput.trim())
    : NaN;

  const isGoalValid =
    isValidActivityGoal(parsedGoal);

  const isBusy =
    isSaving || saveGoalMutation.isPending;

  const canEdit = Boolean(
    userId &&
      goalQuery.isSuccess &&
      !goalQuery.isError &&
      !isBusy,
  );

  const canSave =
    canEdit &&
    isGoalValid &&
    parsedGoal !== dailyGoal;

  // =======================================================
  // Editing Actions
  // =======================================================

  const handleStartEditing = () => {
    if (!canEdit) {
      return;
    }

    setGoalInput(String(dailyGoal));

    setIsEditing(true);
  };

  const handleCancelEditing = () => {
    if (savingRef.current || isBusy) {
      return;
    }

    setIsEditing(false);

    setGoalInput('');
  };

  const handleSaveGoal = async () => {
    if (
      savingRef.current ||
      isBusy ||
      !userId ||
      !goalQuery.isSuccess ||
      goalQuery.isError
    ) {
      return;
    }

    if (!isValidActivityGoal(parsedGoal)) {
      Alert.alert(
        'Geçersiz hedef',
        `Günlük hedef ${MIN_ACTIVITY_GOAL_MINUTES} ile ${MAX_ACTIVITY_GOAL_MINUTES} dakika arasında olmalıdır.`,
      );

      return;
    }

    if (parsedGoal === dailyGoal) {
      setIsEditing(false);
      setGoalInput('');
      return;
    }

    savingRef.current = true;
    setIsSaving(true);

    try {
      await saveGoalMutation.mutateAsync({
        userId,
        dailyGoalMinutes: parsedGoal,
      });

      setIsEditing(false);

      setGoalInput('');
    } catch {
      Alert.alert(
        'Kayıt başarısız',
        'Aktivite hedefin kaydedilemedi. Lütfen tekrar dene.',
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  // =======================================================
  // Render
  // =======================================================

  return (
    <Card
      padding="md"
      variant="outlined"
      className="mb-lg"
    >
      {/* Header */}

      <View className="flex-row items-center justify-between">

        <View className="flex-1">

          <Typography variant="h3">
            Günlük Egzersiz Hedefim
          </Typography>

          <Typography
            variant="bodySmall"
            tone="muted"
            className="mt-xs"
          >
            {!userId
              ? 'Oturum açman gerekiyor.'
              : goalQuery.isPending
                ? 'Hedef yükleniyor...'
                : goalQuery.isError
                  ? 'Hedef yüklenemedi.'
                  : `${dailyGoal} dakika / gün`}
          </Typography>

        </View>

        {goalQuery.isError ? (
          <Pressable
            onPress={() => {
              void goalQuery.refetch();
            }}
            disabled={
              !userId ||
              goalQuery.isFetching
            }
            accessibilityRole="button"
            accessibilityLabel="Hedefi yeniden yükle"
            className="px-sm py-sm"
          >
            <Ionicons
              name="refresh-outline"
              size={22}
              color={colors.primary}
            />
          </Pressable>
        ) : (
          <Pressable
            onPress={
              isEditing
                ? handleCancelEditing
                : handleStartEditing
            }
            disabled={
              isEditing
                ? isBusy
                : !canEdit
            }
            accessibilityRole="button"
            accessibilityLabel={
              isEditing
                ? 'Hedef düzenlemeyi iptal et'
                : 'Egzersiz hedefini düzenle'
            }
            className="flex-row items-center gap-xs rounded-lg px-sm py-sm"
            style={{
              opacity: isBusy ? 0.5 : 1,
            }}
          >
            <Ionicons
              name={
                isEditing
                  ? 'close-outline'
                  : 'create-outline'
              }
              size={20}
              color={colors.primary}
            />

            <Typography
              variant="caption"
              tone="primary"
            >
              {isEditing
                ? 'İptal'
                : 'Düzenle'}
            </Typography>

          </Pressable>
        )}

      </View>

      {/* Editing Section */}

      {isEditing && (
        <View className="mt-lg">

          <Typography
            variant="label"
            className="mb-sm"
          >
            Hazır hedefler
          </Typography>

          <View className="flex-row flex-wrap justify-between">

            {ACTIVITY_GOAL_PRESETS.map(
              (minutes) => {
                const isSelected =
                  parsedGoal === minutes;

                return (
                  <Pressable
                    key={minutes}
                    disabled={isBusy}
                    onPress={() => {
                      setGoalInput(
                        String(minutes),
                      );
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${minutes} dakika hedef`}
                    accessibilityState={{
                      selected: isSelected,
                      disabled: isBusy,
                    }}
                    className="mb-sm min-h-12 items-center justify-center rounded-xl border"
                    style={{
                      width: '31%',
                      borderColor: isSelected
                        ? colors.primary
                        : colors.border,
                      backgroundColor: isSelected
                        ? colors.primary
                        : colors.background,
                      opacity: isBusy ? 0.5 : 1,
                    }}
                  >
                    <Typography
                      variant="label"
                      style={{
                        color: isSelected
                          ? '#FFFFFF'
                          : colors.text,
                      }}
                    >
                      {minutes} dk
                    </Typography>
                  </Pressable>
                );
              },
            )}

          </View>

          {/* Custom Goal */}

          <Typography
            variant="label"
            className="mb-sm mt-md"
          >
            Özel hedef belirle
          </Typography>

          <View
            className="min-h-12 flex-row items-center rounded-xl border px-md"
            style={{
              borderColor: colors.border,
              backgroundColor: colors.background,
            }}
          >
            <TextInput
              value={goalInput}
              onChangeText={setGoalInput}
              editable={!isBusy}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="Örn. 45"
              placeholderTextColor={
                colors.textMuted
              }
              accessibilityLabel="Günlük egzersiz hedefi"
              style={{
                flex: 1,
                minWidth: 0,
                color: colors.text,
                fontFamily: 'Manrope_500Medium',
                fontSize: 14,
              }}
            />

            <Typography
              variant="caption"
              tone="muted"
            >
              dakika
            </Typography>

          </View>

          <Typography
            variant="caption"
            tone="muted"
            className="mt-sm"
          >
            Günlük hedefini {MIN_ACTIVITY_GOAL_MINUTES}–
            {MAX_ACTIVITY_GOAL_MINUTES} dakika arasında
            belirleyebilirsin.
          </Typography>

          {goalInput.length > 0 &&
            !isGoalValid && (
              <Typography
                variant="caption"
                className="mt-xs"
                style={{
                  color: '#C57575',
                }}
              >
                Geçerli bir hedef değeri gir.
              </Typography>
            )}

          {/* Save Button */}

          <Pressable
            onPress={() => {
              void handleSaveGoal();
            }}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityLabel="Egzersiz hedefini kaydet"
            accessibilityState={{
              disabled: !canSave,
              busy: isBusy,
            }}
            className="mt-lg min-h-12 items-center justify-center rounded-xl"
            style={{
              backgroundColor: canSave
                ? colors.primary
                : colors.surfaceMuted,
            }}
          >
            <Typography
              variant="label"
              style={{
                color: canSave
                  ? '#FFFFFF'
                  : colors.textMuted,
              }}
            >
              {isBusy
                ? 'Kaydediliyor...'
                : 'Hedefimi Kaydet'}
            </Typography>

          </Pressable>

        </View>
      )}

    </Card>
  );
}