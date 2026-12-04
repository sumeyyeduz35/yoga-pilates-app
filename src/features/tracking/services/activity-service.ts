import { supabase } from '@/lib/supabase';

import type {
  ActivityLog,
  ActivityLogWithType,
  ActivityType,
  AddAutomaticActivityInput,
  AddManualActivityInput,
  BaseActivityInput,
  DeleteActivityInput,
  UpdateActivityNotesInput,
  UpdateManualActivityInput,
} from '../types/activity';

import {
  calculateActivityCalories,
  isValidActivityDuration,
  isValidActivityWeight,
} from '../utils/calorie-calculator';

// =========================================================
// Activity Tracking Service
// =========================================================

// 1. Profile Weight Type

export type ActivityWeight = {
  weight_kg: number | null;
};

// 2. Shared Activity Validation

function validateActivityInput({
  intensity,
  durationSeconds,
  performedOn,
  distanceKm,
}: BaseActivityInput) {
  if (!isValidActivityDuration(durationSeconds)) {
    throw new Error('Aktivite süresi geçerli olmalıdır.');
  }

  if (
    !['light', 'moderate', 'vigorous'].includes(intensity)
  ) {
    throw new Error(
      'Geçerli bir yoğunluk seviyesi seçmelisin.',
    );
  }

  const parsedDate = new Date(
    `${performedOn}T00:00:00.000Z`,
  );

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(performedOn) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== performedOn
  ) {
    throw new Error(
      'Geçerli bir aktivite tarihi seçmelisin.',
    );
  }

  if (
    distanceKm != null &&
    (
      !Number.isFinite(distanceKm) ||
      distanceKm <= 0 ||
      distanceKm > 99999.999 ||
      Math.round(distanceKm * 1000) === 0
    )
  ) {
    throw new Error('Mesafe değeri geçerli olmalıdır.');
  }
}

// 3. Get Active Activity Types

export async function getActivityTypes() {
  return supabase
    .from('activity_types')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
    .returns<ActivityType[]>();
}

// 4. Get Activity Type by ID

export async function getActivityTypeById(
  activityTypeId: string,
) {
  return supabase
    .from('activity_types')
    .select('*')
    .eq('id', activityTypeId)
    .eq('is_active', true)
    .single<ActivityType>();
}

// 5. Get User Activity Logs

export async function getActivityLogs(
  userId: string,
  startDate: string,
  endDate: string,
) {
  return supabase
    .from('activity_logs')
    .select(`
      *,
      activity_type:activity_types(*)
    `)
    .eq('user_id', userId)
    .gte('performed_on', startDate)
    .lte('performed_on', endDate)
    .order('performed_on', { ascending: false })
    .order('created_at', { ascending: false })
    .returns<ActivityLogWithType[]>();
}

// 6. Get User Activity Weight

export async function getActivityWeight(
  userId: string,
) {
  return supabase
    .from('profiles')
    .select('weight_kg')
    .eq('id', userId)
    .single<ActivityWeight>();
}

// 7. Update User Activity Weight

export async function updateActivityWeight(
  userId: string,
  weightKg: number | null,
) {
  if (
    weightKg !== null &&
    !isValidActivityWeight(weightKg)
  ) {
    throw new Error(
      'Kilo değeri 20 ile 500 kg arasında olmalıdır.',
    );
  }

  const normalizedWeight =
    weightKg === null
      ? null
      : Math.round(weightKg * 100) / 100;

  return supabase
    .from('profiles')
    .update({
      weight_kg: normalizedWeight,
    })
    .eq('id', userId)
    .select('weight_kg')
    .single<ActivityWeight>();
}

// 8. Prepare Activity Record

async function prepareActivityRecord(
  input: BaseActivityInput,
) {
  const {
    userId,
    activityTypeId,
    intensity,
    durationSeconds,
    performedOn,
    distanceKm,
    notes,
    metadata,
    customName,
  } = input;

  // Fetch activity type and profile weight.

  const [activityResult, weightResult] = await Promise.all([
    getActivityTypeById(activityTypeId),
    getActivityWeight(userId),
  ]);

  if (activityResult.error || !activityResult.data) {
    throw new Error('Aktivite türü bulunamadı.');
  }

  if (weightResult.error || !weightResult.data) {
    throw new Error('Profil kilo bilgisi alınamadı.');
  }

  const activityType = activityResult.data;

  // Normalize optional text fields.

  const normalizedCustomName =
    customName?.trim() || null;

  const normalizedNotes =
    notes?.trim() || null;

  // Require a custom name for the Other activity.

  if (
    activityType.slug === 'other' &&
    !normalizedCustomName
  ) {
    throw new Error('Lütfen aktivitenin adını gir.');
  }

  // Calculate estimated calories.

  const calculation = calculateActivityCalories({
    activityType,
    intensity,
    durationSeconds,
    weightKg: weightResult.data.weight_kg,
  });

  if (
    calculation.caloriesBurned !== null &&
    calculation.caloriesBurned > 99999999.99
  ) {
    throw new Error(
      'Hesaplanan kalori değeri geçerli aralığı aşıyor.',
    );
  }

  // Prepare shared database fields.

  return {
    user_id: userId,
    activity_type_id: activityTypeId,

    custom_name:
      activityType.slug === 'other'
        ? normalizedCustomName
        : null,

    intensity,

    duration_seconds: durationSeconds,
    performed_on: performedOn,

    distance_km:
      distanceKm == null
        ? null
        : Math.round(distanceKm * 1000) / 1000,

    notes: normalizedNotes,
    metadata: metadata ?? {},

    weight_kg: calculation.weightKg,
    met_value: calculation.metValue,
    calories_burned: calculation.caloriesBurned,
  };
}

// 9. Add Manual Activity

export async function addManualActivity(
  input: AddManualActivityInput,
) {
  // Validate activity input.

  validateActivityInput(input);

  // Prepare activity and calorie data.

  const activityRecord =
    await prepareActivityRecord(input);

  // Insert manual activity record.

  return supabase
    .from('activity_logs')
    .insert({
      ...activityRecord,

      source: 'manual',
      status: 'completed',

      user_program_id: null,
      session_id: null,
    })
    .select('*')
    .single<ActivityLog>();
}

// 10. Get Activity Log by Session ID

export async function getActivityLogBySessionId(
  userId: string,
  sessionId: string,
) {
  return supabase
    .from('activity_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('session_id', sessionId)
    .maybeSingle<ActivityLog>();
}

// 11. Add Automatic Activity

export async function addAutomaticActivity(
  input: AddAutomaticActivityInput,
) {
  const {
    userId,
    sessionId,
    userProgramId,
    status,
  } = input;

  // Validate session identity.

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      sessionId,
    )
  ) {
    throw new Error(
      'Geçerli bir egzersiz oturumu bulunamadı.',
    );
  }

  // Validate shared activity input.

  validateActivityInput(input);

  // Validate completion status.

  if (!['completed', 'partial'].includes(status)) {
    throw new Error(
      'Aktivite tamamlanma durumu geçersiz.',
    );
  }

  // Check whether this session already exists.

  const existingResult = await getActivityLogBySessionId(
    userId,
    sessionId,
  );

  if (existingResult.error) {
    throw new Error(
      'Egzersiz oturumu kontrol edilemedi.',
    );
  }

  // Return the existing record without recalculating calories.

  if (existingResult.data) {
    return existingResult;
  }

  // Prepare activity and calorie data.

  const activityRecord =
    await prepareActivityRecord(input);

  // Insert automatic activity record.

  const insertResult = await supabase
    .from('activity_logs')
    .insert({
      ...activityRecord,

      source: 'automatic',
      status,

      user_program_id: userProgramId ?? null,
      session_id: sessionId,
    })
    .select('*')
    .single<ActivityLog>();

  // Handle concurrent duplicate session requests.

  if (insertResult.error?.code === '23505') {
    const duplicateResult =
      await getActivityLogBySessionId(
        userId,
        sessionId,
      );

    if (!duplicateResult.error && duplicateResult.data) {
      return duplicateResult;
    }
  }

  return insertResult;
}

// 12. Update Activity Notes

export async function updateActivityNotes({
  userId,
  logId,
  notes,
}: UpdateActivityNotesInput) {
  const normalizedNotes =
    notes?.trim() || null;

  return supabase
    .from('activity_logs')
    .update({
      notes: normalizedNotes,
    })
    .eq('id', logId)
    .eq('user_id', userId)
    .select('*')
    .single<ActivityLog>();
}

// 13. Delete Activity Log

export async function deleteActivityLog({
  userId,
  logId,
}: DeleteActivityInput) {
  return supabase
    .from('activity_logs')
    .delete()
    .eq('id', logId)
    .eq('user_id', userId)
    .select('id')
    .single<{ id: string }>();
}

// 14. Update Manual Activity

export async function updateManualActivity(
  input: UpdateManualActivityInput,
) {
  const {
    userId,
    logId,
    activityTypeId,
    intensity,
    durationSeconds,
    performedOn,
    distanceKm,
    notes,
    customName,
  } = input;

  // Validate activity input.

  validateActivityInput(input);

  // Prevent future activity dates.

  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');

  if (performedOn > today) {
    throw new Error(
      'Gelecek tarihli aktivite kaydedilemez.',
    );
  }

  // Fetch the existing manual activity.

  const existingResult = await supabase
    .from('activity_logs')
    .select('*')
    .eq('id', logId)
    .eq('user_id', userId)
    .eq('source', 'manual')
    .single<ActivityLog>();

  if (
    existingResult.error ||
    !existingResult.data
  ) {
    throw new Error(
      'Düzenlenebilir aktivite kaydı bulunamadı.',
    );
  }

  const existingActivity = existingResult.data;

  // Fetch the selected activity type.

  const activityResult =
    await getActivityTypeById(activityTypeId);

  if (
    activityResult.error ||
    !activityResult.data
  ) {
    throw new Error(
      'Aktivite türü bulunamadı.',
    );
  }

  const activityType = activityResult.data;

  // Normalize optional text fields.

  const normalizedCustomName =
    customName?.trim() || null;

  const normalizedNotes =
    notes?.trim() || null;

  if (
    activityType.slug === 'other' &&
    !normalizedCustomName
  ) {
    throw new Error(
      'Lütfen aktivitenin adını gir.',
    );
  }

  // Determine whether calories must be recalculated.

  const shouldRecalculate =
    existingActivity.activity_type_id !==
      activityTypeId ||
    existingActivity.intensity !== intensity ||
    existingActivity.duration_seconds !==
      durationSeconds;

  // Preserve historical weight and calorie values.

  const calculation = shouldRecalculate
    ? calculateActivityCalories({
        activityType,
        intensity,
        durationSeconds,
        weightKg: existingActivity.weight_kg,
      })
    : {
        weightKg: existingActivity.weight_kg,
        metValue: existingActivity.met_value,
        caloriesBurned:
          existingActivity.calories_burned,
      };

  // Validate calculated calories.

  if (
    calculation.caloriesBurned !== null &&
    calculation.caloriesBurned > 99999999.99
  ) {
    throw new Error(
      'Hesaplanan kalori değeri geçerli aralığı aşıyor.',
    );
  }

  // Update the existing manual activity.

  return supabase
    .from('activity_logs')
    .update({
      activity_type_id: activityTypeId,

      custom_name:
        activityType.slug === 'other'
          ? normalizedCustomName
          : null,

      intensity,
      duration_seconds: durationSeconds,
      performed_on: performedOn,

      distance_km:
        distanceKm == null
          ? null
          : Math.round(distanceKm * 1000) / 1000,

      notes: normalizedNotes,

      met_value: calculation.metValue,
      calories_burned: calculation.caloriesBurned,
    })
    .eq('id', logId)
    .eq('user_id', userId)
    .eq('source', 'manual')
    .eq('updated_at', existingActivity.updated_at)
    .select('*')
    .single<ActivityLog>();
}