import { supabase } from '@/lib/supabase';

import {
    MAX_ACTIVITY_GOAL_MINUTES,
    MIN_ACTIVITY_GOAL_MINUTES,
} from '../types/activity-goal';

import type {
    ActivityGoal,
    UpdateActivityGoalInput,
} from '../types/activity-goal';

import {
    isValidActivityGoal,
} from '../utils/activity-goal';

// =========================================================
// 1. Get Activity Goal
// =========================================================

export async function getActivityGoal(
  userId: string,
) {
  if (!userId.trim()) {
    throw new Error(
      'Kullanıcı bilgisi bulunamadı.',
    );
  }

  return supabase
    .from('activity_goals')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle<ActivityGoal>();
}

// =========================================================
// 2. Update Existing Activity Goal
// =========================================================

async function updateExistingActivityGoal(
  userId: string,
  dailyGoalMinutes: number,
) {
  return supabase
    .from('activity_goals')
    .update({
      daily_goal_minutes: dailyGoalMinutes,
    })
    .eq('user_id', userId)
    .select('*')
    .maybeSingle<ActivityGoal>();
}

// =========================================================
// 3. Create or Update Activity Goal
// =========================================================

export async function saveActivityGoal({
  userId,
  dailyGoalMinutes,
}: UpdateActivityGoalInput) {
  if (!userId.trim()) {
    throw new Error(
      'Kullanıcı bilgisi bulunamadı.',
    );
  }

  if (!isValidActivityGoal(dailyGoalMinutes)) {
    throw new Error(
      `Günlük aktivite hedefi ${MIN_ACTIVITY_GOAL_MINUTES} ile ${MAX_ACTIVITY_GOAL_MINUTES} dakika arasında olmalıdır.`,
    );
  }

  // First try updating an existing goal.

  const updateResult =
    await updateExistingActivityGoal(
      userId,
      dailyGoalMinutes,
    );

  if (updateResult.error) {
    throw new Error(
      updateResult.error.message,
    );
  }

  if (updateResult.data) {
    return updateResult.data;
  }

  // Create a goal if no existing record was found.

  const insertResult = await supabase
    .from('activity_goals')
    .insert({
      user_id: userId,
      daily_goal_minutes: dailyGoalMinutes,
    })
    .select('*')
    .single<ActivityGoal>();

  if (!insertResult.error && insertResult.data) {
    return insertResult.data;
  }

  // Handle concurrent goal creation safely.

  if (insertResult.error?.code === '23505') {
    const retryResult =
      await updateExistingActivityGoal(
        userId,
        dailyGoalMinutes,
      );

    if (retryResult.error) {
      throw new Error(
        retryResult.error.message,
      );
    }

    if (retryResult.data) {
      return retryResult.data;
    }

    throw new Error(
      'Aktivite hedefi güncellenemedi.',
    );
  }

  throw new Error(
    insertResult.error?.message ??
      'Aktivite hedefi kaydedilemedi.',
  );
}