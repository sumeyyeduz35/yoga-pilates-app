import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import {
  router,
  useLocalSearchParams,
  useNavigation,
} from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { useProgramQuery } from '@/features/content/queries/content-queries';
import { ExerciseGuidanceTemplate } from '@/features/exercise-guidance/components/ExerciseGuidanceTemplate';
import { useExerciseGuidanceStore } from '@/features/exercise-guidance/exercise-guidance-store';
import { getExerciseGuidanceConfig } from '@/features/exercise-guidance/services/exercise-guidance-service';
import { ExerciseVisual } from '@/features/exercise-session/components/ExerciseVisual';
import { SessionCompletion } from '@/features/exercise-session/components/SessionCompletion';
import { SessionCountdown } from '@/features/exercise-session/components/SessionCountdown';
import { SessionRest } from '@/features/exercise-session/components/SessionRest';
import { SessionScreen } from '@/features/exercise-session/components/SessionScreen';
import { useExerciseSessionStore } from '@/features/exercise-session/exercise-session-store';
import { getExerciseSessionProgress } from '@/features/exercise-session/services/exercise-session-service';
import type { ExerciseSession } from '@/features/exercise-session/types/exercise-session';
import {
  useCompleteProgramMutation,
  useSetProgramExerciseCompletedMutation,
  useUserProgramExerciseProgressQuery,
  useUserProgramQuery,
} from '@/features/program-progress/queries/program-progress-queries';
import { useActivityTypesQuery, useAddAutomaticActivityMutation } from '@/features/tracking/queries/activity-queries';
import type { AddAutomaticActivityInput } from '@/features/tracking/types/activity';
import { DEFAULT_PROGRAM_ACTIVITY_INTENSITY, resolveProgramActivityType } from '@/features/tracking/utils/program-activity';
import { useAuth } from '@/providers/auth-provider';
import { useTheme } from '@/providers/theme-provider';

export default function ProgramSessionScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation();

  const { slug } =
    useLocalSearchParams<{
      slug: string;
    }>();

  useEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  const autoCompletingExerciseRef = useRef<string | null>(null);
  const completingRef = useRef(false);
  const savingRef = useRef(false);
  const pendingInputRef = useRef<AddAutomaticActivityInput | null>(null);
  const savedSessionRef = useRef<string | null>(null);
  const closePromptRef = useRef(false);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [busy, setBusy] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error' | 'empty'>('idle');
  const [savedCalories, setSavedCalories] = useState<number | null>(null);
  const [exitAllowed, setExitAllowed] = useState(false);
  const exitActionRef = useRef<(() => void) | null>(null);
  const activityTypesQuery = useActivityTypesQuery(user?.id);
  const automaticActivityMutation = useAddAutomaticActivityMutation();

  const programQuery =
    useProgramQuery(slug);

  const program =
    programQuery.data;

  const userProgramQuery =
    useUserProgramQuery(
      user?.id,
      program?.id,
    );

  const userProgram =
    userProgramQuery.data;

  const exerciseProgressQuery =
    useUserProgramExerciseProgressQuery(
      userProgram?.id,
    );

  const exerciseProgress =
    exerciseProgressQuery.data;

  const setExerciseCompletedMutation =
    useSetProgramExerciseCompletedMutation(
      userProgram?.id,
    );

  const completeProgramMutation =
    useCompleteProgramMutation(
      user?.id,
      program?.id,
      userProgram?.id,
    );

  /*
   * Phase 8 Session Store
   */

  const session =
    useExerciseSessionStore(
      (state) => state.session,
    );

  const setSession =
    useExerciseSessionStore(
      (state) => state.setSession,
    );

  const clearSession =
    useExerciseSessionStore(
      (state) => state.clearSession,
    );

  const remainingSeconds =
    useExerciseSessionStore(
      (state) =>
        state.remainingSeconds,
    );

  const restRemainingSeconds =
    useExerciseSessionStore(
      (state) =>
        state.restRemainingSeconds,
    );

  const countdownSeconds =
    useExerciseSessionStore(
      (state) =>
        state.countdownSeconds,
    );

  const startCountdown =
    useExerciseSessionStore(
      (state) =>
        state.startCountdown,
    );

  const decrementCountdown =
    useExerciseSessionStore(
      (state) =>
        state.decrementCountdown,
    );

  const startCurrentExercise =
    useExerciseSessionStore(
      (state) =>
        state.startCurrentExercise,
    );

  const pause =
    useExerciseSessionStore(
      (state) => state.pause,
    );

  const resume =
    useExerciseSessionStore(
      (state) => state.resume,
    );

  const nextExercise =
    useExerciseSessionStore(
      (state) =>
        state.nextExercise,
    );

  const previousExercise =
    useExerciseSessionStore(
      (state) =>
        state.previousExercise,
    );

  const complete =
    useExerciseSessionStore(
      (state) => state.complete,
    );

  const decrementRemainingSeconds =
    useExerciseSessionStore(
      (state) =>
        state.decrementRemainingSeconds,
    );

  const startRest =
    useExerciseSessionStore(
      (state) => state.startRest,
    );

  const decrementRest =
    useExerciseSessionStore(
      (state) =>
        state.decrementRest,
    );

  const finishRest =
    useExerciseSessionStore(
      (state) => state.finishRest,
    );

  const incrementElapsedSeconds =
    useExerciseSessionStore(
      (state) =>
        state.incrementElapsedSeconds,
    );

  /*
   * Phase 9 Guidance Store
   */

  const selectedView =
    useExerciseGuidanceStore(
      (state) => state.view,
    );

  const playbackRate =
    useExerciseGuidanceStore(
      (state) =>
        state.playbackRate,
    );

  const showMuscles =
    useExerciseGuidanceStore(
      (state) =>
        state.showMuscles,
    );

  const voiceEnabled =
    useExerciseGuidanceStore(
      (state) =>
        state.voiceEnabled,
    );

  const setView =
    useExerciseGuidanceStore(
      (state) => state.setView,
    );

  const setPlaybackRate =
    useExerciseGuidanceStore(
      (state) =>
        state.setPlaybackRate,
    );

  const toggleMuscles =
    useExerciseGuidanceStore(
      (state) =>
        state.toggleMuscles,
    );

  const toggleVoice =
    useExerciseGuidanceStore(
      (state) =>
        state.toggleVoice,
    );

  const resetGuidancePlayer =
    useExerciseGuidanceStore(
      (state) =>
        state.resetPlayer,
    );

  const isLoading =
    programQuery.isLoading ||
    userProgramQuery.isLoading ||
    exerciseProgressQuery.isLoading;

  const currentExercise =
    session?.exercises[
      session.currentExerciseIndex
    ];

  const guidanceConfig =
    getExerciseGuidanceConfig(
      currentExercise?.exerciseSlug,
    );

  const isFirstExercise =
    session?.currentExerciseIndex ===
    0;

  const isLastExercise =
    !!session &&
    session.currentExerciseIndex ===
      session.exercises.length - 1;

  /*
   * Yeni egzersize geçildiğinde
   * guidance player state sıfırlanır.
   */

  useEffect(() => {
    resetGuidancePlayer();

    if (guidanceConfig) {
      setView(
        guidanceConfig.animation
          .defaultView,
      );
    }
  }, [
    currentExercise?.exerciseSlug,
    guidanceConfig,
    resetGuidancePlayer,
    setView,
  ]);

  /*
   * Session oluşturma
   */

  useEffect(() => {
    if (!program || !userProgram || !user || !exerciseProgressQuery.isSuccess || !program.exercises.length || exitAllowed) {
      return;
    }

    const currentExerciseProgress =
      exerciseProgress ?? [];

    if (
      session?.userProgramId === userProgram.id &&
      session.userId === user.id && session.programId === program.id
    ) {
      return;
    }

    const firstIncompleteIndex =
      program.exercises.findIndex(
        (programExercise) => {
          const progress =
            currentExerciseProgress.find(
              (item) =>
                item.programExerciseId ===
                programExercise.id,
            );

          return !progress?.isCompleted;
        },
      );

    const initialIndex =
      firstIncompleteIndex >= 0
        ? firstIncompleteIndex
        : 0;

    const newSession: ExerciseSession =
      {
        id: Crypto.randomUUID(),
        userId: user.id,
        userProgramId: userProgram.id,
        completedExerciseIds: [],
        activeElapsedSeconds: 0,
        programId: program.id,
        programDayId: null,

        status: 'idle',
        phase: 'ready',

        currentExerciseIndex:
          initialIndex,

        startedAt: null,
        pausedAt: null,
        completedAt: null,

        elapsedSeconds: 0,

        exercises:
          program.exercises.map(
            (
              programExercise,
              index,
            ) => ({
              id: programExercise.id,

              exerciseId:
                programExercise
                  .exercise.id,

              exerciseSlug:
                programExercise
                  .exercise.slug,

              name:
                programExercise
                  .exercise.name,

              order: index,

              durationSeconds:
                programExercise
                  .durationSeconds,

              repetitionCount:
                programExercise
                  .repetitions,

              restSeconds:
                programExercise
                  .restSeconds,
            }),
          ),
      };

    setSession(newSession);
  }, [
    exerciseProgress,
    program,
    session?.id,
    session?.userProgramId,
    session?.userId,
    session?.programId,
    setSession,
    userProgram,
    user,
    exerciseProgressQuery.isSuccess,
    exitAllowed,
  ]);

  // Suspend active practice when the application loses foreground focus.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setForeground(state === 'active');
      if (state !== 'active' && !completingRef.current) {
        useExerciseSessionStore.getState().pause();
      }
    });
    return () => subscription.remove();
  }, []);

  // One timer owns both the countdown and elapsed duration. Count first,
  // then decrement, so the last second is not lost.
  useEffect(() => {
    const phase = session?.phase;
    const sessionId = session?.id;
    if (!foreground || busy || exitAllowed || !sessionId || session?.userId !== user?.id || session?.programId !== program?.id ||
        (phase !== 'countdown' && phase !== 'active' && phase !== 'resting')) return;
    const timer = setInterval(() => {
      const state = useExerciseSessionStore.getState();
      if (AppState.currentState !== 'active' || completingRef.current ||
          savingRef.current || closePromptRef.current ||
          state.session?.id !== sessionId || state.session.phase !== phase ||
          state.session.status === 'cancelled') return;
      if (phase === 'countdown') {
        decrementCountdown();
        if (useExerciseSessionStore.getState().countdownSeconds === 0) startCurrentExercise();
      } else if (phase === 'active') {
        incrementElapsedSeconds();
        decrementRemainingSeconds();
      } else {
        incrementElapsedSeconds();
        decrementRest();
        if (useExerciseSessionStore.getState().restRemainingSeconds === 0) {
          finishRest();
          nextExercise();
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [foreground, busy, exitAllowed, session?.id, session?.phase, session?.userId, session?.programId, user?.id, program?.id,
    decrementCountdown, startCurrentExercise, incrementElapsedSeconds,
    decrementRemainingSeconds, decrementRest, finishRest, nextExercise]);

  const saveActivity = useCallback(async (snapshot: ExerciseSession) => {
    if (savedSessionRef.current === snapshot.id) return true;
    if (savingRef.current) return false;
    if (snapshot.activeElapsedSeconds <= 0) {
      setSaveState('empty');
      return true;
    }
    savingRef.current = true;
    setSaveState('saving');
    try {
      if (!user || user.id !== snapshot.userId || !program || program.id !== snapshot.programId) {
        throw new Error('Oturum sahibi veya program doğrulanamadı.');
      }
      let input = pendingInputRef.current;
      if (!input || input.sessionId !== snapshot.id) {
        let activityType = resolveProgramActivityType(activityTypesQuery.data ?? [], program.disciplineId);
        if (!activityType) {
          const refreshed = await activityTypesQuery.refetch();
          activityType = resolveProgramActivityType(refreshed.data ?? [], program.disciplineId);
        }
        if (!activityType) throw new Error('Programın aktivite türü bulunamadı.');
        const date = new Date(snapshot.completedAt ?? new Date().toISOString());
        const performedOn = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
        input = {
          userId: snapshot.userId,
          userProgramId: snapshot.userProgramId,
          sessionId: snapshot.id,
          activityTypeId: activityType.id,
          intensity: DEFAULT_PROGRAM_ACTIVITY_INTENSITY,
          durationSeconds: snapshot.activeElapsedSeconds,
          performedOn,
          status: snapshot.status === 'completed' ? 'completed' : 'partial',
          metadata: {
            program_id: program.id,
            program_title: program.title,
            completed_exercise_count: snapshot.completedExerciseIds.length,
            total_session_seconds: snapshot.elapsedSeconds,
            intensity_estimated: true,
          },
        };
        pendingInputRef.current = input;
      }
      const record = await automaticActivityMutation.mutateAsync(input);
      if (!record) throw new Error('Aktivite kaydı doğrulanamadı.');
      savedSessionRef.current = snapshot.id;
      setSavedCalories(record.calories_burned);
      setSaveState('saved');
      return true;
    } catch {
      setSaveState('error');
      return false;
    } finally {
      savingRef.current = false;
    }
  }, [user, program, activityTypesQuery, automaticActivityMutation]);

  // Program progression and activity persistence are separate operations.
  const handleExerciseCompleted = useCallback(async () => {
    const snapshot = useExerciseSessionStore.getState().session;
    if (!snapshot || snapshot.phase !== 'active' || !user || snapshot.userId !== user.id ||
        !userProgram || snapshot.userProgramId !== userProgram.id || completingRef.current ||
        savingRef.current || closePromptRef.current) return;
    const exercise = snapshot.exercises[snapshot.currentExerciseIndex];
    if (!exercise) return;
    completingRef.current = true;
    setBusy(true);
    try {
      await setExerciseCompletedMutation.mutateAsync({ programExerciseId: exercise.id, isCompleted: true });
      const state = useExerciseSessionStore.getState();
      if (state.session?.id !== snapshot.id) return;
      state.markCurrentExerciseCompleted();
      const completed = new Set([
        ...(exerciseProgress ?? []).filter((item) => item.isCompleted).map((item) => item.programExerciseId),
        ...(useExerciseSessionStore.getState().session?.completedExerciseIds ?? []),
      ]);
      const allCompleted = snapshot.exercises.every((item) => completed.has(item.id));
      if (allCompleted && snapshot.currentExerciseIndex === snapshot.exercises.length - 1) {
        await completeProgramMutation.mutateAsync(undefined);
        if (useExerciseSessionStore.getState().session?.id !== snapshot.id) return;
        complete();
        const completedSession = useExerciseSessionStore.getState().session;
        if (completedSession?.id === snapshot.id && completedSession.status === 'completed') {
          await saveActivity(completedSession);
        }
      } else if (snapshot.currentExerciseIndex === snapshot.exercises.length - 1) {
        // Do not declare completion when earlier movements remain unfinished.
        Alert.alert('Eksik hareketler', 'Programı tamamlamak için önceki hareketleri tamamlamalısın.');
        pause();
      } else if (exercise.restSeconds && exercise.restSeconds > 0) {
        startRest(exercise.restSeconds);
      } else {
        nextExercise();
      }
    } catch {
      Alert.alert('İşlem tamamlanamadı', 'Hareketi tamamlamayı tekrar deneyebilirsin.');
      pause();
    } finally {
      completingRef.current = false;
      if (AppState.currentState !== 'active') pause();
      setBusy(false);
    }
  }, [user, userProgram, exerciseProgress, setExerciseCompletedMutation, completeProgramMutation,
    complete, pause, startRest, nextExercise, saveActivity]);

  useEffect(() => {
    if (session?.phase !== 'active' || !currentExercise?.durationSeconds || remainingSeconds !== 0) {
      autoCompletingExerciseRef.current = null;
      return;
    }
    if (!foreground || busy || exitAllowed || autoCompletingExerciseRef.current === currentExercise.id) return;
    autoCompletingExerciseRef.current = currentExercise.id;
    void handleExerciseCompleted();
  }, [session?.phase, currentExercise, remainingSeconds, foreground, busy, exitAllowed, handleExerciseCompleted]);

  const leave = useCallback((action: () => void) => {
    exitActionRef.current = action;
    setExitAllowed(true);
  }, []);

  useEffect(() => {
    if (!exitAllowed || !exitActionRef.current) return;
    const action = exitActionRef.current;
    exitActionRef.current = null;
    resetGuidancePlayer();
    clearSession();
    action();
  }, [exitAllowed, resetGuidancePlayer, clearSession]);

  const requestClose = useCallback((action: () => void) => {
    if (completingRef.current || savingRef.current || closePromptRef.current) return;
    const snapshot = useExerciseSessionStore.getState().session;
    if (!snapshot || snapshot.activeElapsedSeconds <= 0 || savedSessionRef.current === snapshot.id) {
      leave(action);
      return;
    }
    const finalize = async () => {
      closePromptRef.current = false;
      if (snapshot.status !== 'completed' && snapshot.status !== 'cancelled') {
        useExerciseSessionStore.getState().cancel();
      }
      const finalSession = useExerciseSessionStore.getState().session;
      if (!finalSession || finalSession.id !== snapshot.id) return;
      if (await saveActivity(finalSession)) leave(action);
      else Alert.alert('Aktivite kaydedilemedi', 'Bağlantını kontrol edip tekrar deneyebilirsin.');
    };
    if (snapshot.status === 'completed' || snapshot.status === 'cancelled') {
      void finalize();
      return;
    }
    closePromptRef.current = true;
    useExerciseSessionStore.getState().pause();
    Alert.alert('Seansı bitir?', 'Gerçekleştirdiğin egzersiz süresi kısmi aktivite olarak kaydedilecek.', [
      { text: 'Devam Et', style: 'cancel', onPress: () => { closePromptRef.current = false; } },
      { text: 'Kaydet ve Çık', onPress: () => { void finalize(); } },
    ], { cancelable: false });
  }, [leave, saveActivity]);

  usePreventRemove(Boolean(session) && !exitAllowed, ({ data }) => {
    requestClose(() => navigation.dispatch(data.action));
  });

  const handleClose = () => requestClose(() => router.back());

  /*
   * Loading
   */

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-lg">
        <ActivityIndicator
          size="large"
          color={colors.primary}
        />

        <View className="mt-md">
          <Typography
            variant="body"
            tone="muted"
          >
            Seans hazırlanıyor...
          </Typography>
        </View>
      </View>
    );
  }

  /*
   * Session bulunamadı
   */

  if (
    !program ||
    !userProgram ||
    !session || !user || session.userId !== user.id || session.userProgramId !== userProgram.id
  ) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-lg">
        <Ionicons
          name="alert-circle-outline"
          size={40}
          color={colors.textMuted}
        />

        <View className="mt-md">
          <Typography variant="h3">
            Seans bulunamadı
          </Typography>
        </View>

        <View className="mt-xs">
          <Typography
            variant="body"
            tone="muted"
            className="text-center"
          >
            Bu program için aktif bir
            seans oluşturulamadı.
          </Typography>
        </View>
      </View>
    );
  }

  const progress = getExerciseSessionProgress({
    ...session,
    completedExerciseIds: [...new Set([
      ...(exerciseProgress ?? []).filter((item) => item.isCompleted).map((item) => item.programExerciseId),
      ...session.completedExerciseIds,
    ])],
  });

  // A finalized partial session stays frozen until its record is saved.
  if (session.status === 'cancelled') {
    return (
      <SessionScreen>
        <View className="flex-1 justify-center gap-md">
          <Typography variant="h2">Seans Sonlandırıldı</Typography>
          <Typography variant="body" tone="muted">
            {saveState === 'saving' ? 'Aktivite kaydediliyor...' : 'Aktivite kaydını tamamlayarak programa dönebilirsin.'}
          </Typography>
          <Button label="Kaydet ve Programa Dön" fullWidth onPress={handleClose} />
        </View>
      </SessionScreen>
    );
  }

  /*
   * Hazırlık ekranı
   */

  if (session.phase === 'ready') {
    return (
      <SessionScreen>
        <View className="flex-row items-center justify-between">
          <Button
            label="Kapat"
            variant="ghost"
            size="sm"
            onPress={handleClose}
          />

          <Typography
            variant="label"
            tone="muted"
          >
            {session.currentExerciseIndex +
              1}{' '}
            /{' '}
            {
              progress.totalExerciseCount
            }
          </Typography>
        </View>

        <View className="flex-1 justify-center">
          <Card
            variant="outlined"
            padding="lg"
          >
            <View className="items-center py-lg">
              <Ionicons
                name="fitness-outline"
                size={72}
                color={colors.primary}
              />

              <View className="mt-lg">
                <Typography
                  variant="caption"
                  tone="muted"
                >
                  Sıradaki hareket
                </Typography>
              </View>

              <View className="mt-xs">
                <Typography
                  variant="h1"
                  className="text-center"
                >
                  {currentExercise?.name ??
                    'Egzersiz'}
                </Typography>
              </View>

              {currentExercise?.durationSeconds ? (
                <View className="mt-lg items-center">
                  <Typography
                    variant="caption"
                    tone="muted"
                  >
                    Süre
                  </Typography>

                  <Typography variant="h2">
                    {
                      currentExercise.durationSeconds
                    }{' '}
                    saniye
                  </Typography>
                </View>
              ) : null}

              {currentExercise?.repetitionCount ? (
                <View className="mt-lg items-center">
                  <Typography
                    variant="caption"
                    tone="muted"
                  >
                    Tekrar
                  </Typography>

                  <Typography variant="h2">
                    {
                      currentExercise.repetitionCount
                    }{' '}
                    tekrar
                  </Typography>
                </View>
              ) : null}

              {currentExercise?.restSeconds ? (
                <View className="mt-md items-center">
                  <Typography
                    variant="caption"
                    tone="muted"
                  >
                    Sonraki dinlenme
                  </Typography>

                  <Typography variant="body">
                    {
                      currentExercise.restSeconds
                    }{' '}
                    saniye
                  </Typography>
                </View>
              ) : null}
            </View>
          </Card>
        </View>

        <Button
          label="Egzersizi Başlat"
          size="lg"
          fullWidth
          onPress={startCountdown}
        />

        {!isFirstExercise ? (
          <View className="mt-sm">
            <Button
              label="Önceki Harekete Dön"
              variant="ghost"
              fullWidth
              onPress={
                previousExercise
              }
            />
          </View>
        ) : null}
      </SessionScreen>
    );
  }

  /*
   * Countdown
   */

  if (
    session.phase ===
    'countdown'
  ) {
    return (
      <SessionCountdown
        seconds={Math.max(
          countdownSeconds ?? 3,
          1,
        )}
        exerciseName={
          currentExercise?.name
        }
      />
    );
  }

  /*
   * Dinlenme
   */

  if (
    session.phase ===
    'resting'
  ) {
    return (
      <SessionRest
        remainingSeconds={
          restRemainingSeconds ?? 0
        }
        totalSeconds={Math.max(
          currentExercise?.restSeconds ??
            restRemainingSeconds ??
            1,
          1,
        )}
        onClose={handleClose}
        onSkip={() => {
          finishRest();
          nextExercise();
        }}
      />
    );
  }

  /*
   * Session tamamlandı
   */

  if (
    session.phase ===
    'completed'
  ) {
    return (
      <SessionCompletion
        completedExerciseCount={session.completedExerciseIds.length}
        elapsedSeconds={session.elapsedSeconds}
        activeElapsedSeconds={session.activeElapsedSeconds}
        caloriesBurned={savedCalories}
        saveState={saveState}
        onRetry={() => { void saveActivity(session); }}
        onReturn={handleClose}
      />
    );
  }

  /*
   * Aktif / Paused
   */

  const isPaused =
    session.phase === 'paused';

  const supportsFrontView =
    guidanceConfig?.animation.supportedViews.includes(
      'front',
    ) ?? false;

  const supportsSideView =
    guidanceConfig?.animation.supportedViews.includes(
      'side',
    ) ?? false;

  const supportsMuscleOverlay =
    guidanceConfig?.animation
      .supportsMuscleOverlay ??
    false;

  const disciplineLabel =
    guidanceConfig?.discipline ===
    'yoga'
      ? 'Yoga'
      : guidanceConfig?.discipline ===
          'pilates'
        ? 'Pilates'
        : guidanceConfig?.discipline ===
            'reformer'
          ? 'Reformer'
          : 'Egzersiz';

  const breathCue =
    guidanceConfig?.breathCues[0];

  const voiceCue =
    guidanceConfig?.voiceCues[0];

  /*
   * Phase 9 kas bilgileri
   */

  const primaryMuscles =
    guidanceConfig?.muscles
      .filter(
        (muscle) =>
          muscle.role === 'primary',
      )
      .map(
        (muscle) => muscle.name,
      ) ?? [];

  const secondaryMuscles =
    guidanceConfig?.muscles
      .filter(
        (muscle) =>
          muscle.role === 'secondary',
      )
      .map(
        (muscle) => muscle.name,
      ) ?? [];

  const totalSeconds =
    Math.max(
      currentExercise
        ?.durationSeconds ??
        remainingSeconds ??
        1,
      1,
    );

  const activeRemainingSeconds =
    remainingSeconds ??
    totalSeconds;

  return (
    <ExerciseGuidanceTemplate
      programTitle={program.title}
      progressLabel={`${
        session.currentExerciseIndex +
        1
      } / ${
        progress.totalExerciseCount
      }`}
      progressPercentage={
        progress.progressPercentage
      }
      exerciseName={
        currentExercise?.name ??
        'Egzersiz'
      }
      disciplineLabel={
        disciplineLabel
      }
      breathLabel={
        breathCue?.label ??
        'Nefesine odaklan'
      }
      breathInstruction={
        voiceCue?.text ??
        guidanceConfig?.fallback
          .textInstruction ??
        'Hareketi kontrollü şekilde uygula.'
      }
      remainingSeconds={
        activeRemainingSeconds
      }
      totalSeconds={
        totalSeconds
      }
      isPaused={isPaused}
      isFirstExercise={
        isFirstExercise
      }
      isLastExercise={
        isLastExercise
      }
      selectedView={
        selectedView
      }
      playbackRate={
        playbackRate
      }
      showMuscles={
        showMuscles
      }
      voiceEnabled={
        voiceEnabled
      }
      primaryMuscles={
        primaryMuscles
      }
      secondaryMuscles={
        secondaryMuscles
      }
      supportsFrontView={
        supportsFrontView
      }
      supportsSideView={
        supportsSideView
      }
      supportsMuscleOverlay={
        supportsMuscleOverlay
      }
      completeLoading={
        busy || setExerciseCompletedMutation.isPending || completeProgramMutation.isPending
      }
      onClose={handleClose}
      onTogglePause={() => {
        if (completingRef.current || savingRef.current || !foreground) return;
        if (isPaused) {
          resume();
          return;
        }

        pause();
      }}
      onPressPrevious={() => {
        if (!isPaused || completingRef.current || savingRef.current) {
          return;
        }

        previousExercise();
      }}
      onPressComplete={() => {
        if (isPaused) {
          return;
        }

        void handleExerciseCompleted();
      }}
      onSelectView={
        setView
      }
      onSelectPlaybackRate={
        setPlaybackRate
      }
      onToggleMuscles={
        toggleMuscles
      }
      onToggleVoice={
        toggleVoice
      }
    >
      <ExerciseVisual
        key={currentExercise?.id ?? 'no-exercise'}
          exerciseSlug={
            currentExercise
              ?.exerciseSlug
        }
        isPaused={isPaused}
      />
    </ExerciseGuidanceTemplate>
  );
}