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
  ACTIVITY_FORM_LIMITS,
  ACTIVITY_MESSAGES,
} from '../constants/activity';

import {
  useActivityLogsQuery,
  useDeleteActivityLogMutation,
  useUpdateActivityNotesMutation,
} from '../queries/activity-queries';

import type { ActivityLogWithType } from '../types/activity';

import { ActivityLogCard } from './ActivityLogCard';
import { AddActivityModal } from './AddActivityModal';

// =========================================================
// Activity History
// =========================================================

type ActivityHistoryProps = {
  selectedDate: string;
};

// =========================================================
// Main Component
// =========================================================

export function ActivityHistory({
  selectedDate,
}: ActivityHistoryProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const userId = user?.id;

  // 1. Queries and mutations

  const activityLogsQuery = useActivityLogsQuery(
    userId,
    selectedDate,
    selectedDate,
  );

  const deleteActivityMutation =
    useDeleteActivityLogMutation();

  const updateNotesMutation =
    useUpdateActivityNotesMutation();

  const activityLogs = activityLogsQuery.data ?? [];

  // 2. Editing states

  const [editingLog, setEditingLog] =
    useState<ActivityLogWithType | null>(null);

  const [editingActivity, setEditingActivity] =
    useState<ActivityLogWithType | null>(null);

  const [notesInput, setNotesInput] = useState('');

  const [isProcessing, setIsProcessing] =
    useState(false);

  const processingRef = useRef(false);

  const isBusy =
    isProcessing ||
    deleteActivityMutation.isPending ||
    updateNotesMutation.isPending;

  // =========================================================
  // Activity Helpers
  // =========================================================

  function getActivityName(log: ActivityLogWithType) {
    return (
      log.custom_name?.trim() ||
      log.activity_type?.name ||
      'Aktivite'
    );
  }
// =========================================================
// Manual Activity Editing
// =========================================================

function handleOpenActivityEdit(
  log: ActivityLogWithType,
) {
  if (
    !userId ||
    isBusy ||
    processingRef.current ||
    log.user_id !== userId ||
    log.source !== 'manual' ||
    editingLog !== null ||
    editingActivity !== null
  ) {
    return;
  }

  setEditingActivity(log);
}

function handleCloseActivityEdit() {
  setEditingActivity(null);
}
  // =========================================================
  // Notes Editing
  // =========================================================

  function handleOpenNotes(log: ActivityLogWithType) {
    if (
      !userId ||
      isBusy ||
      processingRef.current ||
      log.user_id !== userId
    ) {
      return;
    }

    setEditingLog(log);
    setNotesInput(log.notes ?? '');
  }

  function handleCloseNotes() {
    if (isBusy || processingRef.current) {
      return;
    }

    setEditingLog(null);
    setNotesInput('');
  }

  async function handleSaveNotes() {
    if (
      !userId ||
      !editingLog ||
      editingLog.user_id !== userId ||
      processingRef.current ||
      notesInput.length >
        ACTIVITY_FORM_LIMITS.maxNotesLength
    ) {
      return;
    }

    processingRef.current = true;
    setIsProcessing(true);

    try {
      await updateNotesMutation.mutateAsync({
        userId,
        logId: editingLog.id,
        notes: notesInput.trim() || null,
      });

      setEditingLog(null);
      setNotesInput('');

      Alert.alert(
        'Not güncellendi',
        ACTIVITY_MESSAGES.updateSuccess,
      );
    } catch {
      Alert.alert(
        'Güncelleme başarısız',
        'Aktivite notu güncellenemedi. Tekrar dene.',
      );
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  }

  // =========================================================
  // Delete Activity
  // =========================================================

  async function deleteActivity(
    log: ActivityLogWithType,
  ) {
    if (
      !userId ||
      log.user_id !== userId ||
      processingRef.current
    ) {
      return;
    }

    processingRef.current = true;
    setIsProcessing(true);

    try {
      await deleteActivityMutation.mutateAsync({
        userId,
        logId: log.id,
      });
    } catch {
      Alert.alert(
        'Silme başarısız',
        'Aktivite kaydı silinemedi. Tekrar dene.',
      );
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  }

  function handleDeleteActivity(
    log: ActivityLogWithType,
  ) {
    if (
      !userId ||
      log.user_id !== userId ||
      isBusy ||
      processingRef.current
    ) {
      return;
    }

    const activityName = getActivityName(log);

    Alert.alert(
      'Aktivite Kaydını Sil',
      log.source === 'automatic'
        ? `${activityName} kaydını silmek istiyor musun? Bu işlem aktivite istatistiklerini etkiler ancak program ilerlemeni silmez.`
        : `${activityName} kaydını silmek istiyor musun? Bu işlem geri alınamaz.`,
      [
        {
          text: 'Vazgeç',
          style: 'cancel',
        },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => {
            void deleteActivity(log);
          },
        },
      ],
    );
  }

  // =========================================================
  // Render
  // =========================================================

  return (
    <View className="mt-lg">
      {/* Section header */}

      <View className="mb-md flex-row items-center justify-between">
        <View className="flex-1 pr-sm">
          <Typography variant="h2">
            Aktivite Geçmişim
          </Typography>

          <Typography
            variant="caption"
            tone="muted"
            className="mt-xs"
          >
            Seçilen günün aktivite kayıtları
          </Typography>
        </View>

        <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-soft">
          <Ionicons
            name="time-outline"
            size={23}
            color={colors.primary}
          />
        </View>
      </View>

      {/* Authentication state */}

      {!userId ? (
        <Card padding="lg" variant="outlined">
          <View className="items-center py-md">
            <Ionicons
              name="person-circle-outline"
              size={36}
              color={colors.textMuted}
            />

            <Typography
              variant="bodySmall"
              tone="muted"
              className="mt-md text-center"
            >
              Aktivite geçmişini görüntülemek için
              giriş yapmalısın.
            </Typography>
          </View>
        </Card>
      ) : activityLogsQuery.isLoading ? (
        /* Loading state */

        <Card padding="lg" variant="outlined">
          <View className="items-center py-md">
            <ActivityIndicator
              size="small"
              color={colors.primary}
            />

            <Typography
              variant="bodySmall"
              tone="muted"
              className="mt-md text-center"
            >
              Aktivite kayıtların yükleniyor...
            </Typography>
          </View>
        </Card>
      ) : activityLogsQuery.isError ? (
        /* Error state */

        <Card padding="lg" variant="outlined">
          <View className="items-center">
            <Ionicons
              name="cloud-offline-outline"
              size={34}
              color={colors.textMuted}
            />

            <Typography
              variant="label"
              className="mt-md text-center"
            >
              Kayıtlar yüklenemedi
            </Typography>

            <Typography
              variant="caption"
              tone="muted"
              className="mt-xs text-center"
            >
              İnternet bağlantını kontrol edip
              tekrar dene.
            </Typography>

            <Button
              label="Tekrar Dene"
              variant="outline"
              size="sm"
              className="mt-md"
              onPress={() => {
                void activityLogsQuery.refetch();
              }}
            />
          </View>
        </Card>
      ) : activityLogs.length === 0 ? (
        /* Empty state */

        <Card padding="lg" variant="outlined">
          <View className="items-center py-md">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-soft">
              <Ionicons
                name="fitness-outline"
                size={31}
                color={colors.primary}
              />
            </View>

            <Typography
              variant="label"
              className="mt-md text-center"
            >
              Henüz aktivite kaydı yok
            </Typography>

            <Typography
              variant="bodySmall"
              tone="muted"
              className="mt-xs text-center"
            >
              {ACTIVITY_MESSAGES.emptyHistory}
            </Typography>
          </View>
        </Card>
      ) : (
        /* Activity records */

        <View className="gap-sm">
          <Typography
            variant="caption"
            tone="muted"
            className="mb-xs"
          >
            {activityLogs.length} aktivite kaydı
          </Typography>

          {activityLogs.map((log) => (
  <ActivityLogCard
    key={log.id}
    log={log}
    onEdit={handleOpenActivityEdit}
    onEditNotes={handleOpenNotes}
    onDelete={handleDeleteActivity}
    disabled={
      isBusy ||
      editingActivity !== null ||
      editingLog !== null
    }
  />
))}
        </View>
      )}

      {/* Edit manual activity modal */}

{editingActivity !== null && (
  <AddActivityModal
    key={editingActivity.id}
    visible={true}
    editingActivity={editingActivity}
    onClose={handleCloseActivityEdit}
  />
)}

      {/* Edit activity notes modal */}

      <Modal
        visible={editingLog !== null}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={handleCloseNotes}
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
              maxHeight: '90%',
              paddingBottom: Math.max(
                insets.bottom,
                16,
              ),
            }}
          >
            {/* Modal handle */}

            <View className="items-center pt-sm">
              <View
                style={{
                  width: 40,
                  height: 4,
                  borderRadius: 9999,
                  backgroundColor:
                    colors.borderStrong,
                }}
              />
            </View>

            {/* Modal header */}

            <View className="flex-row items-center justify-between px-lg pb-md pt-md">
              <View className="flex-1 pr-sm">
                <Typography variant="h2">
                  Aktivite Notu
                </Typography>

                {editingLog && (
                  <Typography
                    variant="bodySmall"
                    tone="muted"
                    className="mt-xs"
                  >
                    {getActivityName(editingLog)}
                  </Typography>
                )}
              </View>

              <Pressable
                onPress={handleCloseNotes}
                disabled={isBusy}
                accessibilityRole="button"
                accessibilityLabel="Not düzenlemeyi kapat"
                accessibilityState={{
                  disabled: isBusy,
                }}
                className="h-11 w-11 items-center justify-center rounded-full bg-surface"
              >
                <Ionicons
                  name="close"
                  size={23}
                  color={colors.text}
                />
              </Pressable>
            </View>

            {/* Notes input */}

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerClassName="px-lg pb-lg"
            >
              <Typography
                variant="bodySmall"
                tone="muted"
              >
                Aktivitenle ilgili düşüncelerini
                ve deneyimlerini kaydedebilirsin.
              </Typography>

              <TextInput
                value={notesInput}
                onChangeText={setNotesInput}
                editable={!isBusy}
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
                  minHeight: 150,
                  borderColor: colors.border,
                  color: colors.text,
                  textAlignVertical: 'top',
                  fontFamily: 'Manrope_400Regular',
                  fontSize: 14,
                }}
              />

              <Typography
                variant="caption"
                tone="subtle"
                className="mt-xs text-right"
              >
                {notesInput.length}/
                {ACTIVITY_FORM_LIMITS.maxNotesLength}
              </Typography>
            </ScrollView>

            {/* Modal actions */}

            <View className="gap-sm border-t border-border px-lg pt-md">
              <Button
                label="Notu Kaydet"
                size="lg"
                fullWidth
                loading={
                  updateNotesMutation.isPending
                }
                disabled={!editingLog || isBusy}
                onPress={() => {
                  void handleSaveNotes();
                }}
              />

              <Button
                label="Vazgeç"
                variant="ghost"
                fullWidth
                disabled={isBusy}
                onPress={handleCloseNotes}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}