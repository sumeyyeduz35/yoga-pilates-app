// =========================================================
// Activity Goal Constants
// =========================================================

export const DEFAULT_ACTIVITY_GOAL_MINUTES = 40;

export const MIN_ACTIVITY_GOAL_MINUTES = 5;

export const MAX_ACTIVITY_GOAL_MINUTES = 180;

export const ACTIVITY_GOAL_PRESETS = [
  15,
  20,
  30,
  40,
  60,
  90,
] as const;

// =========================================================
// Activity Goal Types
// =========================================================

export type ActivityGoal = {
  id: string;

  user_id: string;

  daily_goal_minutes: number;

  created_at: string;

  updated_at: string;
};

// =========================================================
// Activity Goal Input Types
// =========================================================

export type UpdateActivityGoalInput = {
  userId: string;

  dailyGoalMinutes: number;
};

// =========================================================
// Activity Goal Progress
// =========================================================

export type ActivityGoalProgress = {
  goalMinutes: number;

  goalSeconds: number;

  completedSeconds: number;

  completedMinutes: number;

  remainingSeconds: number;

  remainingMinutes: number;

  percentage: number;

  isCompleted: boolean;
};