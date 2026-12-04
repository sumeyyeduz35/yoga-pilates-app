import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { YogaIcon } from '@/components/icons/DisciplineIcons';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';

import { ActivityPeriodSelector } from '@/features/tracking/components/ActivityPeriodSelector';
import type { ActivityStatisticsMetric, ActivityStatisticsPeriod } from '@/features/tracking/types/activity-statistics';

import { ActivityGoalCard } from '@/features/tracking/components/ActivityGoalCard';
import { ActivityHistory } from '@/features/tracking/components/ActivityHistory';
import { AddActivityModal } from '@/features/tracking/components/AddActivityModal';

import {
  ActivityStatisticsChart,
} from '@/features/tracking/components/ActivityStatisticsChart';

import { useActivityGoalQuery } from '@/features/tracking/queries/activity-goal-queries';
import { calculateActivityGoalProgress, resolveActivityGoalMinutes } from '@/features/tracking/utils/activity-goal';

import {
  useActivityLogsQuery,
} from '@/features/tracking/queries/activity-queries';

import { useAuth } from '@/providers/auth-provider';
import { useTheme } from '@/providers/theme-provider';

import {
  buildDailyChartData,
  buildMonthlyChartData,
  buildWeeklyChartData,
  calculateActivitySummary,
} from '@/features/tracking/utils/activity-statistics';

import {
  formatActivityPeriodLabel,
  getActivityDateRange,
  isCurrentActivityPeriod,
  shiftActivityPeriod,
} from '@/features/tracking/utils/activity-date-utils';

// =========================================================
// Activity Tracking Screen
// =========================================================

const WEEKDAYS = [
  'Pzt',
  'Sal',
  'Çar',
  'Per',
  'Cum',
  'Cmt',
  'Paz',
];

const CIRCLE_SIZE = 220;
const CIRCLE_STROKE = 15;

const CIRCLE_RADIUS =
  (CIRCLE_SIZE - CIRCLE_STROKE) / 2;

const CIRCLE_CIRCUMFERENCE =
  2 * Math.PI * CIRCLE_RADIUS;

// =========================================================
// Date Helpers
// =========================================================

function formatLocalDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function parseLocalDate(value: string): Date {
  const [year, month, day] = value
    .split('-')
    .map(Number);

  return new Date(year, month - 1, day);
}

function getMonday(date: Date): Date {
  const monday = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  monday.setDate(
    monday.getDate() -
      ((monday.getDay() + 6) % 7),
  );

  return monday;
}

function addDays(date: Date, days: number): Date {
  const nextDate = new Date(date);

  nextDate.setDate(nextDate.getDate() + days);

  return nextDate;
}

function formatDisplayDate(value: string): string {
  return parseLocalDate(value).toLocaleDateString(
    'tr-TR',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    },
  );
}

function formatWeekRange(
  startDate: Date,
  endDate: Date,
): string {
  const start = startDate.toLocaleDateString(
    'tr-TR',
    {
      day: 'numeric',
      month: 'short',
    },
  );

  const end = endDate.toLocaleDateString(
    'tr-TR',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    },
  );

  return `${start} – ${end}`;
}

function formatMinutes(seconds: number): string {
  return (seconds / 60).toLocaleString('tr-TR', {
    maximumFractionDigits: 1,
  });
}

// =========================================================
// Main Screen
// =========================================================

export default function ActivityTrackingScreen() {
  const { colors, mode } = useTheme();
  const { user } = useAuth();

  const userId = user?.id;
  const isDark = mode === 'dark';

  const today = new Date();
  const todayKey = formatLocalDate(today);

  const activityColor = colors.primary;

  const goalQuery = useActivityGoalQuery(userId);
  const dailyGoalMinutes = resolveActivityGoalMinutes(
    goalQuery.data?.daily_goal_minutes,
  );

  // =======================================================
  // Screen States
  // =======================================================

  const [selectedPeriod, setSelectedPeriod] =
    useState<ActivityStatisticsPeriod>('daily');

  const [selectedMetric, setSelectedMetric] =
    useState<ActivityStatisticsMetric>('duration');

  const [selectedDate, setSelectedDate] = useState(
    () => formatLocalDate(new Date()),
  );

  const [weekStartKey, setWeekStartKey] = useState(
    () => formatLocalDate(getMonday(new Date())),
  );

  const [selectedMonthKey, setSelectedMonthKey] = useState(
    () => formatLocalDate(new Date()),
  );

  const [isAddModalOpen, setIsAddModalOpen] =
    useState(false);

  // =======================================================
  // Calendar Data
  // =======================================================

  const weekDays = useMemo(() => {
    const monday = parseLocalDate(weekStartKey);

    return Array.from(
      { length: 7 },
      (_, index) => {
        const date = addDays(monday, index);

        const dateKey = formatLocalDate(date);

        return {
          label: WEEKDAYS[index],
          day: date.getDate(),
          dateKey,
        };
      },
    );
  }, [weekStartKey]);

  const weekEndKey =
    weekDays[6]?.dateKey ?? weekStartKey;

  const currentWeekStartKey = formatLocalDate(
    getMonday(today),
  );

  const isCurrentWeek =
    weekStartKey === currentWeekStartKey;

  const weekRangeLabel = formatWeekRange(
    parseLocalDate(weekStartKey),
    parseLocalDate(weekEndKey),
  );

  const monthlyDateRange = useMemo(
    () => getActivityDateRange('monthly', selectedMonthKey),
    [selectedMonthKey],
  );
  const isCurrentMonth = isCurrentActivityPeriod(
    'monthly', selectedMonthKey, todayKey,
  );
  const monthLabel = formatActivityPeriodLabel('monthly', selectedMonthKey);

  // =======================================================
  // Activity Queries
  // =======================================================

  const dailyLogsQuery = useActivityLogsQuery(
    userId,
    selectedDate,
    selectedDate,
  );

  const weeklyLogsQuery = useActivityLogsQuery(
    userId,
    weekStartKey,
    weekEndKey,
  );

  const monthlyLogsQuery = useActivityLogsQuery(
    userId,
    monthlyDateRange.startDate,
    monthlyDateRange.endDate,
  );

  const monthlySummary = useMemo(
    () => calculateActivitySummary(monthlyLogsQuery.data ?? []),
    [monthlyLogsQuery.data],
  );

  // =======================================================
  // Monthly Chart Data
  // =======================================================

  const monthlyChartData = useMemo(
  () =>
    buildMonthlyChartData(
      monthlyLogsQuery.data ?? [],
      selectedMonthKey,
    ),
  [monthlyLogsQuery.data, selectedMonthKey],
);

  const dailyLogs = useMemo(
  () => dailyLogsQuery.data ?? [],
  [dailyLogsQuery.data],
);

  const isDailyDataAvailable =
    Boolean(userId) && dailyLogsQuery.isSuccess;

  // =======================================================
  // Daily Activity Statistics
  // =======================================================

  const dailySummary = useMemo(
  () => calculateActivitySummary(dailyLogs),
  [dailyLogs],
);

// =======================================================
// Daily Chart Data
// =======================================================

const dailyChartData = useMemo(
  () =>
    buildDailyChartData(
      dailyLogs,
      selectedDate,
    ),
  [dailyLogs, selectedDate],
);

const totalDurationSeconds =
  dailySummary.totalDurationSeconds;

const totalCalories =
  dailySummary.totalCaloriesBurned;

const totalActivities =
  dailySummary.totalActivities;

const activitiesWithoutCalories =
  dailySummary.activitiesWithoutCalories;

const hasCalorieData =
  dailySummary.activitiesWithCalories > 0;

const completedActivities =
  dailySummary.completedActivities;

const partialActivities =
  dailySummary.partialActivities;

  const goalProgress = calculateActivityGoalProgress(
    totalDurationSeconds,
    dailyGoalMinutes,
  );
  const progress = Math.min(
    goalProgress.completedSeconds / goalProgress.goalSeconds,
    1,
  );
  const progressPercent = goalProgress.percentage;
// =======================================================
// Weekly Activity Statistics
// =======================================================

const weeklySummary = useMemo(
  () =>
    calculateActivitySummary(
      weeklyLogsQuery.data ?? [],
    ),
  [weeklyLogsQuery.data],
);

  // =======================================================
  // Weekly Chart Data
  // =======================================================

 const weeklyChartData = useMemo(
  () =>
    buildWeeklyChartData(
      weeklyLogsQuery.data ?? [],
      weekStartKey,
    ),
  [weeklyLogsQuery.data, weekStartKey],
);

  // =======================================================
  // Calendar Handlers
  // =======================================================

  function handleSelectDate(dateKey: string) {
    if (dateKey > todayKey) {
      return;
    }

    setSelectedDate(dateKey);
  }

  function handleGoToToday() {
    const now = new Date();

    setSelectedDate(formatLocalDate(now));

    setWeekStartKey(
      formatLocalDate(getMonday(now)),
    );
  }

  function handleChangeWeek(direction: number) {
    const nextMonday = addDays(
      parseLocalDate(weekStartKey),
      direction * 7,
    );

    const nextWeekKey =
      formatLocalDate(nextMonday);

    if (nextWeekKey > currentWeekStartKey) {
      return;
    }

    const currentSelectedDate =
      parseLocalDate(selectedDate);

    const nextSelectedDate = addDays(
      currentSelectedDate,
      direction * 7,
    );

    const nextSelectedKey =
      formatLocalDate(nextSelectedDate);

    setWeekStartKey(nextWeekKey);

    setSelectedDate(
      nextSelectedKey > todayKey
        ? todayKey
        : nextSelectedKey,
    );
  }

  // =======================================================
  // Render
  // =======================================================

  return (
    <>
      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName="px-md pb-2xl pt-lg"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Screen introduction */}

        <View className="mb-lg flex-row items-center justify-between">
          <View className="flex-1 pr-sm">
            <Typography variant="h1">
              Hareketle Güçlen
            </Typography>

            <Typography
              variant="bodySmall"
              tone="muted"
              className="mt-xs"
            >
              Her hareket, daha iyi bir sen için.
            </Typography>
          </View>

          <View
            className="h-12 w-12 items-center justify-center rounded-xl"
            style={{
              backgroundColor:
                colors.primarySoft,
            }}
          >
            <YogaIcon
              size={30}
              color={activityColor}
            />
          </View>
        </View>

        <View className="mb-lg">
          <ActivityPeriodSelector
            value={selectedPeriod}
            onChange={setSelectedPeriod}
          />
        </View>

        {selectedPeriod !== 'monthly' && (
          <>
            {/* Calendar */}

            <View className="mb-lg">
              <View className="mb-sm flex-row items-center justify-between">
                <View className="flex-1">
                  <Typography variant="label">
                    {selectedPeriod === 'weekly'
                      ? (isCurrentWeek ? 'Bu Hafta' : 'Seçilen Hafta')
                      : selectedDate === todayKey
                      ? 'Bugün'
                      : formatDisplayDate(
                          selectedDate,
                        )}
                  </Typography>

                  <Typography
                    variant="caption"
                    tone="muted"
                    className="mt-xs"
                  >
                    {selectedPeriod === 'weekly'
                      ? 'Haftalık aktivite özeti'
                      : selectedDate === todayKey
                      ? formatDisplayDate(
                          selectedDate,
                        )
                      : 'Seçilen gün'}
                  </Typography>
                </View>

                <Pressable
                  onPress={handleGoToToday}
                  accessibilityRole="button"
                  accessibilityLabel="Bugüne dön"
                  className="min-h-11 flex-row items-center gap-xs rounded-full border px-md"
                  style={{
                    backgroundColor:
                      colors.primarySoft,
                    borderColor: colors.primary,
                  }}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={17}
                    color={colors.primary}
                  />

                  <Typography
                    variant="caption"
                    tone="primary"
                  >
                    Bugün
                  </Typography>
                </Pressable>
              </View>

              {/* Week navigation */}

              <View className="mb-sm flex-row items-center justify-between">
                <Pressable
                  onPress={() =>
                    handleChangeWeek(-1)
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Önceki hafta"
                  className="h-11 w-11 items-center justify-center rounded-full bg-surface"
                >
                  <Ionicons
                    name="chevron-back"
                    size={20}
                    color={colors.text}
                  />
                </Pressable>

                <View className="flex-1 items-center">
                  <Typography variant="caption">
                    {weekRangeLabel}
                  </Typography>
                </View>

                <Pressable
                  onPress={() =>
                    handleChangeWeek(1)
                  }
                  disabled={isCurrentWeek}
                  accessibilityRole="button"
                  accessibilityLabel="Sonraki hafta"
                  accessibilityState={{
                    disabled: isCurrentWeek,
                  }}
                  className="h-11 w-11 items-center justify-center rounded-full bg-surface"
                  style={{
                    opacity: isCurrentWeek ? 0.4 : 1,
                  }}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={colors.text}
                  />
                </Pressable>
              </View>

              {selectedPeriod === 'daily' && (
                <>
                  {/* Weekly date strip */}

                  <View className="flex-row gap-xs">
                    {weekDays.map((day) => {
                      const isSelected =
                        day.dateKey === selectedDate;

                      const isToday =
                        day.dateKey === todayKey;

                      const isFuture =
                        day.dateKey > todayKey;

                      const hasActivity =
                        (weeklyLogsQuery.data ?? [])
                          .some(
                            (log) =>
                              log.performed_on ===
                              day.dateKey,
                          );

                      return (
                        <Pressable
                          key={day.dateKey}
                          onPress={() =>
                            handleSelectDate(
                              day.dateKey,
                            )
                          }
                          disabled={isFuture}
                          accessibilityRole="button"
                          accessibilityLabel={
                            formatDisplayDate(
                              day.dateKey,
                            )
                          }
                          accessibilityState={{
                            selected: isSelected,
                            disabled: isFuture,
                          }}
                          className="flex-1 items-center justify-center border"
                          style={{
                            minHeight: 65,
                            minWidth: 0,
                            borderRadius: 12,
                            backgroundColor: isSelected
                              ? colors.primary
                              : isToday
                                ? colors.primarySoft
                                : colors.surface,
                            borderColor:
                              isSelected || isToday
                                ? colors.primary
                                : colors.border,
                            opacity: isFuture ? 0.4 : 1,
                          }}
                        >
                          <Typography
                            variant="caption"
                            style={{
                              fontSize: 10,
                              color: isSelected
                                ? colors.surface
                                : colors.textMuted,
                            }}
                          >
                            {day.label}
                          </Typography>

                          <Typography
                            variant="label"
                            className="mt-xs"
                            style={{
                              color: isSelected
                                ? colors.surface
                                : colors.text,
                            }}
                          >
                            {day.day}
                          </Typography>

                          <View
                            className="mt-xs"
                            style={{
                              width: 5,
                              height: 5,
                              borderRadius: 9999,
                              backgroundColor:
                                hasActivity
                                  ? isSelected
                                    ? colors.surface
                                    : colors.primary
                                  : 'transparent',
                            }}
                          />
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              )}
            </View>
          </>
        )}

        {selectedPeriod === 'daily' && (
          <>
            <ActivityGoalCard key={userId ?? 'guest'} />

            {/* Daily activity progress */}

            <Card
              padding="lg"
              variant="outlined"
              className="mb-lg"
            >
              <View className="mb-md flex-row items-center justify-between">
                <Typography
                  variant="h3"
                  className="flex-1"
                >
                  Günlük Egzersiz Hedefi
                </Typography>

                <Ionicons
                  name="flag-outline"
                  size={22}
                  color={activityColor}
                />
              </View>

              {!userId ? (
                <View className="items-center py-xl">
                  <Ionicons
                    name="person-circle-outline"
                    size={36}
                    color={colors.textMuted}
                  />

                  <Typography
                    variant="bodySmall"
                    tone="muted"
                    className="mt-md text-center"
                  >
                    Aktivite takibi için giriş
                    yapmalısın.
                  </Typography>
                </View>
              ) : dailyLogsQuery.isLoading || goalQuery.isPending ? (
                <View className="items-center py-xl">
                  <ActivityIndicator
                    size="small"
                    color={activityColor}
                  />

                  <Typography
                    variant="caption"
                    tone="muted"
                    className="mt-md"
                  >
                    Aktivite ve hedef verileri yükleniyor...
                  </Typography>
                </View>
              ) : dailyLogsQuery.isError || goalQuery.isError ? (
                <View className="items-center py-lg">
                  <Typography
                    variant="bodySmall"
                    tone="danger"
                    className="text-center"
                  >
                    Aktivite veya hedef verileri yüklenemedi.
                  </Typography>

                  <Button
                    label="Tekrar Dene"
                    variant="outline"
                    size="sm"
                    className="mt-md"
                    onPress={() => {
                      void dailyLogsQuery.refetch();
                      void goalQuery.refetch();
                    }}
                  />
                </View>
              ) : (
                <View className="items-center">
                  {/* Circular progress indicator */}

                  <View
                    style={{
                      width: CIRCLE_SIZE,
                      height: CIRCLE_SIZE,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    accessibilityLabel={
                      `${formatMinutes(
                        totalDurationSeconds,
                      )} dakika, yüzde ${progressPercent} tamamlandı`
                    }
                  >
                    <Svg
                      width={CIRCLE_SIZE}
                      height={CIRCLE_SIZE}
                      viewBox={`0 0 ${CIRCLE_SIZE} ${CIRCLE_SIZE}`}
                      style={{
                        position: 'absolute',
                        transform: [
                          { rotate: '-90deg' },
                        ],
                      }}
                    >
                      <Circle
                        cx={CIRCLE_SIZE / 2}
                        cy={CIRCLE_SIZE / 2}
                        r={CIRCLE_RADIUS}
                        stroke={
                          isDark
                            ? colors.surfaceMuted
                            : colors.primarySoft
                        }
                        strokeWidth={CIRCLE_STROKE}
                        fill="none"
                      />

                      {progress > 0 && (
                        <Circle
                          cx={CIRCLE_SIZE / 2}
                          cy={CIRCLE_SIZE / 2}
                          r={CIRCLE_RADIUS}
                          stroke={activityColor}
                          strokeWidth={
                            CIRCLE_STROKE
                          }
                          strokeLinecap="round"
                          strokeDasharray={
                            `${CIRCLE_CIRCUMFERENCE} ${CIRCLE_CIRCUMFERENCE}`
                          }
                          strokeDashoffset={
                            CIRCLE_CIRCUMFERENCE *
                            (1 - progress)
                          }
                          fill="none"
                        />
                      )}
                    </Svg>

                    <View className="items-center">
                      <YogaIcon
                        size={34}
                        color={activityColor}
                      />

                      <Typography
                        variant="display"
                        className="mt-sm"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        style={{
                          maxWidth: 170,
                        }}
                      >
                        {formatMinutes(
                          totalDurationSeconds,
                        )}{' '}
                        dk
                      </Typography>

                      <Typography
                        variant="bodySmall"
                        tone="muted"
                      >
                        / {dailyGoalMinutes} dk
                      </Typography>

                      <Typography
                        variant="caption"
                        tone="primary"
                        className="mt-sm"
                      >
                        %{progressPercent} tamamlandı
                      </Typography>
                    </View>
                  </View>

                  {!goalProgress.isCompleted && (
                    <Typography variant="caption" tone="muted" className="mt-md text-center">
                      Hedefe kalan: {Math.floor(goalProgress.remainingSeconds / 60)} dk{' '}
                      {goalProgress.remainingSeconds % 60} sn
                    </Typography>
                  )}

                  {goalProgress.isCompleted && (
                    <View className="mt-md flex-row items-center gap-xs">
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={colors.success}
                      />

                      <Typography
                        variant="caption"
                        style={{
                          color: colors.success,
                        }}
                      >
                        Günlük hedefine ulaştın!
                      </Typography>
                    </View>
                  )}
                </View>
              )}

              {/* Daily activity summary */}

              {isDailyDataAvailable && (
                <>
                  <View className="my-lg border-t border-border" />
                  <Typography variant="h3" className="mb-md">
                    Günlük Aktivite Özeti
                  </Typography>

                  <View className="flex-row gap-sm">
                    {/* Calories */}
                    <View
                      className="flex-1 items-center rounded-xl border border-border p-md"
                      style={{ backgroundColor: colors.surfaceMuted, minWidth: 0 }}
                    >
                      <View
                        className="h-11 w-11 items-center justify-center rounded-xl"
                        style={{ backgroundColor: colors.surface }}
                      >
                        <Ionicons name="flame-outline" size={25} color={colors.accent} />
                      </View>
                      <Typography
                        variant="h2"
                        className="mt-sm"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                      >
                        {totalActivities === 0
                          ? '0 kcal'
                          : hasCalorieData
                            ? `${Math.round(totalCalories).toLocaleString('tr-TR')} kcal`
                            : '—'}
                      </Typography>
                      <Typography variant="caption" tone="muted" className="mt-xs text-center">
                        Tahmini Yakılan Kalori
                      </Typography>
                    </View>
                    {/* Activity count */}
                    <View
                      className="flex-1 items-center rounded-xl border border-border p-md"
                      style={{ backgroundColor: colors.surfaceMuted, minWidth: 0 }}
                    >
                      <View
                        className="h-11 w-11 items-center justify-center rounded-xl"
                        style={{ backgroundColor: colors.primarySoft }}
                      >
                        <Ionicons name="fitness-outline" size={25} color={activityColor} />
                      </View>
                      <Typography
                        variant="h2"
                        className="mt-sm"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                      >
                        {totalActivities}
                      </Typography>
                      <Typography variant="caption" tone="muted" className="mt-xs text-center">
                        Aktivite Kaydı
                      </Typography>
                    </View>
                  </View>

                  <View className="mt-sm flex-row gap-sm">
                    {/* Distance */}
                    <View
                      className="flex-1 items-center rounded-xl border border-border p-md"
                      style={{ backgroundColor: colors.surfaceMuted, minWidth: 0 }}
                    >
                      <View
                        className="h-11 w-11 items-center justify-center rounded-xl"
                        style={{ backgroundColor: colors.surface }}
                      >
                        <Ionicons name="navigate-outline" size={25} color={activityColor} />
                      </View>
                      <Typography
                        variant="h2"
                        className="mt-sm"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                      >
                        {totalActivities === 0
                          ? '0 km'
                          : dailySummary.activitiesWithDistance > 0
                            ? `${dailySummary.totalDistanceKm.toLocaleString('tr-TR', { maximumFractionDigits: 3 })} km`
                            : '—'}
                      </Typography>
                      <Typography variant="caption" tone="muted" className="mt-xs text-center">
                        Kaydedilen Mesafe
                      </Typography>
                    </View>
                    {/* Completed activities */}
                    <View
                      className="flex-1 items-center rounded-xl border border-border p-md"
                      style={{ backgroundColor: colors.surfaceMuted, minWidth: 0 }}
                    >
                      <View
                        className="h-11 w-11 items-center justify-center rounded-xl"
                        style={{ backgroundColor: colors.primarySoft }}
                      >
                        <Ionicons name="checkmark-circle-outline" size={25} color={colors.success} />
                      </View>
                      <Typography
                        variant="h2"
                        className="mt-sm"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                      >
                        {`${completedActivities}/${totalActivities}`}
                      </Typography>
                      <Typography variant="caption" tone="muted" className="mt-xs text-center">
                        Tamamlanan Aktivite
                      </Typography>
                    </View>
                  </View>

                  {/* Missing calorie information */}
                  {activitiesWithoutCalories > 0 && (
                    <View className="mt-md flex-row items-start gap-xs">
                      <Ionicons name="information-circle-outline" size={17} color={colors.textMuted} />
                      <Typography variant="caption" tone="muted" className="flex-1">
                        {activitiesWithoutCalories}{' '}
                        aktivite için kalori hesabı bulunmuyor.
                        Bu kayıtlar kalori toplamına dahil edilmedi.
                      </Typography>
                    </View>
                  )}

                  {/* Partial activity information */}
                  {partialActivities > 0 && (
                    <View className="mt-md flex-row items-start gap-xs">
                      <Ionicons name="time-outline" size={17} color={colors.warning} />
                      <Typography variant="caption" tone="muted" className="flex-1">
                        {partialActivities}{' '}kısmi aktivite kaydı bulunuyor.
                      </Typography>
                    </View>
                  )}
                </>
              )}
            </Card>
          </>
        )}

        {/* Daily activity chart */}
        {selectedPeriod === 'daily' && isDailyDataAvailable && (
          <Card padding="md" variant="outlined" className="mb-lg">
            <ActivityStatisticsChart
              data={dailyChartData}
              period="daily"
              metric={selectedMetric}
              onMetricChange={setSelectedMetric}
            />
          </Card>
        )}

        {selectedPeriod === 'weekly' && (
          <>
            {/* Weekly activity chart */}

            <View className="mt-xl">
              <View className="mb-md flex-row items-center justify-between">
                <View className="flex-1 pr-sm">
                  <Typography variant="h2">
                    Haftalık Aktiviten
                  </Typography>

                  <Typography
                    variant="caption"
                    tone="muted"
                    className="mt-xs"
                  >
                    Haftalık aktivite istatistiklerin
                  </Typography>
                </View>

                <Typography
                  variant="caption"
                  tone="primary"
                >
                  {isCurrentWeek
                    ? 'Bu Hafta'
                    : 'Seçilen Hafta'}
                </Typography>
              </View>

              <Card padding="md" variant="outlined">
                {!userId ? (
                  <Typography
                    variant="bodySmall"
                    tone="muted"
                    className="py-lg text-center"
                  >
                    Haftalık aktiviteni görmek için
                    giriş yapmalısın.
                  </Typography>
                ) : weeklyLogsQuery.isLoading ? (
                  <View className="items-center py-xl">
                    <ActivityIndicator
                      color={activityColor}
                    />

                    <Typography
                      variant="caption"
                      tone="muted"
                      className="mt-md"
                    >
                      Haftalık kayıtlar
                      yükleniyor...
                    </Typography>
                  </View>
                ) : weeklyLogsQuery.isError ? (
                  <View className="items-center py-md">
                    <Typography
                      variant="bodySmall"
                      tone="danger"
                      className="text-center"
                    >
                      Haftalık kayıtlar yüklenemedi.
                    </Typography>

                    <Button
                      label="Tekrar Dene"
                      variant="outline"
                      size="sm"
                      className="mt-md"
                      onPress={() => {
                        void weeklyLogsQuery.refetch();
                      }}
                    />
                  </View>
                ) : (
                  <>
                  {/* Weekly activity statistics */}

    <View className="mb-lg">

      {/* First statistics row */}

      <View className="flex-row gap-sm">
        <View
          className="flex-1 items-center rounded-xl border border-border p-md"
          style={{
            backgroundColor: colors.surfaceMuted,
            minWidth: 0,
          }}
        >
          <Ionicons
            name="time-outline"
            size={26}
            color={activityColor}
          />

          <Typography
            variant="h2"
            className="mt-sm"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {formatMinutes(
              weeklySummary.totalDurationSeconds,
            )} dk
          </Typography>

          <Typography
            variant="caption"
            tone="muted"
            className="mt-xs text-center"
          >
            Toplam Egzersiz Süresi
          </Typography>
        </View>

        <View
          className="flex-1 items-center rounded-xl border border-border p-md"
          style={{
            backgroundColor: colors.surfaceMuted,
            minWidth: 0,
          }}
        >
          <Ionicons
            name="flame-outline"
            size={26}
            color={colors.accent}
          />

          <Typography
            variant="h2"
            className="mt-sm"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {weeklySummary.totalActivities === 0
              ? '0 kcal'
              : weeklySummary.activitiesWithCalories > 0
                ? `${Math.round(
                    weeklySummary.totalCaloriesBurned,
                  ).toLocaleString('tr-TR')} kcal`
                : '—'}
          </Typography>

          <Typography
            variant="caption"
            tone="muted"
            className="mt-xs text-center"
          >
            Tahmini Yakılan Kalori
          </Typography>
        </View>
      </View>

      {/* Second statistics row */}

      <View className="mt-sm flex-row gap-sm">
        <View
          className="flex-1 items-center rounded-xl border border-border p-md"
          style={{
            backgroundColor: colors.surfaceMuted,
            minWidth: 0,
          }}
        >
          <Ionicons
            name="fitness-outline"
            size={26}
            color={activityColor}
          />

          <Typography
            variant="h2"
            className="mt-sm"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {weeklySummary.totalActivities}
          </Typography>

          <Typography
            variant="caption"
            tone="muted"
            className="mt-xs text-center"
          >
            Toplam Aktivite
          </Typography>
        </View>

        <View
          className="flex-1 items-center rounded-xl border border-border p-md"
          style={{
            backgroundColor: colors.surfaceMuted,
            minWidth: 0,
          }}
        >
          <Ionicons
            name="navigate-outline"
            size={26}
            color={activityColor}
          />

          <Typography
            variant="h2"
            className="mt-sm"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {weeklySummary.totalActivities === 0
              ? '0 km'
              : weeklySummary.activitiesWithDistance > 0
                ? `${weeklySummary.totalDistanceKm.toLocaleString(
                    'tr-TR',
                    {
                      maximumFractionDigits: 3,
                    },
                  )} km`
                : '—'}
          </Typography>

          <Typography
            variant="caption"
            tone="muted"
            className="mt-xs text-center"
          >
            Kaydedilen Mesafe
          </Typography>
        </View>
      </View>

      {/* Third statistics row */}

      <View className="mt-sm flex-row gap-sm">
        <View
          className="flex-1 items-center rounded-xl border border-border p-md"
          style={{
            backgroundColor: colors.surfaceMuted,
            minWidth: 0,
          }}
        >
          <Ionicons
            name="calendar-outline"
            size={26}
            color={activityColor}
          />

          <Typography
            variant="h2"
            className="mt-sm"
          >
            {weeklySummary.activeDays}/7
          </Typography>

          <Typography
            variant="caption"
            tone="muted"
            className="mt-xs text-center"
          >
            Aktif Gün
          </Typography>
        </View>

        <View
          className="flex-1 items-center rounded-xl border border-border p-md"
          style={{
            backgroundColor: colors.surfaceMuted,
            minWidth: 0,
          }}
        >
          <Ionicons
            name="checkmark-circle-outline"
            size={26}
            color={colors.success}
          />

          <Typography
            variant="h2"
            className="mt-sm"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {weeklySummary.completedActivities}/
            {weeklySummary.totalActivities}
          </Typography>

          <Typography
            variant="caption"
            tone="muted"
            className="mt-xs text-center"
          >
            Tamamlanan Aktivite
          </Typography>
        </View>
      </View>

      {/* Missing calorie information */}

      {weeklySummary.activitiesWithoutCalories > 0 && (
        <View className="mt-md flex-row items-start gap-xs">
          <Ionicons
            name="information-circle-outline"
            size={17}
            color={colors.textMuted}
          />

          <Typography
            variant="caption"
            tone="muted"
            className="flex-1"
          >
            {weeklySummary.activitiesWithoutCalories}{' '}
            aktivite için kalori hesabı bulunmuyor.
            Bu kayıtlar kalori toplamına dahil edilmedi.
          </Typography>
        </View>
      )}

      {/* Partial activity information */}

      {weeklySummary.partialActivities > 0 && (
        <View className="mt-md flex-row items-start gap-xs">
          <Ionicons
            name="time-outline"
            size={17}
            color={colors.warning}
          />

          <Typography
            variant="caption"
            tone="muted"
            className="flex-1"
          >
            {weeklySummary.partialActivities}{' '}
            kısmi aktivite kaydı bulunuyor.
          </Typography>
        </View>
      )}

    </View>

    <View className="mb-lg border-t border-border" />

                    <ActivityStatisticsChart
                      data={weeklyChartData}
                      period="weekly"
                      metric={selectedMetric}
                      onMetricChange={setSelectedMetric}
                    />
                  </>
                )}
              </Card>
            </View>
          </>
        )}

        {selectedPeriod === 'monthly' && (
          <>
            {/* Monthly activity statistics */}
            <View className="mt-xl">
              <View className="mb-md flex-row items-center justify-between">
                <Typography variant="h2" className="flex-1">Aylık Aktiviten</Typography>
                <Typography variant="caption" tone="primary">
                  {isCurrentMonth ? 'Bu Ay' : 'Seçilen Ay'}
                </Typography>
              </View>
              <View className="mb-md flex-row items-center justify-between">
                <Pressable
                  onPress={() => setSelectedMonthKey((key) => shiftActivityPeriod('monthly', key, -1, todayKey))}
                  accessibilityRole="button"
                  accessibilityLabel="Önceki ay"
                  className="h-11 w-11 items-center justify-center rounded-full bg-surface"
                >
                  <Ionicons name="chevron-back" size={20} color={colors.text} />
                </Pressable>
                <Typography variant="label" className="flex-1 text-center">{monthLabel}</Typography>
                <Pressable
                  onPress={() => setSelectedMonthKey((key) => shiftActivityPeriod('monthly', key, 1, todayKey))}
                  disabled={isCurrentMonth}
                  accessibilityRole="button"
                  accessibilityLabel="Sonraki ay"
                  accessibilityState={{ disabled: isCurrentMonth }}
                  className="h-11 w-11 items-center justify-center rounded-full bg-surface"
                  style={{ opacity: isCurrentMonth ? 0.4 : 1 }}
                >
                  <Ionicons name="chevron-forward" size={20} color={colors.text} />
                </Pressable>
              </View>
              <Card padding="md" variant="outlined">
                {!userId ? (
                  <Typography variant="bodySmall" tone="muted" className="py-lg text-center">
                    Aylık aktiviteni görmek için giriş yapmalısın.
                  </Typography>
                ) : monthlyLogsQuery.isLoading ? (
                  <View className="items-center py-xl">
                    <ActivityIndicator color={activityColor} />
                    <Typography variant="caption" tone="muted" className="mt-md">
                      Aylık kayıtlar yükleniyor...
                    </Typography>
                  </View>
                ) : monthlyLogsQuery.isError ? (
                  <View className="items-center py-md">
                    <Typography variant="bodySmall" tone="danger" className="text-center">
                      Aylık kayıtlar yüklenemedi.
                    </Typography>
                    <Button label="Tekrar Dene" variant="outline" size="sm" className="mt-md"
                      onPress={() => { void monthlyLogsQuery.refetch(); }} />
                  </View>
                ) : (
                  <View>

                    {/* First statistics row */}

                    <View className="flex-row gap-sm">
                      <View
                        className="flex-1 items-center rounded-xl border border-border p-md"
                        style={{
                          backgroundColor: colors.surfaceMuted,
                          minWidth: 0,
                        }}
                      >
                        <Ionicons
                          name="time-outline"
                          size={26}
                          color={activityColor}
                        />

                        <Typography
                          variant="h2"
                          className="mt-sm"
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.75}
                        >
                          {formatMinutes(
                            monthlySummary.totalDurationSeconds,
                          )} dk
                        </Typography>

                        <Typography
                          variant="caption"
                          tone="muted"
                          className="mt-xs text-center"
                        >
                          Toplam Egzersiz Süresi
                        </Typography>
                      </View>

                      <View
                        className="flex-1 items-center rounded-xl border border-border p-md"
                        style={{
                          backgroundColor: colors.surfaceMuted,
                          minWidth: 0,
                        }}
                      >
                        <Ionicons
                          name="flame-outline"
                          size={26}
                          color={colors.accent}
                        />

                        <Typography
                          variant="h2"
                          className="mt-sm"
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.75}
                        >
                          {monthlySummary.totalActivities === 0
                            ? '0 kcal'
                            : monthlySummary.activitiesWithCalories > 0
                              ? `${Math.round(
                                  monthlySummary.totalCaloriesBurned,
                                ).toLocaleString('tr-TR')} kcal`
                              : '—'}
                        </Typography>

                        <Typography
                          variant="caption"
                          tone="muted"
                          className="mt-xs text-center"
                        >
                          Tahmini Yakılan Kalori
                        </Typography>
                      </View>
                    </View>

                    {/* Second statistics row */}

                    <View className="mt-sm flex-row gap-sm">
                      <View
                        className="flex-1 items-center rounded-xl border border-border p-md"
                        style={{
                          backgroundColor: colors.surfaceMuted,
                          minWidth: 0,
                        }}
                      >
                        <Ionicons
                          name="fitness-outline"
                          size={26}
                          color={activityColor}
                        />

                        <Typography
                          variant="h2"
                          className="mt-sm"
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.75}
                        >
                          {monthlySummary.totalActivities}
                        </Typography>

                        <Typography
                          variant="caption"
                          tone="muted"
                          className="mt-xs text-center"
                        >
                          Toplam Aktivite
                        </Typography>
                      </View>

                      <View
                        className="flex-1 items-center rounded-xl border border-border p-md"
                        style={{
                          backgroundColor: colors.surfaceMuted,
                          minWidth: 0,
                        }}
                      >
                        <Ionicons
                          name="navigate-outline"
                          size={26}
                          color={activityColor}
                        />

                        <Typography
                          variant="h2"
                          className="mt-sm"
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.75}
                        >
                          {monthlySummary.totalActivities === 0
                            ? '0 km'
                            : monthlySummary.activitiesWithDistance > 0
                              ? `${monthlySummary.totalDistanceKm.toLocaleString(
                                  'tr-TR',
                                  {
                                    maximumFractionDigits: 3,
                                  },
                                )} km`
                              : '—'}
                        </Typography>

                        <Typography
                          variant="caption"
                          tone="muted"
                          className="mt-xs text-center"
                        >
                          Kaydedilen Mesafe
                        </Typography>
                      </View>
                    </View>

                    {/* Third statistics row */}

                    <View className="mt-sm flex-row gap-sm">
                      <View
                        className="flex-1 items-center rounded-xl border border-border p-md"
                        style={{
                          backgroundColor: colors.surfaceMuted,
                          minWidth: 0,
                        }}
                      >
                        <Ionicons
                          name="calendar-outline"
                          size={26}
                          color={activityColor}
                        />

                        <Typography
                          variant="h2"
                          className="mt-sm"
                        >
                          {monthlySummary.activeDays}/{parseLocalDate(monthlyDateRange.endDate).getDate()}
                        </Typography>

                        <Typography
                          variant="caption"
                          tone="muted"
                          className="mt-xs text-center"
                        >
                          Aktif Gün
                        </Typography>
                      </View>

                      <View
                        className="flex-1 items-center rounded-xl border border-border p-md"
                        style={{
                          backgroundColor: colors.surfaceMuted,
                          minWidth: 0,
                        }}
                      >
                        <Ionicons
                          name="checkmark-circle-outline"
                          size={26}
                          color={colors.success}
                        />

                        <Typography
                          variant="h2"
                          className="mt-sm"
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.75}
                        >
                          {monthlySummary.completedActivities}/
                          {monthlySummary.totalActivities}
                        </Typography>

                        <Typography
                          variant="caption"
                          tone="muted"
                          className="mt-xs text-center"
                        >
                          Tamamlanan Aktivite
                        </Typography>
                      </View>
                    </View>

                    {/* Missing calorie information */}

                    {monthlySummary.activitiesWithoutCalories > 0 && (
                      <View className="mt-md flex-row items-start gap-xs">
                        <Ionicons
                          name="information-circle-outline"
                          size={17}
                          color={colors.textMuted}
                        />

                        <Typography
                          variant="caption"
                          tone="muted"
                          className="flex-1"
                        >
                          {monthlySummary.activitiesWithoutCalories}{' '}
                          aktivite için kalori hesabı bulunmuyor.
                          Bu kayıtlar kalori toplamına dahil edilmedi.
                        </Typography>
                      </View>
                    )}

                    {/* Partial activity information */}

                    {monthlySummary.partialActivities > 0 && (
                      <View className="mt-md flex-row items-start gap-xs">
                        <Ionicons
                          name="time-outline"
                          size={17}
                          color={colors.warning}
                        />

                        <Typography
                          variant="caption"
                          tone="muted"
                          className="flex-1"
                        >
                          {monthlySummary.partialActivities}{' '}
                          kısmi aktivite kaydı bulunuyor.
                        </Typography>
                      </View>
                    )}

                    {/* Monthly activity chart */}

                    <View className="my-lg border-t border-border" />

                    <ActivityStatisticsChart
                      data={monthlyChartData}
                      period="monthly"
                      metric={selectedMetric}
                      onMetricChange={setSelectedMetric}
                    />

                  </View>
                )}
              </Card>
            </View>
          </>
        )}

        {/* Add activity action */}

        <Button
          label="Aktivite Ekle"
          size="lg"
          fullWidth
          disabled={!userId}
          onPress={() =>
            setIsAddModalOpen(true)
          }
        />

        {selectedPeriod === 'daily' && (
          <>
            {/* Activity history */}

            <ActivityHistory
              selectedDate={selectedDate}
            />
          </>
        )}
      </ScrollView>

      {/* Add Activity Modal */}

      <AddActivityModal
        visible={isAddModalOpen}
        onClose={() =>
          setIsAddModalOpen(false)
        }
      />
    </>
  );
}