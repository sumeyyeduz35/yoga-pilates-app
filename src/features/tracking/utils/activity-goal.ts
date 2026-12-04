import {
    DEFAULT_ACTIVITY_GOAL_MINUTES,
    MAX_ACTIVITY_GOAL_MINUTES,
    MIN_ACTIVITY_GOAL_MINUTES,
} from '../types/activity-goal';

import type {
    ActivityGoalProgress,
} from '../types/activity-goal';

// =========================================================
// 1. Activity Goal Validation
// =========================================================

export function isValidActivityGoal(
  minutes: unknown,
): minutes is number {
  return (
    typeof minutes === 'number' &&
    Number.isFinite(minutes) &&
    Number.isInteger(minutes) &&
    minutes >= MIN_ACTIVITY_GOAL_MINUTES &&
    minutes <= MAX_ACTIVITY_GOAL_MINUTES
  );
}

// =========================================================
// 2. Resolve Activity Goal
// =========================================================

export function resolveActivityGoalMinutes(
  minutes: unknown,
): number {
  return isValidActivityGoal(minutes)
    ? minutes
    : DEFAULT_ACTIVITY_GOAL_MINUTES;
}

// =========================================================
// 3. Calculate Activity Goal Progress
// =========================================================

export function calculateActivityGoalProgress(
  durationSeconds: number,
  dailyGoalMinutes: number = DEFAULT_ACTIVITY_GOAL_MINUTES,
): ActivityGoalProgress {
  const goalMinutes = resolveActivityGoalMinutes(
    dailyGoalMinutes,
  );

  const goalSeconds = goalMinutes * 60;

  const completedSeconds =
    Number.isFinite(durationSeconds)
      ? Math.max(0, Math.floor(durationSeconds))
      : 0;

  const remainingSeconds = Math.max(
    0,
    goalSeconds - completedSeconds,
  );

  const isCompleted =
    completedSeconds >= goalSeconds;

  const percentage = isCompleted
    ? 100
    : Math.floor(
        (completedSeconds / goalSeconds) * 100,
      );

  return {
    goalMinutes,

    goalSeconds,

    completedSeconds,

    completedMinutes:
      Math.round(
        (completedSeconds / 60) * 100,
      ) / 100,

    remainingSeconds,

    remainingMinutes:
      Math.ceil(remainingSeconds / 60),

    percentage,

    isCompleted,
  };
}