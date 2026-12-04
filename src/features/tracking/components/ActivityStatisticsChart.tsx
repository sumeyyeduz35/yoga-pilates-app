import { useMemo, useState } from 'react';

import {
    ScrollView,
    View,
} from 'react-native';

import Svg, {
    Line,
    Rect,
    Text as SvgText,
} from 'react-native-svg';

import { Typography } from '@/components/ui/Typography';

import {
    ActivityStatisticsMetricSelector,
} from '@/features/tracking/components/ActivityStatisticsMetricSelector';

import type {
    ActivityStatisticsChartItem,
    ActivityStatisticsMetric,
    ActivityStatisticsPeriod,
} from '@/features/tracking/types/activity-statistics';

import { useTheme } from '@/providers/theme-provider';

// =========================================================
// Component Types
// =========================================================

type ActivityStatisticsChartProps = {
  data: readonly ActivityStatisticsChartItem[];
  period: ActivityStatisticsPeriod;
  metric: ActivityStatisticsMetric;
  onMetricChange: (
    metric: ActivityStatisticsMetric,
  ) => void;
};

type MetricConfig = {
  title: string;
  unit: string;
  maximumFractionDigits: number;
  minimumStep: number;
};

type ChartPoint = {
  id: string;
  label: string;
  value: number | null;
};

// =========================================================
// Chart Configuration
// =========================================================

const CHART_HEIGHT = 180;
const CHART_PADDING_TOP = 24;
const CHART_PADDING_BOTTOM = 12;

const AXIS_WIDTH = 48;
const MAX_TICKS = 4;

const DEFAULT_WIDTH = 320;

const METRIC_CONFIG: Record<
  ActivityStatisticsMetric,
  MetricConfig
> = {
  duration: {
    title: 'Egzersiz Süresi',
    unit: 'dk',
    maximumFractionDigits: 2,
    minimumStep: 0.01,
  },

  calories: {
    title: 'Tahmini Yakılan Kalori',
    unit: 'kcal',
    maximumFractionDigits: 2,
    minimumStep: 0.01,
  },

  count: {
    title: 'Aktivite Sayısı',
    unit: 'adet',
    maximumFractionDigits: 0,
    minimumStep: 1,
  },

  distance: {
    title: 'Kaydedilen Mesafe',
    unit: 'km',
    maximumFractionDigits: 3,
    minimumStep: 0.001,
  },
};

const PERIOD_DESCRIPTIONS: Record<
  ActivityStatisticsPeriod,
  string
> = {
  daily:
    'Aktivite türlerine göre günlük dağılım.',

  weekly:
    'Haftanın günlerine göre dağılım.',

  monthly:
    'Ayın tarih aralıklarına göre dağılım.',
};

const EMPTY_MESSAGES: Record<
  ActivityStatisticsPeriod,
  string
> = {
  daily:
    'Bu gün için henüz aktivite kaydı bulunmuyor.',

  weekly:
    'Bu hafta için henüz aktivite kaydı bulunmuyor.',

  monthly:
    'Bu ay için henüz aktivite kaydı bulunmuyor.',
};

// =========================================================
// Chart Utilities
// =========================================================

function getMetricValue(
  item: ActivityStatisticsChartItem,
  metric: ActivityStatisticsMetric,
): number | null {
  let value: number | null;

  switch (metric) {
    case 'duration':
      value = item.durationMinutes;
      break;

    case 'calories':
      value = item.caloriesBurned;
      break;

    case 'count':
      value = item.totalActivities;
      break;

    case 'distance':
      value = item.distanceKm;
      break;
  }

  if (
    value === null ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    return null;
  }

  return value;
}

function formatMetricValue(
  value: number,
  maximumFractionDigits: number,
): string {
  return value.toLocaleString('tr-TR', {
    maximumFractionDigits,
  });
}

function calculateAxisStep(
  maxValue: number,
  minimumStep: number,
): number {
  if (maxValue <= 0) {
    return Math.max(1, minimumStep);
  }

  const rawStep = Math.max(
    maxValue / MAX_TICKS,
    minimumStep,
  );

  const magnitude =
    10 ** Math.floor(Math.log10(rawStep));

  const normalizedStep =
    rawStep / magnitude;

  const niceStep =
    [1, 2, 2.5, 5, 10].find(
      (step) => step >= normalizedStep,
    ) ?? 10;

  const step = niceStep * magnitude;

  if (minimumStep === 1) {
    return Math.max(1, Math.ceil(step));
  }

  return Math.max(step, minimumStep);
}

// =========================================================
// Main Component
// =========================================================

export function ActivityStatisticsChart({
  data,
  period,
  metric,
  onMetricChange,
}: ActivityStatisticsChartProps) {
  const { colors } = useTheme();

  const [containerWidth, setContainerWidth] =
    useState(DEFAULT_WIDTH);

  const config = METRIC_CONFIG[metric];

  const chart = useMemo(() => {
    const points: ChartPoint[] = data.map(
      (item) => ({
        id: item.id,
        label: item.label,
        value: getMetricValue(item, metric),
      }),
    );

    const hasActivities = data.some(
      (item) => item.totalActivities > 0,
    );

    const missingValues = points.filter(
      (point) => point.value === null,
    ).length;

    const knownActivityValues = data.filter(
      (item) =>
        item.totalActivities > 0 &&
        getMetricValue(item, metric) !== null,
    ).length;

    const total = points.reduce(
      (sum, point) => sum + (point.value ?? 0),
      0,
    );

    const maxValue = Math.max(
      0,
      ...points.map(
        (point) => point.value ?? 0,
      ),
    );

    const axisStep = calculateAxisStep(
      maxValue,
      config.minimumStep,
    );

    const axisMax = axisStep * MAX_TICKS;

    const innerHeight =
      CHART_HEIGHT -
      CHART_PADDING_TOP -
      CHART_PADDING_BOTTOM;

    const baseline =
      CHART_PADDING_TOP + innerHeight;

    const availableWidth = Math.max(
      containerWidth - AXIS_WIDTH,
      1,
    );

    const minimumSlotWidth =
      period === 'daily' ? 88 : 44;

    const plotWidth = Math.max(
      availableWidth,
      points.length * minimumSlotWidth,
    );

    const slotWidth =
      plotWidth / Math.max(points.length, 1);

    const barWidth = Math.min(
      38,
      slotWidth * 0.55,
    );

    return {
      points,
      total,
      hasActivities,
      missingValues,
      knownActivityValues,
      axisStep,
      axisMax,
      innerHeight,
      baseline,
      availableWidth,
      plotWidth,
      slotWidth,
      barWidth,
    };
  }, [
    data,
    metric,
    period,
    containerWidth,
    config.minimumStep,
  ]);

  const hasMetricData =
    !chart.hasActivities ||
    chart.knownActivityValues > 0;

  const barColor =
    metric === 'calories'
      ? colors.accent
      : colors.primary;

  const totalLabel = hasMetricData
    ? formatMetricValue(
        chart.total,
        config.maximumFractionDigits,
      )
    : '—';

  const axisFractionDigits = Math.min(
    6,
    config.maximumFractionDigits + 2,
  );

  // =======================================================
  // Render
  // =======================================================

  return (
    <View
      onLayout={(event) => {
        const width = Math.floor(
          event.nativeEvent.layout.width,
        );

        if (width > 0) {
          setContainerWidth((previousWidth) =>
            previousWidth === width
              ? previousWidth
              : width,
          );
        }
      }}
    >
      <Typography
        variant="h3"
        className="mb-md"
      >
        Aktivite Dağılımı
      </Typography>

      <ActivityStatisticsMetricSelector
        value={metric}
        onChange={onMetricChange}
      />

      {/* Selected metric summary */}

      <View className="mb-lg mt-lg">
        <Typography
          variant="caption"
          tone="muted"
        >
          {config.title}
        </Typography>

        <View className="mt-xs flex-row items-end gap-xs">
          <Typography
            variant="h1"
            style={{
              color: barColor,
            }}
            accessibilityLabel={
              hasMetricData
                ? `${config.title}: ${totalLabel} ${config.unit}`
                : `${config.title}: veri bulunmuyor`
            }
          >
            {totalLabel}
          </Typography>

          {hasMetricData && (
            <Typography
              variant="bodySmall"
              tone="muted"
              className="mb-xs"
            >
              {config.unit}
            </Typography>
          )}
        </View>
      </View>

      {/* Empty activity state */}

      {!chart.hasActivities ? (
        <View
          className="items-center justify-center rounded-xl border border-border px-md py-xl"
          style={{
            backgroundColor:
              colors.surfaceMuted,
          }}
        >
          <Typography
            variant="bodySmall"
            tone="muted"
            className="text-center"
          >
            {EMPTY_MESSAGES[period]}
          </Typography>
        </View>
      ) : (
        <>
          <View className="flex-row">
            {/* Fixed Y axis */}

            <Svg
              width={AXIS_WIDTH}
              height={CHART_HEIGHT}
            >
              {Array.from(
                { length: MAX_TICKS + 1 },
                (_, index) => {
                  const value =
                    chart.axisStep *
                    (MAX_TICKS - index);

                  const y =
                    CHART_PADDING_TOP +
                    (index / MAX_TICKS) *
                      chart.innerHeight;

                  return (
                    <SvgText
                      key={`axis-${index}`}
                      x={AXIS_WIDTH - 6}
                      y={y + 3}
                      fontSize={9}
                      fill={colors.textMuted}
                      textAnchor="end"
                    >
                      {formatMetricValue(
                        value,
                        axisFractionDigits,
                      )}
                    </SvgText>
                  );
                },
              )}
            </Svg>

            {/* Scrollable chart area */}

            <ScrollView
              horizontal
              style={{ flex: 1 }}
              showsHorizontalScrollIndicator={
                chart.plotWidth >
                chart.availableWidth
              }
              nestedScrollEnabled
            >
              <View
                style={{
                  width: chart.plotWidth,
                }}
              >
                <Svg
                  width={chart.plotWidth}
                  height={CHART_HEIGHT}
                >
                  {/* Horizontal grid lines */}

                  {Array.from(
                    { length: MAX_TICKS + 1 },
                    (_, index) => {
                      const y =
                        CHART_PADDING_TOP +
                        (index / MAX_TICKS) *
                          chart.innerHeight;

                      return (
                        <Line
                          key={`grid-${index}`}
                          x1={0}
                          x2={chart.plotWidth}
                          y1={y}
                          y2={y}
                          stroke={colors.border}
                          strokeWidth={1}
                          strokeDasharray="3 4"
                        />
                      );
                    },
                  )}

                  {/* Activity bars */}

                  {chart.points.map(
                    (point, index) => {
                      const centerX =
                        chart.slotWidth *
                        (index + 0.5);

                      const value =
                        point.value ?? 0;

                      const barHeight =
                        (value / chart.axisMax) *
                        chart.innerHeight;

                      const y =
                        chart.baseline -
                        barHeight;

                      const valueLabel =
                        point.value === null
                          ? '—'
                          : formatMetricValue(
                              point.value,
                              config.maximumFractionDigits,
                            );

                      return (
                        <ReactChartBar
                          key={point.id}
                          x={
                            centerX -
                            chart.barWidth / 2
                          }
                          y={y}
                          width={chart.barWidth}
                          height={barHeight}
                          centerX={centerX}
                          valueLabel={valueLabel}
                          barColor={barColor}
                          textColor={
                            point.value === null
                              ? colors.textMuted
                              : colors.text
                          }
                        />
                      );
                    },
                  )}
                </Svg>

                {/* Horizontal axis labels */}

                <View className="mt-sm flex-row">
                  {chart.points.map((point) => (
                    <View
                      key={point.id}
                      style={{
                        width: chart.slotWidth,
                        paddingHorizontal: 3,
                      }}
                      accessible
                      accessibilityLabel={
                        point.value === null
                          ? `${point.label}: veri bulunmuyor`
                          : `${point.label}: ${formatMetricValue(
                              point.value,
                              config.maximumFractionDigits,
                            )} ${config.unit}`
                      }
                    >
                      <Typography
                        variant="caption"
                        tone="muted"
                        numberOfLines={3}
                        className="text-center"
                        style={{
                          fontSize: 10,
                          lineHeight: 14,
                        }}
                      >
                        {point.label}
                      </Typography>
                    </View>
                  ))}
                </View>
              </View>
            </ScrollView>
          </View>

          {/* Missing metric information */}

          {!hasMetricData ? (
            <Typography
              variant="caption"
              tone="muted"
              className="mt-md text-center"
            >
              Bu dönem için seçilen metriğe ait
              kayıtlı veri bulunmuyor.
            </Typography>
          ) : (
            <>
              {chart.total === 0 && (
                <Typography
                  variant="caption"
                  tone="muted"
                  className="mt-md text-center"
                >
                  Seçilen metriğin kayıtlı toplamı
                  sıfır.
                </Typography>
              )}

              {chart.missingValues > 0 && (
                <Typography
                  variant="caption"
                  tone="muted"
                  className="mt-md text-center"
                >
                  — işareti, ilgili grupta veri
                  bulunmadığını gösterir.
                </Typography>
              )}
            </>
          )}

          {(metric === 'calories' ||
            metric === 'distance') && (
            <Typography
              variant="caption"
              tone="muted"
              className="mt-sm text-center"
            >
              Toplam yalnızca kayıtlı değerleri
              içerir.
              {metric === 'calories'
                ? ' Kalori değerleri tahminidir.'
                : ''}
            </Typography>
          )}
        </>
      )}

      <Typography
        variant="caption"
        tone="muted"
        className="mt-md text-center"
      >
        {PERIOD_DESCRIPTIONS[period]}
      </Typography>
    </View>
  );
}

// =========================================================
// Individual Chart Bar
// =========================================================

type ReactChartBarProps = {
  x: number;
  y: number;
  width: number;
  height: number;
  centerX: number;
  valueLabel: string;
  barColor: string;
  textColor: string;
};

function ReactChartBar({
  x,
  y,
  width,
  height,
  centerX,
  valueLabel,
  barColor,
  textColor,
}: ReactChartBarProps) {
  return (
    <>
      {height > 0 && (
        <Rect
          x={x}
          y={y}
          width={width}
          height={height}
          rx={Math.min(5, height / 2)}
          fill={barColor}
        />
      )}

      <SvgText
        x={centerX}
        y={Math.max(12, y - 7)}
        fontSize={10}
        fill={textColor}
        textAnchor="middle"
      >
        {valueLabel}
      </SvgText>
    </>
  );
}