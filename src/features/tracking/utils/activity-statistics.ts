import type {
    ActivityLogWithType,
} from '../types/activity';

import type {
    ActivityDateRange,
    ActivityStatisticsChartItem,
    ActivityStatisticsPeriod,
    ActivityStatisticsResult,
    ActivityStatisticsSummary,
    ActivityTypeDistributionItem,
} from '../types/activity-statistics';

import {
    getActivityDateRange,
    getDatesInRange,
    getMonthlyDateGroups,
    parseLocalDate,
} from './activity-date-utils.ts';

// =========================================================
// Activity Statistics Utilities
// =========================================================

// 1. Number Rounding

function roundNumber(
  value: number,
  decimals = 2,
): number {
  const factor = 10 ** decimals;

  return Math.round(value * factor) / factor;
}

// 2. Filter Activities by Date Range

export function filterActivitiesByDateRange(
  logs: readonly ActivityLogWithType[],
  range: ActivityDateRange,
): ActivityLogWithType[] {
  return logs.filter(
    (log) =>
      log.performed_on >= range.startDate &&
      log.performed_on <= range.endDate,
  );
}

// 3. Calculate Activity Summary

export function calculateActivitySummary(
  logs: readonly ActivityLogWithType[],
): ActivityStatisticsSummary {
  let totalDurationSeconds = 0;
  let totalCaloriesBurned = 0;
  let totalDistanceKm = 0;

  let completedActivities = 0;
  let partialActivities = 0;

  let manualActivities = 0;
  let automaticActivities = 0;

  let activitiesWithCalories = 0;
  let activitiesWithoutCalories = 0;

  let activitiesWithDistance = 0;
  let activitiesWithoutDistance = 0;

  const activeDates = new Set<string>();

  for (const log of logs) {
    totalDurationSeconds += log.duration_seconds;

    activeDates.add(log.performed_on);

    // Completion status

    if (log.status === 'completed') {
      completedActivities += 1;
    } else if (log.status === 'partial') {
      partialActivities += 1;
    }

    // Activity source

    if (log.source === 'manual') {
      manualActivities += 1;
    } else if (log.source === 'automatic') {
      automaticActivities += 1;
    }

    // Calories

    if (log.calories_burned !== null) {
      totalCaloriesBurned += log.calories_burned;

      activitiesWithCalories += 1;
    } else {
      activitiesWithoutCalories += 1;
    }

    // Distance

    if (log.distance_km !== null) {
      totalDistanceKm += log.distance_km;

      activitiesWithDistance += 1;
    } else {
      activitiesWithoutDistance += 1;
    }
  }

  return {
    totalActivities: logs.length,

    totalDurationSeconds,

    totalDurationMinutes: roundNumber(
      totalDurationSeconds / 60,
    ),

    totalCaloriesBurned: roundNumber(
      totalCaloriesBurned,
    ),

    totalDistanceKm: roundNumber(
      totalDistanceKm,
      3,
    ),

    completedActivities,
    partialActivities,

    manualActivities,
    automaticActivities,

    activitiesWithCalories,
    activitiesWithoutCalories,

    activitiesWithDistance,
    activitiesWithoutDistance,

    activeDays: activeDates.size,
  };
}

// 4. Calculate Activity Type Distribution

export function calculateActivityDistribution(
  logs: readonly ActivityLogWithType[],
): ActivityTypeDistributionItem[] {
  const distribution = new Map<
    string,
    ActivityTypeDistributionItem
  >();

  const totalDurationSeconds = logs.reduce(
    (total, log) =>
      total + log.duration_seconds,
    0,
  );

  for (const log of logs) {
    const activityTypeId = log.activity_type_id;

    const activitySlug =
      log.activity_type?.slug ?? null;

    const activityName =
      log.activity_type?.name ??
      'Bilinmeyen Aktivite';

    let item = distribution.get(
      activityTypeId,
    );

    if (!item) {
      item = {
        activityTypeId,

        activityName,
        activitySlug,

        totalActivities: 0,

        totalDurationSeconds: 0,
        totalDurationMinutes: 0,

        totalCaloriesBurned: 0,
        totalDistanceKm: 0,

        durationPercentage: 0,
      };

      distribution.set(
        activityTypeId,
        item,
      );
    }

    item.totalActivities += 1;

    item.totalDurationSeconds +=
      log.duration_seconds;

    item.totalCaloriesBurned +=
      log.calories_burned ?? 0;

    item.totalDistanceKm +=
      log.distance_km ?? 0;
  }

  return Array.from(
    distribution.values(),
  )
    .map((item) => ({
      ...item,

      totalDurationMinutes: roundNumber(
        item.totalDurationSeconds / 60,
      ),

      totalCaloriesBurned: roundNumber(
        item.totalCaloriesBurned,
      ),

      totalDistanceKm: roundNumber(
        item.totalDistanceKm,
        3,
      ),

      durationPercentage:
        totalDurationSeconds > 0
          ? roundNumber(
              (
                item.totalDurationSeconds /
                totalDurationSeconds
              ) * 100,
            )
          : 0,
    }))
    .sort(
      (a, b) =>
        b.totalDurationSeconds -
          a.totalDurationSeconds ||
        a.activityName.localeCompare(
          b.activityName,
          'tr-TR',
        ),
    );
}

// 5. Create Chart Data Item

function createChartItem(
  id: string,
  label: string,
  range: ActivityDateRange,
  logs: readonly ActivityLogWithType[],
): ActivityStatisticsChartItem {
  const summary =
    calculateActivitySummary(logs);

  return {
    id,
    label,

    startDate: range.startDate,
    endDate: range.endDate,

    totalActivities:
      summary.totalActivities,

    durationMinutes:
      summary.totalDurationMinutes,

    caloriesBurned:
      summary.totalActivities === 0
        ? 0
        : summary.activitiesWithCalories > 0
          ? summary.totalCaloriesBurned
          : null,

    distanceKm:
      summary.totalActivities === 0
        ? 0
        : summary.activitiesWithDistance > 0
          ? summary.totalDistanceKm
          : null,
  };
}

// 6. Build Daily Chart Data

export function buildDailyChartData(
  logs: readonly ActivityLogWithType[],
  dateKey: string,
): ActivityStatisticsChartItem[] {
  const range = getActivityDateRange(
    'daily',
    dateKey,
  );

  const dailyLogs =
    filterActivitiesByDateRange(
      logs,
      range,
    );

  const groupedLogs = new Map<
    string,
    ActivityLogWithType[]
  >();

  for (const log of dailyLogs) {
    const group =
      groupedLogs.get(
        log.activity_type_id,
      ) ?? [];

    group.push(log);

    groupedLogs.set(
      log.activity_type_id,
      group,
    );
  }

  return Array.from(
    groupedLogs.entries(),
  )
    .map(([activityTypeId, group]) => {
      const activityName =
        group[0]?.activity_type?.name ??
        'Bilinmeyen Aktivite';

      return createChartItem(
        activityTypeId,
        activityName,
        range,
        group,
      );
    })
    .sort(
      (a, b) =>
        b.durationMinutes -
          a.durationMinutes ||
        a.label.localeCompare(
          b.label,
          'tr-TR',
        ),
    );
}

// 7. Build Weekly Chart Data

export function buildWeeklyChartData(
  logs: readonly ActivityLogWithType[],
  dateKey: string,
): ActivityStatisticsChartItem[] {
  const range = getActivityDateRange(
    'weekly',
    dateKey,
  );

  const dates = getDatesInRange(range);

  const weekdays = [
    'Pzt',
    'Sal',
    'Çar',
    'Per',
    'Cum',
    'Cmt',
    'Paz',
  ];

  return dates.map(
    (date, index) => {
      const dailyRange = {
        startDate: date,
        endDate: date,
      };

      const dailyLogs =
        filterActivitiesByDateRange(
          logs,
          dailyRange,
        );

      return createChartItem(
        date,
        weekdays[index] ?? '',
        dailyRange,
        dailyLogs,
      );
    },
  );
}

// 8. Build Monthly Chart Data

export function buildMonthlyChartData(
  logs: readonly ActivityLogWithType[],
  dateKey: string,
): ActivityStatisticsChartItem[] {
  const groups =
    getMonthlyDateGroups(dateKey);

  return groups.map((range) => {
    const startDay = parseLocalDate(
      range.startDate,
    ).getDate();

    const endDay = parseLocalDate(
      range.endDate,
    ).getDate();

    const label =
      startDay === endDay
        ? String(startDay)
        : `${startDay}–${endDay}`;

    const groupLogs =
      filterActivitiesByDateRange(
        logs,
        range,
      );

    return createChartItem(
      range.startDate,
      label,
      range,
      groupLogs,
    );
  });
}

// 9. Calculate Complete Activity Statistics

export function calculateActivityStatistics(
  logs: readonly ActivityLogWithType[],
  period: ActivityStatisticsPeriod,
  dateKey: string,
): ActivityStatisticsResult {
  const dateRange =
    getActivityDateRange(
      period,
      dateKey,
    );

  const filteredLogs =
    filterActivitiesByDateRange(
      logs,
      dateRange,
    );

  const summary =
    calculateActivitySummary(
      filteredLogs,
    );

  const distribution =
    calculateActivityDistribution(
      filteredLogs,
    );

  let chartData:
    ActivityStatisticsChartItem[];

  switch (period) {
    case 'daily':
      chartData = buildDailyChartData(
        filteredLogs,
        dateKey,
      );
      break;

    case 'weekly':
      chartData = buildWeeklyChartData(
        filteredLogs,
        dateKey,
      );
      break;

    case 'monthly':
      chartData = buildMonthlyChartData(
        filteredLogs,
        dateKey,
      );
      break;
  }

  return {
    period,
    dateRange,
    summary,
    chartData,
    distribution,
  };
}