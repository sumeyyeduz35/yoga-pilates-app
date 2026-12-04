import type {
    ActivityIntensity,
    ActivityType,
} from '../types/activity';

// =========================================================
// Program Activity Mapping
// =========================================================

// 1. Supported Program Disciplines

export type ProgramActivityDiscipline =
  | 'yoga'
  | 'pilates'
  | 'reformer';

// 2. Default Activity Intensity

export const DEFAULT_PROGRAM_ACTIVITY_INTENSITY:
  ActivityIntensity = 'moderate';

// 3. Supported Discipline Validation

export function isProgramActivityDiscipline(
  value: unknown,
): value is ProgramActivityDiscipline {
  return (
    value === 'yoga' ||
    value === 'pilates' ||
    value === 'reformer'
  );
}

// 4. Resolve Program Activity Type

export function resolveProgramActivityType(
  activityTypes: readonly ActivityType[],
  disciplineId: string | null | undefined,
): ActivityType | null {
  if (
    typeof disciplineId !== 'string' ||
    !disciplineId.trim()
  ) {
    return null;
  }

  const matchingTypes = activityTypes.filter(
    (activityType) =>
      activityType.is_active &&
      activityType.parent_id === null &&
      activityType.discipline_id === disciplineId &&
      isProgramActivityDiscipline(
        activityType.slug,
      ),
  );

  // Reject missing or ambiguous mappings.

  if (matchingTypes.length !== 1) {
    return null;
  }

  return matchingTypes[0] ?? null;
}