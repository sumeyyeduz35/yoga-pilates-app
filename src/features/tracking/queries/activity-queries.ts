import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  addAutomaticActivity,
  addManualActivity,
  deleteActivityLog,
  getActivityLogs,
  getActivityTypes,
  getActivityWeight,
  updateActivityNotes,
  updateActivityWeight,
  updateManualActivity,
} from '../services/activity-service';

import type {
  AddAutomaticActivityInput,
  AddManualActivityInput,
  DeleteActivityInput,
  UpdateActivityNotesInput,
  UpdateManualActivityInput,
} from '../types/activity';

// =========================================================
// Activity Tracking Queries
// =========================================================

// 1. Query Keys

export const activityQueryKeys = {
  all: ['activity'] as const,

  types: () =>
    [...activityQueryKeys.all, 'types'] as const,

  userLogs: (userId: string) =>
    [...activityQueryKeys.all, 'logs', userId] as const,

  logs: (
    userId: string,
    startDate: string,
    endDate: string,
  ) =>
    [
      ...activityQueryKeys.userLogs(userId),
      startDate,
      endDate,
    ] as const,

  weight: (userId: string) =>
    [...activityQueryKeys.all, 'weight', userId] as const,
};

// 2. Shared Query Error Handler

function assertNoError<T>(
  result: {
    data: T;
    error: { message: string } | null;
  },
  fallbackMessage: string,
): T {
  if (result.error) {
    throw new Error(fallbackMessage);
  }

  return result.data;
}

// 3. Activity Types Query

export function useActivityTypesQuery(
  userId: string | undefined,
) {
  return useQuery({
    queryKey: activityQueryKeys.types(),

    queryFn: async () => {
      const result = await getActivityTypes();

      return assertNoError(
        result,
        'Aktivite türleri yüklenemedi.',
      );
    },

    enabled: Boolean(userId),

    staleTime: 1000 * 60 * 30,
  });
}

// 4. Activity Logs Query

export function useActivityLogsQuery(
  userId: string | undefined,
  startDate: string,
  endDate: string,
) {
  return useQuery({
    queryKey: activityQueryKeys.logs(
      userId ?? '',
      startDate,
      endDate,
    ),

    queryFn: async () => {
      if (!userId) {
        throw new Error('Kullanıcı oturumu bulunamadı.');
      }

      const result = await getActivityLogs(
        userId,
        startDate,
        endDate,
      );

      return assertNoError(
        result,
        'Aktivite kayıtları yüklenemedi.',
      );
    },

    enabled: Boolean(
      userId &&
      startDate &&
      endDate &&
      startDate <= endDate,
    ),
  });
}

// 5. Activity Weight Query

export function useActivityWeightQuery(
  userId: string | undefined,
) {
  return useQuery({
    queryKey: activityQueryKeys.weight(userId ?? ''),

    queryFn: async () => {
      if (!userId) {
        throw new Error('Kullanıcı oturumu bulunamadı.');
      }

      const result = await getActivityWeight(userId);

      return assertNoError(
        result,
        'Profil kilo bilgisi yüklenemedi.',
      );
    },

    enabled: Boolean(userId),
  });
}

// 6. Update Activity Weight Mutation

export function useUpdateActivityWeightMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      weightKg,
    }: {
      userId: string;
      weightKg: number | null;
    }) => {
      const result = await updateActivityWeight(
        userId,
        weightKg,
      );

      return assertNoError(
        result,
        'Kilo bilgisi güncellenemedi.',
      );
    },

    onSuccess: (data, input) => {
      queryClient.setQueryData(
        activityQueryKeys.weight(input.userId),
        data,
      );

      void queryClient.invalidateQueries({
        queryKey: activityQueryKeys.weight(input.userId),
      });
    },
  });
}

// 7. Add Manual Activity Mutation

export function useAddManualActivityMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: AddManualActivityInput,
    ) => {
      const result = await addManualActivity(input);

      return assertNoError(
        result,
        'Aktivite kaydedilemedi.',
      );
    },

    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({
        queryKey: activityQueryKeys.userLogs(input.userId),
      });
    },
  });
}

// 8. Add Automatic Activity Mutation

export function useAddAutomaticActivityMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: AddAutomaticActivityInput,
    ) => {
      const result = await addAutomaticActivity(input);

      return assertNoError(
        result,
        'Egzersiz oturumu kaydedilemedi.',
      );
    },

    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({
        queryKey: activityQueryKeys.userLogs(input.userId),
      });
    },
  });
}

// 9. Update Activity Notes Mutation

export function useUpdateActivityNotesMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: UpdateActivityNotesInput,
    ) => {
      const result = await updateActivityNotes(input);

      return assertNoError(
        result,
        'Aktivite notu güncellenemedi.',
      );
    },

    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({
        queryKey: activityQueryKeys.userLogs(input.userId),
      });
    },
  });
}

// 10. Delete Activity Log Mutation

export function useDeleteActivityLogMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: DeleteActivityInput,
    ) => {
      const result = await deleteActivityLog(input);

      return assertNoError(
        result,
        'Aktivite kaydı silinemedi.',
      );
    },

    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({
        queryKey: activityQueryKeys.userLogs(input.userId),
      });
    },
  });
}

// 11. Update Manual Activity Mutation

export function useUpdateManualActivityMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: UpdateManualActivityInput,
    ) => {
      const result = await updateManualActivity(input);

      return assertNoError(
        result,
        'Aktivite güncellenemedi.',
      );
    },

    onSuccess: async (_data, input) => {
      await queryClient.invalidateQueries({
        queryKey: activityQueryKeys.userLogs(input.userId),
      });
    },
  });
}