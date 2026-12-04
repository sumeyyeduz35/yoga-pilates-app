import {
    useMutation,
    useQuery,
    useQueryClient,
} from '@tanstack/react-query';

import {
    getActivityGoal,
    saveActivityGoal,
} from '../services/activity-goal-service';

import type {
    UpdateActivityGoalInput,
} from '../types/activity-goal';

// =========================================================
// 1. Activity Goal Query Keys
// =========================================================

export const activityGoalQueryKeys = {
  all: ['activity-goals'] as const,

  goal: (userId: string) =>
    [
      ...activityGoalQueryKeys.all,
      'goal',
      userId,
    ] as const,
};

// =========================================================
// 2. Get Activity Goal Query
// =========================================================

export function useActivityGoalQuery(
  userId: string | undefined,
) {
  return useQuery({
    queryKey: activityGoalQueryKeys.goal(
      userId ?? '',
    ),

    queryFn: async () => {
      if (!userId) {
        throw new Error(
          'Kullanıcı bilgisi bulunamadı.',
        );
      }

      const result =
        await getActivityGoal(userId);

      if (result.error) {
        throw new Error(
          result.error.message,
        );
      }

      return result.data;
    },

    enabled: Boolean(userId),
  });
}

// =========================================================
// 3. Save Activity Goal Mutation
// =========================================================

export function useSaveActivityGoalMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      input: UpdateActivityGoalInput,
    ) => saveActivityGoal(input),

    onSuccess: async (data, input) => {
      const queryKey =
        activityGoalQueryKeys.goal(
          input.userId,
        );

      await queryClient.cancelQueries({
        queryKey,
        exact: true,
      });

      queryClient.setQueryData(
        queryKey,
        data,
      );

      await queryClient.invalidateQueries({
        queryKey,
        exact: true,
      });
    },
  });
}