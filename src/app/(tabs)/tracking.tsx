import {
  WaterGlassIcon,
  WellnessFlameIcon,
  YogaIcon,
} from '@/components/icons/DisciplineIcons';
import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { AchievementBadge } from '@/features/tracking/components/AchievementBadge';
import { ActivityGoalCard } from '@/features/tracking/components/ActivityGoalCard';
import {
  WeeklyActivityChart,
  type ActivityChartItem,
} from '@/features/tracking/components/WeeklyActivityChart';
import {
  ACHIEVEMENTS,
  TOTAL_ACHIEVEMENTS,
} from '@/features/tracking/constants/achievements';
import { useActivityGoalQuery } from '@/features/tracking/queries/activity-goal-queries';
import { useActivityLogsQuery } from '@/features/tracking/queries/activity-queries';
import {
  useWaterGoalQuery,
  useWaterLogsQuery,
} from '@/features/tracking/queries/water-queries';
import type { ActivityLogWithType } from '@/features/tracking/types/activity';
import { getActivityDateRange } from '@/features/tracking/utils/activity-date-utils';
import { calculateActivityGoalProgress, resolveActivityGoalMinutes } from '@/features/tracking/utils/activity-goal';
import {
  buildMonthlyChartData,
  buildWeeklyChartData,
  calculateActivitySummary,
  filterActivitiesByDateRange,
} from '@/features/tracking/utils/activity-statistics';
import { useAuth } from '@/providers/auth-provider';
import { useTheme } from '@/providers/theme-provider';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

type IconName = keyof typeof Ionicons.glyphMap;

type ProgressItem = {
  title: string;
  value: string;
  progress: number;
  icon: IconName;
  color: string;
  softColor: string;
};

type QuickAction = {
  title: string;
  subtitle?: string;
  icon: IconName;
  color: string;
  customIcon?: 'waterGlass';
};

const WEEKDAYS = [
  'Pzt',
  'Sal',
  'Çar',
  'Per',
  'Cum',
  'Cmt',
  'Paz',
];

const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

type ActivityPeriod = 'week' | 'lastWeek' | 'month' | 'threeMonths';

function formatLocalDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function getMonday(date: Date): Date {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

function getPeriodAnchor(today: Date, period: ActivityPeriod): string {
  const date = new Date(today);
  if (period === 'lastWeek') date.setDate(date.getDate() - 7);
  return formatLocalDate(date);
}

function getChartRange(today: Date, period: ActivityPeriod) {
  const todayKey = formatLocalDate(today);
  const anchor = getPeriodAnchor(today, period);
  if (period === 'threeMonths') {
    return {
      startDate: formatLocalDate(new Date(today.getFullYear(), today.getMonth() - 2, 1)),
      endDate: todayKey,
    };
  }
  const range = getActivityDateRange(period === 'month' ? 'monthly' : 'weekly', anchor);
  return { ...range, endDate: range.endDate > todayKey ? todayKey : range.endDate };
}

function getActivityChartData(
  today: Date,
  period: ActivityPeriod,
  logs: readonly ActivityLogWithType[],
): ActivityChartItem[] {
  const anchor = getPeriodAnchor(today, period);
  if (period === 'week' || period === 'lastWeek') {
    return buildWeeklyChartData(logs, anchor).map((item) => ({
      date: item.startDate,
      label: item.label,
      minutes: item.durationMinutes,
    }));
  }
  if (period === 'month') {
    return buildMonthlyChartData(logs, anchor).map((item, index) => ({
      date: item.startDate,
      label: `${index + 1}. Hafta`,
      minutes: item.durationMinutes,
    }));
  }
  return [2, 1, 0].map((monthsAgo) => {
    const date = new Date(today.getFullYear(), today.getMonth() - monthsAgo, 1);
    const range = getActivityDateRange('monthly', formatLocalDate(date));
    const summary = calculateActivitySummary(filterActivitiesByDateRange(logs, range));
    return {
      date: range.startDate,
      label: MONTHS[date.getMonth()],
      minutes: summary.totalDurationMinutes,
    };
  });
}

function formatActivityDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (seconds === 0) return '0 dk';
  if (minutes === 0) return `${remainder} sn`;
  return remainder ? `${minutes} dk ${remainder} sn` : `${minutes} dk`;
}

const ACTIVITY_PERIODS: { value: ActivityPeriod; label: string }[] = [
  { value: 'week', label: 'Bu Hafta' },
  { value: 'lastWeek', label: 'Geçen Hafta' },
  { value: 'month', label: 'Bu Ay' },
  { value: 'threeMonths', label: 'Son 3 Ay' },
];

// Geçici değerler. Gerçek veriler daha sonra bağlanacak.
const progressItems: ProgressItem[] = [
  {
    title: 'Su',
    value: '0 / 2.000 ml',
    progress: 0,
    icon: 'water',
    color: '#67ACCD',
    softColor: '#E4F2F9',
  },
  {
    title: 'Beslenme',
    value: '0 / 2.200 kcal',
    progress: 0,
    icon: 'restaurant',
    color: '#E7A17B',
    softColor: '#FAE9DF',
  },
  {
    title: 'Egzersiz',
    value: '—',
    progress: 0,
    icon: 'fitness-outline',
    color: '#91B19A',
    softColor: '#E6F0E7',
  },
  {
    title: 'Hedefler',
    value: '0 / 0 tamamlandı',
    progress: 0,
    icon: 'stats-chart',
    color: '#AA8CB8',
    softColor: '#F0E8F4',
  },
];

const quickActions: QuickAction[] = [
  {
    title: '+ Su Ekle',
    icon: 'water-outline',
    customIcon: 'waterGlass',
    color: '#67ACCD',
  },
  {
    title: 'Öğün Ekle',
    subtitle: '(Fotoğrafla)',
    icon: 'camera-outline',
    color: '#4F6F64',
  },
  {
    title: 'Aktivite Ekle',
    icon: 'barbell-outline',
    color: '#4F6F64',
  },
  {
    title: 'İyi Oluş',
    icon: 'add-circle-outline',
    color: '#6E7772',
  },
];

export default function TrackingScreen() {
  const { colors, mode } = useTheme();
  const isDark = mode === 'dark';

  const { user } = useAuth();
  const userId = user?.id;
  const todayKey = formatLocalDate(new Date());
  const today = useMemo(() => {
    const [year, month, day] = todayKey.split('-').map(Number);
    return new Date(year, month - 1, day);
  }, [todayKey]);
  const [requestedDate, setRequestedDate] = useState<string | null>(null);
  const [activityPeriod, setActivityPeriod] = useState<ActivityPeriod>('week');
  const [isPeriodMenuOpen, setIsPeriodMenuOpen] = useState(false);
  const weekStartKey = formatLocalDate(getMonday(today));
  const selectedDate = requestedDate && requestedDate >= weekStartKey && requestedDate <= todayKey
    ? requestedDate : todayKey;

  const waterLogsQuery = useWaterLogsQuery(userId, selectedDate, selectedDate);
  const waterGoalQuery = useWaterGoalQuery(userId);
  const activityGoalQuery = useActivityGoalQuery(userId);
  const dailyActivityQuery = useActivityLogsQuery(userId, selectedDate, selectedDate);
  const chartRange = getChartRange(today, activityPeriod);
  const chartQuery = useActivityLogsQuery(userId, chartRange.startDate, chartRange.endDate);

  const dailyWater = (waterLogsQuery.data ?? []).reduce((total, log) => total + log.amount_ml, 0);
  const dailyWaterGoal = waterGoalQuery.data?.daily_goal_ml ?? 2000;
  const waterProgress = dailyWaterGoal > 0 ? Math.round(dailyWater / dailyWaterGoal * 100) : 0;
  const dailyActivity = calculateActivitySummary(dailyActivityQuery.data ?? []);
  const dailyActivityGoal = resolveActivityGoalMinutes(activityGoalQuery.data?.daily_goal_minutes);
  const activityProgress = calculateActivityGoalProgress(dailyActivity.totalDurationSeconds, dailyActivityGoal).percentage;
  const waterUnavailable = !userId || waterLogsQuery.isPending || waterGoalQuery.isPending || waterLogsQuery.isError || waterGoalQuery.isError;
  const activityUnavailable = !userId || dailyActivityQuery.isPending || dailyActivityQuery.isError || activityGoalQuery.isPending || activityGoalQuery.isError;
  const chartUnavailable = !userId || chartQuery.isPending || chartQuery.isError;

  function getProgressValue(item: ProgressItem): string {
    if (item.title === 'Su') {
      if (!userId || waterLogsQuery.isError || waterGoalQuery.isError) return 'Veri alınamadı';
      if (waterLogsQuery.isPending || waterGoalQuery.isPending) return 'Yükleniyor...';
      return `${dailyWater.toLocaleString('tr-TR')} / ${dailyWaterGoal.toLocaleString('tr-TR')} ml`;
    }
    if (item.title === 'Egzersiz') {
      if (!userId || dailyActivityQuery.isError || activityGoalQuery.isError) return 'Veri alınamadı';
      if (dailyActivityQuery.isPending || activityGoalQuery.isPending) return 'Yükleniyor...';
      return `${formatActivityDuration(dailyActivity.totalDurationSeconds)} / ${dailyActivityGoal} dk`;
    }
    return item.value;
  }

  function getProgressPercent(item: ProgressItem): number | null {
    if (item.title === 'Su') return waterUnavailable ? null : waterProgress;
    if (item.title === 'Egzersiz') return activityUnavailable ? null : activityProgress;
    return item.progress;
  }

  const selectedPeriodLabel = ACTIVITY_PERIODS.find((period) => period.value === activityPeriod)?.label ?? 'Bu Hafta';
  const weekDays = useMemo(() => {
    const monday = getMonday(today);
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      return { label: WEEKDAYS[index], day: date.getDate(), dateKey: formatLocalDate(date) };
    });
  }, [today]);

  const activityChartData = useMemo(
    () => getActivityChartData(today, activityPeriod, chartQuery.data ?? []),
    [today, activityPeriod, chartQuery.data],
  );
  const chartSummary = calculateActivitySummary(chartQuery.data ?? []);

  const activityTitle =
    activityPeriod === 'month'
      ? 'Bu Aydaki Aktiviten'
      : activityPeriod === 'threeMonths'
        ? 'Son 3 Aylık Aktiviten'
        : activityPeriod === 'lastWeek'
          ? 'Geçen Haftaki Aktiviten'
          : 'Bu Haftaki Aktiviten';

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-md pb-2xl pt-md"
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View className="mb-md flex-row items-center justify-between">
        <View className="flex-1 pr-sm">
          <Typography variant="h1">
            Takip
          </Typography>

          <Typography
            variant="caption"
            tone="muted"
            className="mt-xs"
          >
            Günlük alışkanlıklarını takip et, gelişimini gör.
          </Typography>
        </View>

        <View
          className="h-11 w-11 items-center justify-center rounded-full border"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
          }}
        >
          <Ionicons
            name="calendar-outline"
            size={22}
            color={colors.text}
          />
        </View>
      </View>

      {/* Weekly date strip */}
      <View className="mb-md flex-row items-center gap-xs">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bugüne dön"
          accessibilityState={{ selected: selectedDate === todayKey }}
          onPress={() => setRequestedDate(null)}
          className="items-center justify-center"
          style={{
            height: 48,
            minWidth: 62,
            paddingHorizontal: 8,
            borderRadius: 14,
            backgroundColor: selectedDate === todayKey ? colors.primary : colors.surface,
          }}
        >
          <Typography
            variant="caption"
            style={{
              color: selectedDate === todayKey
                ? (isDark ? colors.background : '#FFFFFF')
                : colors.text,
              fontFamily: 'Manrope_600SemiBold',
              fontSize: 11,
            }}
          >
            Bugün
          </Typography>
        </Pressable>

        <View className="flex-1 flex-row gap-xs">
          {weekDays.map((day) => (
            <Pressable
              key={day.dateKey}
              accessibilityRole="button"
              accessibilityLabel={`${day.day} ${day.label}`}
              accessibilityState={{ selected: selectedDate === day.dateKey, disabled: day.dateKey > todayKey }}
              disabled={day.dateKey > todayKey}
              onPress={() => setRequestedDate(day.dateKey === todayKey ? null : day.dateKey)}
              className="flex-1 items-center justify-center"
              style={{
                height: 48,
                minWidth: 0,
                borderRadius: 11,
                borderWidth: 1,
                opacity: day.dateKey > todayKey ? 0.45 : 1,
                backgroundColor: selectedDate === day.dateKey
                  ? colors.primarySoft
                  : colors.surface,
                borderColor: selectedDate === day.dateKey
                  ? colors.primary
                  : colors.border,
              }}
            >
              <Typography
                variant="caption"
                tone={selectedDate === day.dateKey ? 'default' : 'muted'}
                style={{
                  fontSize: 9,
                  lineHeight: 14,
                }}
              >
                {day.label}
              </Typography>

              <Typography
                variant="caption"
                style={{
                  fontSize: 12,
                  lineHeight: 17,
                  fontFamily: selectedDate === day.dateKey
                    ? 'Manrope_700Bold'
                    : 'Manrope_500Medium',
                }}
              >
                {day.day}
              </Typography>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Daily streak */}
      <Card
        padding="md"
        className="mb-lg"
        style={{
          borderRadius: 16,
          backgroundColor: isDark
            ? '#40372F'
            : '#F9EFE5',
        }}
      >
        <View className="flex-row items-center gap-md">
          <View
            className="h-12 w-12 items-center justify-center rounded-xl"
            style={{
              backgroundColor: isDark
                ? '#594335'
                : '#FFF3E4',
            }}
          >
            <WellnessFlameIcon size={30} />
          </View>

          <View className="flex-1">
            <Typography variant="h3">
              Günlük Seri
            </Typography>

            <Typography
              variant="caption"
              tone="muted"
            >
              İlk serini oluşturmaya başla.
            </Typography>
          </View>

          <Ionicons
            name="chevron-forward"
            size={20}
            color={colors.text}
          />
        </View>
      </Card>

      {/* Daily progress */}
      <Typography
        variant="h2"
        className="mb-sm"
      >
        {selectedDate === todayKey ? 'Günlük İlerleme' : `${selectedDate.split('-').reverse().join('.')} İlerlemesi`}
      </Typography>

      <View className="mb-lg flex-row flex-wrap justify-between gap-y-sm">
        {progressItems.map((item) => {
          const percent = getProgressPercent(item);
          const Container = item.title === 'Egzersiz' ? Pressable : View;
          return (
          <Container
            key={item.title}
            {...(item.title === 'Egzersiz' ? {
              accessibilityRole: 'button' as const,
              accessibilityLabel: 'Aktivite detaylarını aç',
              onPress: () => router.push('/tracking/activity'),
            } : {})}
            style={{ width: '49%' }}
          >
            <Card
              padding="sm"
              variant="outlined"
              style={{
                borderRadius: 14,
                minHeight: 89,
                justifyContent: 'center',
              }}
            >
              <View className="flex-row items-center gap-sm">
                <View
                  className="items-center justify-center"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    backgroundColor: isDark
                      ? colors.surfaceMuted
                      : item.softColor,
                  }}
                >
                  {item.title === 'Egzersiz' ? (
                    <YogaIcon
                      size={25}
                      color={item.color}
                    />
                  ) : (
                    <Ionicons
                      name={item.icon}
                      size={20}
                      color={item.color}
                    />
                  )}
                </View>

                <View className="flex-1">
                  <Typography
                    variant="label"
                    numberOfLines={1}
                    style={{
                      fontSize: 12,
                      lineHeight: 17,
                    }}
                  >
                    {item.title}
                  </Typography>

                  <Typography
                    variant="caption"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                    style={{
                      fontSize: 10,
                      lineHeight: 15,
                    }}
                  >
                    {getProgressValue(item)}
                  </Typography>
                </View>
              </View>

              {/* Progress bar */}
              <View className="mt-sm flex-row items-center gap-sm">
                <View
                  className="flex-1 overflow-hidden rounded-full"
                  style={{
                    height: 6,
                    backgroundColor: isDark
                      ? colors.surfaceMuted
                      : item.softColor,
                  }}
                >
                  <View
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(0, percent ?? 0))}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </View>

                <Typography
                  variant="caption"
                  tone="muted"
                  style={{
                    fontSize: 10,
                    minWidth: 24,
                    textAlign: 'right',
                  }}
                >
                  {percent === null ? '—' : `%${percent}`}
                </Typography>
              </View>
            </Card>
          </Container>
          );
        })}
      </View>

      <ActivityGoalCard key={userId ?? 'signed-out'} />

      {/* Quick records */}
      <Typography
        variant="h2"
        className="mb-sm"
      >
        Hızlı Kayıt
      </Typography>

      <View className="flex-row gap-sm">
        {quickActions.map((action) => (
          <Pressable
            key={action.title}
  accessibilityRole="button"
  accessibilityLabel={action.title}
disabled={
  action.title !== '+ Su Ekle' &&
  action.title !== 'Aktivite Ekle'
}
onPress={() => {
  if (action.title === '+ Su Ekle') {
    router.push('/tracking/water');
  } else if (action.title === 'Aktivite Ekle') {
    router.push('/tracking/activity');
  }
}}
  className="flex-1"

          >
            <Card
              padding="sm"
              variant="outlined"
              style={{
                minHeight: 90,
                borderRadius: 13,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  height: 36,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {action.customIcon === 'waterGlass' ? (
                  <WaterGlassIcon
                    size={29}
                    color={action.color}
                  />
                ) : (
                  <Ionicons
                    name={action.icon}
                    size={25}
                    color={
                      isDark
                        ? colors.textMuted
                        : action.color
                    }
                  />
                )}
              </View>

              <Typography
                variant="caption"
                className="mt-xs text-center"
                style={{
                  fontSize: 10,
                  lineHeight: 14,
                }}
              >
                {action.title}
              </Typography>

              {action.subtitle && (
                <Typography
                  variant="caption"
                  tone="muted"
                  className="text-center"
                  style={{
                    fontSize: 9,
                    lineHeight: 12,
                  }}
                >
                  {action.subtitle}
                </Typography>
              )}
            </Card>
          </Pressable>
        ))}
      </View>

      {/* Weekly activity */}
      <View className="mt-lg">
        <View className="mb-md flex-row items-center justify-between">
          <Typography variant="h2" className="flex-1">
            {activityTitle}
          </Typography>

          <Pressable
            onPress={() => setIsPeriodMenuOpen((previous) => !previous)}
            accessibilityRole="button"
            accessibilityLabel="Aktivite dönemi seç"
            accessibilityState={{ expanded: isPeriodMenuOpen }}
            className="flex-row items-center gap-xs rounded-lg px-sm py-sm"
            style={{ backgroundColor: colors.surface }}
          >
            <Typography variant="caption" tone="muted">
              {selectedPeriodLabel}
            </Typography>

            <Ionicons
              name={isPeriodMenuOpen ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={colors.textMuted}
            />
          </Pressable>
        </View>

        {isPeriodMenuOpen && (
          <Card padding="sm" variant="outlined" className="mb-sm">
            {ACTIVITY_PERIODS.map((period) => (
              <Pressable
                key={period.value}
                onPress={() => {
                  setActivityPeriod(period.value);
                  setIsPeriodMenuOpen(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: activityPeriod === period.value }}
                className="flex-row items-center justify-between rounded-lg px-md py-sm"
                style={{
                  backgroundColor:
                    activityPeriod === period.value
                      ? colors.primarySoft
                      : colors.surface,
                }}
              >
                <Typography variant="bodySmall">{period.label}</Typography>
                {activityPeriod === period.value && (
                  <Ionicons name="checkmark" size={18} color={colors.primary} />
                )}
              </Pressable>
            ))}
          </Card>
        )}

        <Card
          padding="md"
          variant="outlined"
          style={{
            borderRadius: 16,
          }}
        >
          {chartUnavailable ? (
            <View className="items-center gap-sm py-lg">
              <Typography variant="caption" tone="muted">
                {!userId || chartQuery.isError ? 'Aktivite verileri alınamadı.' : 'Aktivite verileri yükleniyor...'}
              </Typography>
              {userId && chartQuery.isError ? (
                <Pressable accessibilityRole="button" onPress={() => { void chartQuery.refetch(); }}>
                  <Typography variant="label" tone="primary">Tekrar Dene</Typography>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <>
              <WeeklyActivityChart data={activityChartData} />
              <Typography variant="caption" tone="muted" className="mt-md text-center">
                {chartSummary.totalActivities === 0
                  ? 'Bu dönemde aktivite kaydı bulunmuyor.'
                  : `Toplam ${formatActivityDuration(chartSummary.totalDurationSeconds)} · ${chartSummary.totalActivities} aktivite`}
              </Typography>
            </>
          )}
        </Card>
      </View>

      {/* Achievements */}
      <View className="mt-lg">
        <View className="mb-md flex-row items-center justify-between">
          <View className="flex-1">
            <Typography variant="h2">Başarıların</Typography>
            <Typography variant="caption" tone="muted">
              0 / {TOTAL_ACHIEVEMENTS} kazanıldı
            </Typography>
          </View>

          <Pressable
            onPress={() => router.push('/tracking/achievements')}
            accessibilityRole="button"
            accessibilityLabel="Tüm başarıları gör"
            className="flex-row items-center gap-xs rounded-lg px-sm py-sm"
          >
            <Typography variant="caption" tone="primary">
              Tümünü Gör
            </Typography>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={colors.primary}
            />
          </Pressable>
        </View>

        <View className="flex-row gap-sm">
          {ACHIEVEMENTS.filter((achievement) =>
            ['first-step', 'seven-day-streak', 'water-friend'].includes(
              achievement.id,
            ),
          ).map((achievement) => (
            <AchievementBadge
              key={achievement.id}
              title={achievement.title}
              description={achievement.description}
              icon={achievement.icon as IconName}
              color={achievement.color}
              backgroundColor={achievement.backgroundColor}
              unlocked={false}
            />
          ))}
        </View>
      </View>

    </ScrollView>
  );
}
