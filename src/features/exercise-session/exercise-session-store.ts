import { create } from 'zustand';

import {
  cancelExerciseSession,
  completeExerciseSession,
  goToNextExercise,
  goToPreviousExercise,
  pauseExerciseSession,
  resumeExerciseSession,
  startExerciseSession,
} from './services/exercise-session-service';

import type {
  ExerciseSession,
  ExerciseSessionPhase,
} from './types/exercise-session';

// =========================================================
// Exercise Session Store
// =========================================================

type ExerciseSessionStore = {
  session: ExerciseSession | null;

  remainingSeconds: number | null;
  restRemainingSeconds: number | null;
  countdownSeconds: number | null;

  setSession: (session: ExerciseSession) => void;
  clearSession: () => void;

  startCountdown: () => void;
  decrementCountdown: () => void;
  startCurrentExercise: () => void;

  pause: () => void;
  resume: () => void;

  nextExercise: () => void;
  previousExercise: () => void;

  markCurrentExerciseCompleted: () => void;

  complete: () => void;
  cancel: () => void;

  setRemainingSeconds: (seconds: number | null) => void;
  decrementRemainingSeconds: () => void;

  startRest: (seconds: number) => void;
  decrementRest: () => void;
  finishRest: () => void;

  setPhase: (phase: ExerciseSessionPhase) => void;
  incrementElapsedSeconds: () => void;
};

// =========================================================
// Store
// =========================================================

export const useExerciseSessionStore =
  create<ExerciseSessionStore>((set) => ({
    session: null,

    remainingSeconds: null,
    restRemainingSeconds: null,
    countdownSeconds: null,

    // 1. Initialize Session

    setSession: (session) => {
      set({
        session,
        remainingSeconds: null,
        restRemainingSeconds: null,
        countdownSeconds: null,
      });
    },

    // 2. Clear Session

    clearSession: () => {
      set({
        session: null,
        remainingSeconds: null,
        restRemainingSeconds: null,
        countdownSeconds: null,
      });
    },

    // 3. Start Countdown

    startCountdown: () => {
      set((state) => {
        if (
          !state.session ||
          state.session.phase !== 'ready' ||
          state.session.status === 'cancelled' ||
          state.session.status === 'completed' ||
          !state.session.exercises[
            state.session.currentExerciseIndex
          ]
        ) {
          return state;
        }

        return {
          session: {
            ...state.session,
            phase: 'countdown',
          },

          countdownSeconds: 3,
          remainingSeconds: null,
          restRemainingSeconds: null,
        };
      });
    },

    // 4. Countdown Tick

    decrementCountdown: () => {
      set((state) => {
        if (
          state.session?.phase !== 'countdown' ||
          state.countdownSeconds === null
        ) {
          return state;
        }

        return {
          countdownSeconds: Math.max(
            state.countdownSeconds - 1,
            0,
          ),
        };
      });
    },

    // 5. Start Current Exercise

    startCurrentExercise: () => {
      set((state) => {
        if (
          !state.session ||
          state.session.phase !== 'countdown' ||
          state.countdownSeconds !== 0 ||
          state.session.status === 'cancelled' ||
          state.session.status === 'completed'
        ) {
          return state;
        }

        const currentExercise =
          state.session.exercises[
            state.session.currentExerciseIndex
          ];

        if (!currentExercise) {
          return state;
        }

        const startedSession =
          startExerciseSession(state.session);

        return {
          session: {
            ...startedSession,
            phase: 'active',
          },

          remainingSeconds:
            currentExercise.durationSeconds ?? null,

          countdownSeconds: null,
          restRemainingSeconds: null,
        };
      });
    },

    // 6. Pause Session

    pause: () => {
      set((state) => {
        if (
          !state.session ||
          state.session.phase !== 'active' ||
          state.session.status !== 'active'
        ) {
          return state;
        }

        const pausedSession =
          pauseExerciseSession(state.session);

        return {
          session: {
            ...pausedSession,
            phase: 'paused',
          },
        };
      });
    },

    // 7. Resume Session

    resume: () => {
      set((state) => {
        if (
          !state.session ||
          state.session.phase !== 'paused' ||
          state.session.status !== 'paused'
        ) {
          return state;
        }

        const resumedSession =
          resumeExerciseSession(state.session);

        return {
          session: {
            ...resumedSession,
            phase: 'active',
          },
        };
      });
    },

    // 8. Next Exercise

    nextExercise: () => {
      set((state) => {
        if (
          !state.session ||
          state.session.status === 'completed' ||
          state.session.status === 'cancelled' ||
          state.session.currentExerciseIndex >=
            state.session.exercises.length - 1
        ) {
          return state;
        }

        const nextSession =
          goToNextExercise(state.session);

        return {
          session: {
            ...nextSession,
            status: 'idle',
            phase: 'ready',
            pausedAt: null,
          },

          remainingSeconds: null,
          restRemainingSeconds: null,
          countdownSeconds: null,
        };
      });
    },

    // 9. Previous Exercise

    previousExercise: () => {
      set((state) => {
        if (
          !state.session ||
          state.session.status === 'completed' ||
          state.session.status === 'cancelled' ||
          state.session.currentExerciseIndex <= 0
        ) {
          return state;
        }

        const previousSession =
          goToPreviousExercise(state.session);

        return {
          session: {
            ...previousSession,
            status: 'idle',
            phase: 'ready',
            pausedAt: null,
          },

          remainingSeconds: null,
          restRemainingSeconds: null,
          countdownSeconds: null,
        };
      });
    },

    // 10. Mark Current Exercise Completed

    markCurrentExerciseCompleted: () => {
      set((state) => {
        if (
          !state.session ||
          state.session.status === 'completed' ||
          state.session.status === 'cancelled'
        ) {
          return state;
        }

        const currentExercise =
          state.session.exercises[
            state.session.currentExerciseIndex
          ];

        if (!currentExercise) {
          return state;
        }

        if (
          state.session.completedExerciseIds.includes(
            currentExercise.id,
          )
        ) {
          return state;
        }

        return {
          session: {
            ...state.session,

            completedExerciseIds: [
              ...state.session.completedExerciseIds,
              currentExercise.id,
            ],
          },
        };
      });
    },

    // 11. Complete Session

    complete: () => {
      set((state) => {
        if (
          !state.session ||
          state.session.status === 'completed' ||
          state.session.status === 'cancelled'
        ) {
          return state;
        }

        const completedSession =
          completeExerciseSession(state.session);

        return {
          session: {
            ...completedSession,
            phase: 'completed',
          },

          remainingSeconds: null,
          restRemainingSeconds: null,
          countdownSeconds: null,
        };
      });
    },

    // 12. Cancel Session

    cancel: () => {
      set((state) => {
        if (
          !state.session ||
          state.session.status === 'completed' ||
          state.session.status === 'cancelled'
        ) {
          return state;
        }

        const cancelledSession =
          cancelExerciseSession(state.session);

        return {
          session: {
            ...cancelledSession,
            completedAt: new Date().toISOString(),
            phase: 'ready',
          },

          remainingSeconds: null,
          restRemainingSeconds: null,
          countdownSeconds: null,
        };
      });
    },

    // 13. Set Remaining Exercise Time

    setRemainingSeconds: (seconds) => {
      if (
        seconds !== null &&
        (
          !Number.isFinite(seconds) ||
          seconds < 0
        )
      ) {
        return;
      }

      set({
        remainingSeconds:
          seconds === null
            ? null
            : Math.floor(seconds),
      });
    },

    // 14. Exercise Timer Tick

    decrementRemainingSeconds: () => {
      set((state) => {
        if (
          state.session?.phase !== 'active' ||
          state.session.status !== 'active' ||
          state.remainingSeconds === null ||
          state.remainingSeconds <= 0
        ) {
          return state;
        }

        return {
          remainingSeconds: Math.max(
            state.remainingSeconds - 1,
            0,
          ),
        };
      });
    },

    // 15. Start Rest

    startRest: (seconds) => {
      set((state) => {
        if (
          !state.session ||
          state.session.status === 'completed' ||
          state.session.status === 'cancelled' ||
          !Number.isFinite(seconds) ||
          seconds <= 0
        ) {
          return state;
        }

        return {
          session: {
            ...state.session,
            status: 'active',
            phase: 'resting',
            pausedAt: null,
          },

          remainingSeconds: null,
          restRemainingSeconds: Math.ceil(seconds),
          countdownSeconds: null,
        };
      });
    },

    // 16. Rest Timer Tick

    decrementRest: () => {
      set((state) => {
        if (
          state.session?.phase !== 'resting' ||
          state.session.status !== 'active' ||
          state.restRemainingSeconds === null
        ) {
          return state;
        }

        return {
          restRemainingSeconds: Math.max(
            state.restRemainingSeconds - 1,
            0,
          ),
        };
      });
    },

    // 17. Finish Rest

    finishRest: () => {
      set({
        restRemainingSeconds: null,
      });
    },

    // 18. Set Session Phase

    setPhase: (phase) => {
      set((state) => {
        if (
          !state.session ||
          state.session.status === 'completed' ||
          state.session.status === 'cancelled'
        ) {
          return state;
        }

        return {
          session: {
            ...state.session,
            phase,
          },
        };
      });
    },

    // 19. Track Session Duration

    incrementElapsedSeconds: () => {
      set((state) => {
        if (
          !state.session ||
          state.session.status !== 'active'
        ) {
          return state;
        }

        const isActiveExercise =
          state.session.phase === 'active';

        const isResting =
          state.session.phase === 'resting';

        if (!isActiveExercise && !isResting) {
          return state;
        }

        if (
          isActiveExercise &&
          state.remainingSeconds === 0
        ) {
          return state;
        }

        if (
          isResting &&
          (
            state.restRemainingSeconds === null ||
            state.restRemainingSeconds <= 0
          )
        ) {
          return state;
        }

        return {
          session: {
            ...state.session,

            elapsedSeconds:
              state.session.elapsedSeconds + 1,

            activeElapsedSeconds:
              state.session.activeElapsedSeconds +
              (isActiveExercise ? 1 : 0),
          },
        };
      });
    },
  }));