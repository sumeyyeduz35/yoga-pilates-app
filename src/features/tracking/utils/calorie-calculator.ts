import type {
    ActivityIntensity,
    ActivityType,
    CalorieCalculationInput,
    CalorieCalculationResult,
} from '../types/activity';

// =========================================================
// Activity Calorie Calculator
// =========================================================

const MIN_WEIGHT_KG = 20;
const MAX_WEIGHT_KG = 500;

const SECONDS_PER_MINUTE = 60;
const MET_OXYGEN_FACTOR = 3.5;
const CALORIE_CONVERSION_FACTOR = 200;

// 1. Weight Validation

export function isValidActivityWeight(
  weightKg: number | null,
): weightKg is number {
  return (
    typeof weightKg === 'number' &&
    Number.isFinite(weightKg) &&
    weightKg >= MIN_WEIGHT_KG &&
    weightKg <= MAX_WEIGHT_KG
  );
}

// 2. Duration Validation

export function isValidActivityDuration(
  durationSeconds: number,
): boolean {
  return (
    Number.isSafeInteger(durationSeconds) &&
    durationSeconds > 0 &&
    durationSeconds <= 2147483647
  );
}

// 3. Resolve MET Value

export function getActivityMetValue(
  activityType: ActivityType,
  intensity: ActivityIntensity,
): number | null {
  let metValue: number | null;

  switch (intensity) {
    case 'light':
      metValue = activityType.met_light;
      break;

    case 'moderate':
      metValue = activityType.met_moderate;
      break;

    case 'vigorous':
      metValue = activityType.met_vigorous;
      break;

    default:
      return null;
  }

  if (
    typeof metValue !== 'number' ||
    !Number.isFinite(metValue) ||
    metValue <= 0
  ) {
    return null;
  }

  return metValue;
}

// 4. Round Calorie Value

function roundCalories(value: number): number {
  return Math.round(value * 100) / 100;
}

// 5. Calculate Estimated Calories

export function calculateActivityCalories({
  activityType,
  intensity,
  durationSeconds,
  weightKg,
}: CalorieCalculationInput): CalorieCalculationResult {
  if (!isValidActivityDuration(durationSeconds)) {
    throw new Error('Aktivite süresi geçerli olmalıdır.');
  }

  const validWeight = isValidActivityWeight(weightKg)
    ? weightKg
    : null;

  const metValue = getActivityMetValue(
    activityType,
    intensity,
  );

  if (validWeight === null || metValue === null) {
    return {
      weightKg: validWeight,
      metValue,
      caloriesBurned: null,
    };
  }

  const durationMinutes =
    durationSeconds / SECONDS_PER_MINUTE;

  const caloriesBurned =
    (
      metValue *
      MET_OXYGEN_FACTOR *
      validWeight *
      durationMinutes
    ) / CALORIE_CONVERSION_FACTOR;

  return {
    weightKg: validWeight,
    metValue,
    caloriesBurned: roundCalories(caloriesBurned),
  };
}