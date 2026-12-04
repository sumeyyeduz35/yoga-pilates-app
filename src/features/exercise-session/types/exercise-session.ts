// =========================================================
// Exercise Session Types
// =========================================================

// 1. Session Status

export type ExerciseSessionStatus =
  | 'idle'
  | 'active'
  | 'paused'
  | 'completed'
  | 'cancelled';

// 2. Session Phase

export type ExerciseSessionPhase =
  | 'ready'
  | 'countdown'
  | 'active'
  | 'paused'
  | 'resting'
  | 'completed';

// 3. Session Exercise

export type ExerciseSessionExercise = {
  id: string;
  exerciseId: string;
  exerciseSlug: string;
  name: string;
  order: number;
  durationSeconds: number | null;
  repetitionCount: number | null;
  restSeconds: number | null;
};

// 4. Exercise Session

export type ExerciseSession = {
  // Unique session identity
  id: string;

  // User and program relations
  userId: string;
  userProgramId: string;
  programId: string;
  programDayId: string | null;

  // Session state
  status: ExerciseSessionStatus;
  phase: ExerciseSessionPhase;

  // Exercise progress
  currentExerciseIndex: number;
  completedExerciseIds: string[];

  // Session timestamps
  startedAt: string | null;
  pausedAt: string | null;
  completedAt: string | null;

  // Total session duration
  // Includes active exercise and rest.
  elapsedSeconds: number;

  // Actual active exercise duration
  // Excludes rest, countdown and pause.
  activeElapsedSeconds: number;

  // Session exercises
  exercises: ExerciseSessionExercise[];
};

// 5. Exercise Session Progress

export type ExerciseSessionProgress = {
  currentExerciseIndex: number;
  completedExerciseCount: number;
  totalExerciseCount: number;
  progressPercentage: number;
};

// 6. Exercise Session Summary

export type ExerciseSessionSummary = {
  completedExerciseCount: number;
  totalExerciseCount: number;

  elapsedSeconds: number;
  activeElapsedSeconds: number;

  progressPercentage: number;
};