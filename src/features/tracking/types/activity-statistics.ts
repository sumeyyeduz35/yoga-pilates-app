// =========================================================
// Activity Statistics Types
// =========================================================

// 1. Statistics Period

export type ActivityStatisticsPeriod =
  | 'daily'
  | 'weekly'
  | 'monthly';

// 2. Statistics Metric

export type ActivityStatisticsMetric =
  | 'duration'
  | 'calories'
  | 'count'
  | 'distance';

// 3. Date Range

export type ActivityDateRange = {
  startDate: string;
  endDate: string;
};

// 4. Statistics Summary

export type ActivityStatisticsSummary = {
  totalActivities: number;

  totalDurationSeconds: number;
  totalDurationMinutes: number;

  totalCaloriesBurned: number;
  totalDistanceKm: number;

  completedActivities: number;
  partialActivities: number;

  manualActivities: number;
  automaticActivities: number;

  activitiesWithCalories: number;
  activitiesWithoutCalories: number;

  activitiesWithDistance: number;
  activitiesWithoutDistance: number;

  activeDays: number;
};

// 5. Chart Data Item

export type ActivityStatisticsChartItem = {
  id: string;

  label: string;

  startDate: string;
  endDate: string;

  totalActivities: number;

  durationMinutes: number;

  caloriesBurned: number | null;

  distanceKm: number | null;
};

// 6. Activity Type Distribution

export type ActivityTypeDistributionItem = {
  activityTypeId: string;

  activityName: string;
  activitySlug: string | null;

  totalActivities: number;

  totalDurationSeconds: number;
  totalDurationMinutes: number;

  totalCaloriesBurned: number;
  totalDistanceKm: number;

  durationPercentage: number;
};

// 7. Complete Statistics Result

export type ActivityStatisticsResult = {
  period: ActivityStatisticsPeriod;

  dateRange: ActivityDateRange;

  summary: ActivityStatisticsSummary;

  chartData: ActivityStatisticsChartItem[];

  distribution: ActivityTypeDistributionItem[];
};