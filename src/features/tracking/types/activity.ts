// =========================================================
// Activity Tracking Types
// =========================================================

// 1. Activity Enums

export type ActivityIntensity =
  | 'light'
  | 'moderate'
  | 'vigorous';

export type ActivitySource =
  | 'manual'
  | 'automatic';

export type ActivityStatus =
  | 'completed'
  | 'partial';


// 2. Activity Metadata

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type ActivityMetadata = {
  [key: string]: JsonValue;
};


// 3. Activity Type

export type ActivityType = {
  id: string;
  name: string;
  slug: string;

  parent_id: string | null;
  discipline_id: string | null;

  met_light: number | null;
  met_moderate: number | null;
  met_vigorous: number | null;
  met_source: string | null;

  is_active: boolean;
  sort_order: number;

  created_at: string;
  updated_at: string;
};


// 4. Activity Log

export type ActivityLog = {
  id: string;
  user_id: string;
  activity_type_id: string;

  custom_name: string | null;

  source: ActivitySource;
  status: ActivityStatus;
  intensity: ActivityIntensity;

  duration_seconds: number;
  performed_on: string;

  distance_km: number | null;
  notes: string | null;
  metadata: ActivityMetadata;

  weight_kg: number | null;
  met_value: number | null;
  calories_burned: number | null;

  user_program_id: string | null;
  session_id: string | null;

  created_at: string;
  updated_at: string;
};


// 5. Activity Log with Activity Type

export type ActivityLogWithType = ActivityLog & {
  activity_type: ActivityType | null;
};


// 6. Shared Activity Input

export type BaseActivityInput = {
  userId: string;
  activityTypeId: string;

  intensity: ActivityIntensity;
  durationSeconds: number;
  performedOn: string;

  distanceKm?: number | null;
  notes?: string | null;
  metadata?: ActivityMetadata;

  customName?: string | null;
};


// 7. Manual Activity Input

export type AddManualActivityInput = BaseActivityInput;

// 7.1. Update Manual Activity Input

export type UpdateManualActivityInput = Omit<
  BaseActivityInput,
  'metadata'
> & {
  logId: string;
};


// 8. Automatic Activity Input

export type AddAutomaticActivityInput = BaseActivityInput & {
  sessionId: string;
  userProgramId?: string | null;
  status: ActivityStatus;
};


// 9. Update Activity Notes Input

export type UpdateActivityNotesInput = {
  userId: string;
  logId: string;
  notes: string | null;
};


// 10. Delete Activity Input

export type DeleteActivityInput = {
  userId: string;
  logId: string;
};


// 11. Calorie Calculation Input

export type CalorieCalculationInput = {
  activityType: ActivityType;
  intensity: ActivityIntensity;
  durationSeconds: number;
  weightKg: number | null;
};


// 12. Calorie Calculation Result

export type CalorieCalculationResult = {
  weightKg: number | null;
  metValue: number | null;
  caloriesBurned: number | null;
};


// 13. Daily Activity Summary

export type DailyActivitySummary = {
  date: string;
  totalActivities: number;
  completedActivities: number;
  partialActivities: number;
  totalDurationSeconds: number;
  totalCaloriesBurned: number;
  activitiesWithoutCalories: number;
};