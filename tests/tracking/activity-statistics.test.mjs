import assert from 'node:assert/strict';
import test from 'node:test';

import {
    buildDailyChartData,
    buildMonthlyChartData,
    buildWeeklyChartData,
    calculateActivityDistribution,
    calculateActivityStatistics,
    calculateActivitySummary,
    filterActivitiesByDateRange,
} from '../../src/features/tracking/utils/activity-statistics.ts';

// =========================================================
// Activity Statistics Tests
// =========================================================

const TODAY = '2026-12-01';

// 1. Test Activity Factory

function createActivity(overrides = {}) {
  return {
    id: 'test-activity',
    user_id: 'test-user',
    activity_type_id: 'walking',

    custom_name: null,

    source: 'manual',
    status: 'completed',
    intensity: 'vigorous',

    duration_seconds: 1800,
    performed_on: TODAY,

    distance_km: null,
    notes: null,
    metadata: {},

    weight_kg: 64,
    met_value: 4.8,
    calories_burned: 161.28,

    user_program_id: null,
    session_id: null,

    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-01T10:00:00Z',

    activity_type: {
      id: 'walking',
      name: 'Yürüyüş',
      slug: 'walking',
    },

    ...overrides,
  };
}

// 2. Sample Activity Records

const logs = [
  createActivity({
    id: 'activity-1',
  }),

  createActivity({
    id: 'activity-2',
    activity_type_id: 'reformer',
    duration_seconds: 3600,
    met_value: 2.5,
    calories_burned: 168,

    activity_type: {
      id: 'reformer',
      name: 'Reformer',
      slug: 'reformer',
    },
  }),

  createActivity({
    id: 'activity-3',
    activity_type_id: 'reformer',
    performed_on: '2026-11-30',
    intensity: 'light',
    duration_seconds: 1800,
    met_value: 2.5,
    calories_burned: 84,

    activity_type: {
      id: 'reformer',
      name: 'Reformer',
      slug: 'reformer',
    },
  }),

  createActivity({
    id: 'activity-4',
    activity_type_id: 'cycling-outdoor',
    performed_on: '2026-11-30',
    duration_seconds: 900,
    distance_km: 5.5,
    met_value: 10,
    calories_burned: 168,

    activity_type: {
      id: 'cycling-outdoor',
      name: 'Açık Hava Bisikleti',
      slug: 'cycling-outdoor',
    },
  }),
];

// =========================================================
// Summary Tests
// =========================================================

// 1. Activity count

test('Toplam aktivite sayısı doğru hesaplanır', () => {
  const result = calculateActivitySummary(logs);

  assert.equal(result.totalActivities, 4);
});

// 2. Duration

test('Toplam aktivite süresi doğru hesaplanır', () => {
  const result = calculateActivitySummary(logs);

  assert.equal(result.totalDurationSeconds, 8100);
  assert.equal(result.totalDurationMinutes, 135);
});

// 3. Calories

test('Toplam yakılan kalori doğru hesaplanır', () => {
  const result = calculateActivitySummary(logs);

  assert.equal(result.totalCaloriesBurned, 581.28);
});

// 4. Distance

test('Toplam mesafe doğru hesaplanır', () => {
  const result = calculateActivitySummary(logs);

  assert.equal(result.totalDistanceKm, 5.5);
  assert.equal(result.activitiesWithDistance, 1);
  assert.equal(result.activitiesWithoutDistance, 3);
});

// 5. Active days

test('Aktif günler benzersiz tarihlere göre hesaplanır', () => {
  const result = calculateActivitySummary(logs);

  assert.equal(result.activeDays, 2);
});

// 6. Empty records

test('Boş aktivite kayıtları güvenli şekilde hesaplanır', () => {
  const result = calculateActivitySummary([]);

  assert.equal(result.totalActivities, 0);
  assert.equal(result.totalDurationSeconds, 0);
  assert.equal(result.totalDurationMinutes, 0);
  assert.equal(result.totalCaloriesBurned, 0);
  assert.equal(result.totalDistanceKm, 0);
  assert.equal(result.activeDays, 0);
});

// 7. Missing calories

test('Eksik kalori kayıtları ayrı takip edilir', () => {
  const result = calculateActivitySummary([
    createActivity({
      calories_burned: null,
    }),
    createActivity({
      calories_burned: 100,
    }),
  ]);

  assert.equal(result.totalCaloriesBurned, 100);
  assert.equal(result.activitiesWithCalories, 1);
  assert.equal(result.activitiesWithoutCalories, 1);
});

// 8. Zero calories

test('Sıfır kalori değeri eksik veri olarak değerlendirilmez', () => {
  const result = calculateActivitySummary([
    createActivity({
      calories_burned: 0,
    }),
  ]);

  assert.equal(result.totalCaloriesBurned, 0);
  assert.equal(result.activitiesWithCalories, 1);
  assert.equal(result.activitiesWithoutCalories, 0);
});

// 9. Missing distance

test('Eksik mesafe kayıtları ayrı takip edilir', () => {
  const result = calculateActivitySummary([
    createActivity({
      distance_km: null,
    }),
    createActivity({
      distance_km: 3.25,
    }),
  ]);

  assert.equal(result.totalDistanceKm, 3.25);
  assert.equal(result.activitiesWithDistance, 1);
  assert.equal(result.activitiesWithoutDistance, 1);
});

// 10. Activity sources

test('Manuel ve otomatik aktiviteler ayrı sayılır', () => {
  const result = calculateActivitySummary([
    createActivity({
      source: 'manual',
    }),
    createActivity({
      source: 'automatic',
      session_id: 'test-session',
    }),
  ]);

  assert.equal(result.manualActivities, 1);
  assert.equal(result.automaticActivities, 1);
});

// 11. Activity status

test('Tamamlanan ve kısmi aktiviteler ayrı sayılır', () => {
  const result = calculateActivitySummary([
    createActivity({
      status: 'completed',
    }),
    createActivity({
      source: 'automatic',
      session_id: 'partial-session',
      status: 'partial',
    }),
  ]);

  assert.equal(result.completedActivities, 1);
  assert.equal(result.partialActivities, 1);
  assert.equal(result.totalActivities, 2);
});

// 12. Partial activity totals

test('Kısmi aktiviteler süre ve kalori toplamına dahil edilir', () => {
  const result = calculateActivitySummary([
    createActivity({
      duration_seconds: 1800,
      calories_burned: 100,
    }),
    createActivity({
      source: 'automatic',
      status: 'partial',
      session_id: 'partial-session',
      duration_seconds: 600,
      calories_burned: 40,
    }),
  ]);

  assert.equal(result.totalDurationMinutes, 40);
  assert.equal(result.totalCaloriesBurned, 140);
});

// 13. Historical calories

test('Geçmiş kaloriler yeniden hesaplanmadan kullanılır', () => {
  const result = calculateActivitySummary([
    createActivity({
      weight_kg: 70,
      calories_burned: 100,
    }),
    createActivity({
      weight_kg: 90,
      calories_burned: 150,
    }),
  ]);

  assert.equal(result.totalCaloriesBurned, 250);
});

// 14. Decimal rounding

test('Ondalıklı istatistik değerleri doğru yuvarlanır', () => {
  const result = calculateActivitySummary([
    createActivity({
      duration_seconds: 125,
      calories_burned: 10.12,
      distance_km: 1.123,
    }),
    createActivity({
      duration_seconds: 200,
      calories_burned: 20.23,
      distance_km: 2.456,
    }),
  ]);

  assert.equal(result.totalDurationSeconds, 325);
  assert.equal(result.totalDurationMinutes, 5.42);
  assert.equal(result.totalCaloriesBurned, 30.35);
  assert.equal(result.totalDistanceKm, 3.579);
});

// =========================================================
// Date Filtering Tests
// =========================================================

// 15. Daily filtering

test('Günlük filtre yalnızca seçilen günün kayıtlarını getirir', () => {
  const result = filterActivitiesByDateRange(
    logs,
    {
      startDate: TODAY,
      endDate: TODAY,
    },
  );

  assert.equal(result.length, 2);

  assert.ok(
    result.every(
      (log) => log.performed_on === TODAY,
    ),
  );
});

// 16. Inclusive boundaries

test('Tarih aralığının başlangıç ve bitiş günleri dahil edilir', () => {
  const result = filterActivitiesByDateRange(
    logs,
    {
      startDate: '2026-11-30',
      endDate: '2026-12-01',
    },
  );

  assert.equal(result.length, 4);
});

// 17. Empty date range

test('Kayıt bulunmayan tarih aralığında boş sonuç döner', () => {
  const result = filterActivitiesByDateRange(
    logs,
    {
      startDate: '2026-10-01',
      endDate: '2026-10-31',
    },
  );

  assert.deepEqual(result, []);
});

// =========================================================
// Distribution Tests
// =========================================================

// 18. Activity type grouping

test('Aktiviteler türlerine göre gruplandırılır', () => {
  const result = calculateActivityDistribution(logs);

  assert.equal(result.length, 3);

  const reformer = result.find(
    (item) => item.activityTypeId === 'reformer',
  );

  assert.equal(reformer.totalActivities, 2);
  assert.equal(reformer.totalDurationMinutes, 90);
  assert.equal(reformer.totalCaloriesBurned, 252);
});

// 19. Distribution percentages

test('Aktivite yüzdeleri toplam süreye göre hesaplanır', () => {
  const result = calculateActivityDistribution(logs);

  assert.equal(result[0].activityName, 'Reformer');
  assert.equal(result[0].durationPercentage, 66.67);

  assert.equal(result[1].activityName, 'Yürüyüş');
  assert.equal(result[1].durationPercentage, 22.22);

  assert.equal(result[2].durationPercentage, 11.11);

  const totalPercentage = result.reduce(
    (total, item) =>
      total + item.durationPercentage,
    0,
  );

  assert.equal(
    Math.round(totalPercentage * 100) / 100,
    100,
  );
});

// 20. Distribution sorting

test('Aktivite dağılımı süreye göre azalan sırada listelenir', () => {
  const result = calculateActivityDistribution(logs);

  assert.deepEqual(
    result.map(
      (item) => item.totalDurationMinutes,
    ),
    [90, 30, 15],
  );
});

// 21. Unknown activity type

test('Aktivite türü ilişkisi bulunmadığında güvenli isim kullanılır', () => {
  const result = calculateActivityDistribution([
    createActivity({
      activity_type: null,
    }),
  ]);

  assert.equal(
    result[0].activityName,
    'Bilinmeyen Aktivite',
  );

  assert.equal(result[0].activitySlug, null);
});

// 22. Empty distribution

test('Boş aktivite listesinde dağılım boş döner', () => {
  assert.deepEqual(
    calculateActivityDistribution([]),
    [],
  );
});

// 23. Subtype separation

test('Farklı aktivite alt türleri ayrı gruplandırılır', () => {
  const result = calculateActivityDistribution([
    createActivity({
      activity_type_id: 'walking',
    }),
    createActivity({
      activity_type_id: 'walking-brisk',
      activity_type: {
        id: 'walking-brisk',
        name: 'Tempolu Yürüyüş',
        slug: 'walking-brisk',
      },
    }),
  ]);

  assert.equal(result.length, 2);
});

// =========================================================
// Daily Chart Tests
// =========================================================

// 24. Daily chart

test('Günlük grafik aktivite türlerine göre oluşturulur', () => {
  const result = buildDailyChartData(logs, TODAY);

  assert.equal(result.length, 2);

  assert.equal(result[0].label, 'Reformer');
  assert.equal(result[0].durationMinutes, 60);
  assert.equal(result[0].caloriesBurned, 168);

  assert.equal(result[1].label, 'Yürüyüş');
  assert.equal(result[1].durationMinutes, 30);
});

// 25. Daily chart grouping

test('Aynı gün yapılan aynı tür aktiviteler birleştirilir', () => {
  const result = buildDailyChartData(
    [
      createActivity({
        id: 'walking-1',
      }),
      createActivity({
        id: 'walking-2',
      }),
    ],
    TODAY,
  );

  assert.equal(result.length, 1);
  assert.equal(result[0].totalActivities, 2);
  assert.equal(result[0].durationMinutes, 60);
  assert.equal(result[0].caloriesBurned, 322.56);
});

// 26. Empty daily chart

test('Aktivite bulunmayan günün grafiği boş döner', () => {
  const result = buildDailyChartData(
    logs,
    '2026-12-02',
  );

  assert.deepEqual(result, []);
});

// =========================================================
// Weekly Chart Tests
// =========================================================

// 27. Weekly chart length

test('Haftalık grafik her zaman yedi gün içerir', () => {
  const result = buildWeeklyChartData(logs, TODAY);

  assert.equal(result.length, 7);
  assert.equal(result[0].label, 'Pzt');
  assert.equal(result[6].label, 'Paz');
});

// 28. Weekly daily totals

test('Haftalık grafik günlük süreleri doğru hesaplar', () => {
  const result = buildWeeklyChartData(logs, TODAY);

  assert.deepEqual(
    result.map(
      (item) => item.durationMinutes,
    ),
    [45, 90, 0, 0, 0, 0, 0],
  );
});

// 29. Weekly calorie totals

test('Haftalık grafik günlük kalorileri doğru hesaplar', () => {
  const result = buildWeeklyChartData(logs, TODAY);

  assert.deepEqual(
    result.map(
      (item) => item.caloriesBurned,
    ),
    [252, 329.28, 0, 0, 0, 0, 0],
  );
});

// 30. Missing chart metrics

test('Grafikte eksik ölçümler ile boş günler ayrıştırılır', () => {
  const result = buildWeeklyChartData(
    [
      createActivity({
        calories_burned: null,
        distance_km: null,
      }),
    ],
    TODAY,
  );

  const monday = result[0];
  const tuesday = result[1];

  assert.equal(monday.totalActivities, 0);
  assert.equal(monday.caloriesBurned, 0);
  assert.equal(monday.distanceKm, 0);

  assert.equal(tuesday.totalActivities, 1);
  assert.equal(tuesday.caloriesBurned, null);
  assert.equal(tuesday.distanceKm, null);
});

// =========================================================
// Monthly Chart Tests
// =========================================================

// 31. Monthly groups

test('Aylık grafik doğru tarih gruplarını oluşturur', () => {
  const result = buildMonthlyChartData(logs, TODAY);

  assert.deepEqual(
    result.map((item) => item.label),
    ['1–7', '8–14', '15–21', '22–28', '29–31'],
  );
});

// 32. Monthly boundaries

test('Aylık grafik önceki ayın kayıtlarını dahil etmez', () => {
  const result = buildMonthlyChartData(logs, TODAY);

  assert.equal(result[0].totalActivities, 2);
  assert.equal(result[0].durationMinutes, 90);
  assert.equal(result[0].caloriesBurned, 329.28);

  assert.equal(
    result.reduce(
      (total, item) =>
        total + item.durationMinutes,
      0,
    ),
    90,
  );
});

// 33. Leap year chart

test('Aylık grafik artık yılın son gününü destekler', () => {
  const result = buildMonthlyChartData(
    [
      createActivity({
        performed_on: '2028-02-29',
        duration_seconds: 600,
      }),
    ],
    '2028-02-01',
  );

  assert.equal(result.length, 5);
  assert.equal(result[4].label, '29');
  assert.equal(result[4].durationMinutes, 10);
});

// 34. Empty monthly chart

test('Boş ayın bütün grafik grupları sıfır değer içerir', () => {
  const result = buildMonthlyChartData(
    [],
    TODAY,
  );

  assert.equal(result.length, 5);

  assert.ok(
    result.every(
      (item) =>
        item.totalActivities === 0 &&
        item.durationMinutes === 0 &&
        item.caloriesBurned === 0 &&
        item.distanceKm === 0,
    ),
  );
});

// =========================================================
// Complete Statistics Tests
// =========================================================

// 35. Complete daily statistics

test('Günlük istatistik sonucu bütünüyle doğru hesaplanır', () => {
  const result = calculateActivityStatistics(
    logs,
    'daily',
    TODAY,
  );

  assert.equal(result.period, 'daily');
  assert.equal(result.summary.totalActivities, 2);
  assert.equal(result.summary.totalDurationMinutes, 90);
  assert.equal(result.summary.totalCaloriesBurned, 329.28);
  assert.equal(result.summary.activeDays, 1);
  assert.equal(result.chartData.length, 2);
  assert.equal(result.distribution.length, 2);
});

// 36. Complete weekly statistics

test('Haftalık istatistik sonucu bütünüyle doğru hesaplanır', () => {
  const result = calculateActivityStatistics(
    logs,
    'weekly',
    TODAY,
  );

  assert.deepEqual(
    result.dateRange,
    {
      startDate: '2026-11-30',
      endDate: '2026-12-06',
    },
  );

  assert.equal(result.summary.totalActivities, 4);
  assert.equal(result.summary.totalDurationMinutes, 135);
  assert.equal(result.summary.totalCaloriesBurned, 581.28);
  assert.equal(result.summary.totalDistanceKm, 5.5);
  assert.equal(result.summary.activeDays, 2);
  assert.equal(result.chartData.length, 7);
  assert.equal(result.distribution.length, 3);
});

// 37. Complete monthly statistics

test('Aylık istatistik sonucu bütünüyle doğru hesaplanır', () => {
  const result = calculateActivityStatistics(
    logs,
    'monthly',
    TODAY,
  );

  assert.deepEqual(
    result.dateRange,
    {
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    },
  );

  assert.equal(result.summary.totalActivities, 2);
  assert.equal(result.summary.totalDurationMinutes, 90);
  assert.equal(result.summary.totalCaloriesBurned, 329.28);
  assert.equal(result.summary.activeDays, 1);
  assert.equal(result.chartData.length, 5);
});

// 38. Record deletion

test('Silinen aktivite istatistik hesaplamasından çıkarılır', () => {
  const remainingLogs = logs.filter(
    (log) => log.id !== 'activity-4',
  );

  const result = calculateActivityStatistics(
    remainingLogs,
    'weekly',
    TODAY,
  );

  assert.equal(result.summary.totalActivities, 3);
  assert.equal(result.summary.totalDurationMinutes, 120);
  assert.equal(result.summary.totalCaloriesBurned, 413.28);
  assert.equal(result.summary.totalDistanceKm, 0);
});

// 39. Record update

test('Düzenlenen aktivitenin yeni değerleri istatistiğe yansır', () => {
  const updatedLogs = logs.map((log) =>
    log.id === 'activity-1'
      ? {
          ...log,
          duration_seconds: 3600,
          calories_burned: 322.56,
        }
      : log,
  );

  const result = calculateActivityStatistics(
    updatedLogs,
    'weekly',
    TODAY,
  );

  assert.equal(result.summary.totalActivities, 4);
  assert.equal(result.summary.totalDurationMinutes, 165);
  assert.equal(result.summary.totalCaloriesBurned, 742.56);
});

// 40. Input immutability

test('İstatistik hesaplaması orijinal kayıtları değiştirmez', () => {
  const originalLogs = structuredClone(logs);

  calculateActivityStatistics(
    logs,
    'weekly',
    TODAY,
  );

  assert.deepEqual(logs, originalLogs);
});