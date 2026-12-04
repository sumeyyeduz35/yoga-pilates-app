import type {
  ExerciseSession,
  ExerciseSessionProgress,
  ExerciseSessionSummary,
} from '../types/exercise-session';

// =========================================================
// Exercise Session Service
// =========================================================

// 1. Check Terminal Session Status

function isSessionFinished(
  session: ExerciseSession,
): boolean {
  return (
    session.status === 'completed' ||
    session.status === 'cancelled'
  );
}

// 2. Start Exercise Session

export function startExerciseSession(
  session: ExerciseSession,
): ExerciseSession {
  if (
    isSessionFinished(session) ||
    session.status !== 'idle' ||
    session.exercises.length === 0
  ) {
    return session;
  }

  return {
    ...session,
    status: 'active',

    startedAt:
      session.startedAt ??
      new Date().toISOString(),

    pausedAt: null,
  };
}

// 3. Pause Exercise Session

export function pauseExerciseSession(
  session: ExerciseSession,
): ExerciseSession {
  if (session.status !== 'active') {
    return session;
  }

  return {
    ...session,
    status: 'paused',
    pausedAt: new Date().toISOString(),
  };
}

// 4. Resume Exercise Session

export function resumeExerciseSession(
  session: ExerciseSession,
): ExerciseSession {
  if (session.status !== 'paused') {
    return session;
  }

  return {
    ...session,
    status: 'active',
    pausedAt: null,
  };
}

// 5. Go To Next Exercise

export function goToNextExercise(
  session: ExerciseSession,
): ExerciseSession {
  if (
    isSessionFinished(session) ||
    session.exercises.length === 0
  ) {
    return session;
  }

  const nextIndex = Math.min(
    session.currentExerciseIndex + 1,
    session.exercises.length - 1,
  );

  return {
    ...session,
    currentExerciseIndex: nextIndex,
  };
}

// 6. Go To Previous Exercise

export function goToPreviousExercise(
  session: ExerciseSession,
): ExerciseSession {
  if (
    isSessionFinished(session) ||
    session.exercises.length === 0
  ) {
    return session;
  }

  return {
    ...session,

    currentExerciseIndex: Math.max(
      session.currentExerciseIndex - 1,
      0,
    ),
  };
}

// 7. Complete Exercise Session

export function completeExerciseSession(
  session: ExerciseSession,
): ExerciseSession {
  if (isSessionFinished(session)) {
    return session;
  }

  return {
    ...session,
    status: 'completed',
    phase: 'completed',
    completedAt: new Date().toISOString(),
    pausedAt: null,
  };
}

// 8. Cancel Exercise Session

export function cancelExerciseSession(
  session: ExerciseSession,
): ExerciseSession {
  if (isSessionFinished(session)) {
    return session;
  }

  return {
    ...session,
    status: 'cancelled',
    completedAt: new Date().toISOString(),
    pausedAt: null,
  };
}

// 9. Get Valid Completed Exercise IDs

function getCompletedExerciseIds(
  session: ExerciseSession,
): Set<string> {
  const validExerciseIds = new Set(
    session.exercises.map(
      (exercise) => exercise.id,
    ),
  );

  return new Set(
    session.completedExerciseIds.filter(
      (exerciseId) =>
        validExerciseIds.has(exerciseId),
    ),
  );
}

// 10. Get Exercise Session Progress

export function getExerciseSessionProgress(
  session: ExerciseSession,
): ExerciseSessionProgress {
  const totalExerciseCount =
    session.exercises.length;

  if (totalExerciseCount === 0) {
    return {
      currentExerciseIndex: 0,
      completedExerciseCount: 0,
      totalExerciseCount: 0,
      progressPercentage: 0,
    };
  }

  const completedExerciseCount =
    getCompletedExerciseIds(session).size;

  const currentExerciseIndex = Math.max(
    0,
    Math.min(
      session.currentExerciseIndex,
      totalExerciseCount - 1,
    ),
  );

  const progressPercentage = Math.min(
    100,
    Math.max(
      0,
      (
        completedExerciseCount /
        totalExerciseCount
      ) * 100,
    ),
  );

  return {
    currentExerciseIndex,
    completedExerciseCount,
    totalExerciseCount,
    progressPercentage,
  };
}

// 11. Normalize Session Duration

function normalizeDuration(
  seconds: number,
): number {
  if (
    !Number.isFinite(seconds) ||
    seconds < 0
  ) {
    return 0;
  }

  return Math.floor(seconds);
}

// 12. Get Exercise Session Summary

export function getExerciseSessionSummary(
  session: ExerciseSession,
): ExerciseSessionSummary {
  const progress =
    getExerciseSessionProgress(session);

  const elapsedSeconds =
    normalizeDuration(
      session.elapsedSeconds,
    );

  const activeElapsedSeconds = Math.min(
    elapsedSeconds,
    normalizeDuration(
      session.activeElapsedSeconds,
    ),
  );

  return {
    completedExerciseCount:
      progress.completedExerciseCount,

    totalExerciseCount:
      progress.totalExerciseCount,

    elapsedSeconds,
    activeElapsedSeconds,

    progressPercentage:
      progress.progressPercentage,
  };
}