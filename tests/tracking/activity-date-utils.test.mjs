import assert from 'node:assert/strict';
import test from 'node:test';

import {
    addDays,
    addMonths,
    formatActivityPeriodLabel,
    formatDisplayDate,
    formatLocalDate,
    getActivityDateRange,
    getDatesInRange,
    getMonday,
    getMonthEnd,
    getMonthlyDateGroups,
    getMonthStart,
    getTodayDateKey,
    isCurrentActivityPeriod,
    isFutureDate,
    parseLocalDate,
    shiftActivityPeriod,
} from '../../src/features/tracking/utils/activity-date-utils.ts';

// =========================================================
// Activity Date Utilities Tests
// =========================================================

const TODAY = '2026-12-01';

// 1. Local date formatting

test('Yerel tarih YYYY-MM-DD biçiminde oluşturulur', () => {
  const date = new Date(2026, 11, 1);

  assert.equal(
    formatLocalDate(date),
    '2026-12-01',
  );
});

// 2. Local date parsing

test('Tarih yerel saat diliminde ayrıştırılır', () => {
  const date = parseLocalDate('2026-12-01');

  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 11);
  assert.equal(date.getDate(), 1);
  assert.equal(date.getHours(), 0);
});

// 3. Today's date

test('Bugünün tarihi doğru oluşturulur', () => {
  assert.equal(
    getTodayDateKey(),
    formatLocalDate(new Date()),
  );
});

// 4. Day navigation

test('Gün ekleme işlemi ay ve yıl geçişlerini destekler', () => {
  assert.equal(
    formatLocalDate(
      addDays(parseLocalDate('2026-12-31'), 1),
    ),
    '2027-01-01',
  );

  assert.equal(
    formatLocalDate(
      addDays(parseLocalDate('2026-12-01'), -1),
    ),
    '2026-11-30',
  );
});

// 5. Monday calculation

test('Hafta başlangıcı pazartesi olarak hesaplanır', () => {
  assert.equal(
    formatLocalDate(
      getMonday(parseLocalDate('2026-12-01')),
    ),
    '2026-11-30',
  );

  assert.equal(
    formatLocalDate(
      getMonday(parseLocalDate('2026-12-06')),
    ),
    '2026-11-30',
  );

  assert.equal(
    formatLocalDate(
      getMonday(parseLocalDate('2026-11-30')),
    ),
    '2026-11-30',
  );
});

// 6. Month boundaries

test('Ay başlangıcı ve bitişi doğru hesaplanır', () => {
  const date = parseLocalDate('2026-12-15');

  assert.equal(
    formatLocalDate(getMonthStart(date)),
    '2026-12-01',
  );

  assert.equal(
    formatLocalDate(getMonthEnd(date)),
    '2026-12-31',
  );
});

// 7. Month navigation

test('Ay geçişlerinde geçersiz gün oluşmaz', () => {
  assert.equal(
    formatLocalDate(
      addMonths(parseLocalDate('2027-01-31'), 1),
    ),
    '2027-02-28',
  );

  assert.equal(
    formatLocalDate(
      addMonths(parseLocalDate('2026-03-31'), -1),
    ),
    '2026-02-28',
  );

  assert.equal(
    formatLocalDate(
      addMonths(parseLocalDate('2026-12-15'), 1),
    ),
    '2027-01-15',
  );
});

// 8. Daily date range

test('Günlük tarih aralığı doğru hesaplanır', () => {
  assert.deepEqual(
    getActivityDateRange('daily', TODAY),
    {
      startDate: '2026-12-01',
      endDate: '2026-12-01',
    },
  );
});

// 9. Weekly date range

test('Haftalık tarih aralığı pazartesi ile pazar arasındadır', () => {
  assert.deepEqual(
    getActivityDateRange('weekly', TODAY),
    {
      startDate: '2026-11-30',
      endDate: '2026-12-06',
    },
  );
});

// 10. Monthly date range

test('Aylık tarih aralığı doğru hesaplanır', () => {
  assert.deepEqual(
    getActivityDateRange('monthly', TODAY),
    {
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    },
  );
});

// 11. Leap year

test('Artık yılda şubat ayı 29 gün olarak hesaplanır', () => {
  assert.deepEqual(
    getActivityDateRange(
      'monthly',
      '2028-02-15',
    ),
    {
      startDate: '2028-02-01',
      endDate: '2028-02-29',
    },
  );
});

// 12. Non-leap year

test('Normal yılda şubat ayı 28 gün olarak hesaplanır', () => {
  assert.equal(
    formatLocalDate(
      getMonthEnd(parseLocalDate('2027-02-15')),
    ),
    '2027-02-28',
  );
});

// 13. Thirty-day month

test('30 günlük ayların bitiş tarihi doğrudur', () => {
  assert.equal(
    formatLocalDate(
      getMonthEnd(parseLocalDate('2027-04-15')),
    ),
    '2027-04-30',
  );
});

// 14. Future dates

test('Gelecek tarihler doğru tespit edilir', () => {
  assert.equal(
    isFutureDate('2026-12-02', TODAY),
    true,
  );

  assert.equal(
    isFutureDate('2026-12-01', TODAY),
    false,
  );

  assert.equal(
    isFutureDate('2026-11-30', TODAY),
    false,
  );
});

// 15. Current period

test('İçinde bulunulan dönem doğru tespit edilir', () => {
  assert.equal(
    isCurrentActivityPeriod(
      'daily',
      TODAY,
      TODAY,
    ),
    true,
  );

  assert.equal(
    isCurrentActivityPeriod(
      'weekly',
      '2026-11-30',
      TODAY,
    ),
    true,
  );

  assert.equal(
    isCurrentActivityPeriod(
      'monthly',
      '2026-12-01',
      TODAY,
    ),
    true,
  );

  assert.equal(
    isCurrentActivityPeriod(
      'monthly',
      '2026-11-15',
      TODAY,
    ),
    false,
  );
});

// 16. Previous periods

test('Önceki günlük haftalık ve aylık dönemlere geçilebilir', () => {
  assert.equal(
    shiftActivityPeriod(
      'daily',
      TODAY,
      -1,
      TODAY,
    ),
    '2026-11-30',
  );

  assert.equal(
    shiftActivityPeriod(
      'weekly',
      TODAY,
      -1,
      TODAY,
    ),
    '2026-11-24',
  );

  assert.equal(
    shiftActivityPeriod(
      'monthly',
      TODAY,
      -1,
      TODAY,
    ),
    '2026-11-01',
  );
});

// 17. Future period navigation

test('Gelecek dönemlere geçiş engellenir', () => {
  for (const period of [
    'daily',
    'weekly',
    'monthly',
  ]) {
    assert.equal(
      shiftActivityPeriod(
        period,
        TODAY,
        1,
        TODAY,
      ),
      TODAY,
    );
  }
});

// 18. Current period clamping

test('Mevcut döneme dönüşte gelecek gün seçilmez', () => {
  assert.equal(
    shiftActivityPeriod(
      'weekly',
      '2026-11-29',
      1,
      TODAY,
    ),
    TODAY,
  );

  assert.equal(
    shiftActivityPeriod(
      'monthly',
      '2026-11-30',
      1,
      TODAY,
    ),
    TODAY,
  );
});

// 19. Date range enumeration

test('Tarih aralığındaki tüm günler dahil edilir', () => {
  assert.deepEqual(
    getDatesInRange({
      startDate: '2026-11-29',
      endDate: '2026-12-02',
    }),
    [
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ],
  );

  assert.deepEqual(
    getDatesInRange({
      startDate: TODAY,
      endDate: TODAY,
    }),
    [TODAY],
  );
});

// 20. Turkish date labels

test('Türkçe tarih ve dönem etiketleri oluşturulur', () => {
  assert.equal(
    formatDisplayDate(TODAY),
    '1 Aralık 2026',
  );

  assert.equal(
    formatActivityPeriodLabel(
      'monthly',
      TODAY,
    ),
    'Aralık 2026',
  );

  assert.equal(
    formatActivityPeriodLabel(
      'daily',
      TODAY,
    ),
    '1 Aralık 2026',
  );

  const weeklyLabel = formatActivityPeriodLabel(
    'weekly',
    TODAY,
  );

  assert.match(weeklyLabel, /30/);
  assert.match(weeklyLabel, /6/);
  assert.match(weeklyLabel, /2026/);
});

// 21. Monthly chart groups

test('31 günlük ay beş doğru grafik grubuna ayrılır', () => {
  assert.deepEqual(
    getMonthlyDateGroups(TODAY),
    [
      {
        startDate: '2026-12-01',
        endDate: '2026-12-07',
      },
      {
        startDate: '2026-12-08',
        endDate: '2026-12-14',
      },
      {
        startDate: '2026-12-15',
        endDate: '2026-12-21',
      },
      {
        startDate: '2026-12-22',
        endDate: '2026-12-28',
      },
      {
        startDate: '2026-12-29',
        endDate: '2026-12-31',
      },
    ],
  );
});

// 22. February chart groups

test('Şubat ayı grafik grupları artık yılı destekler', () => {
  const normalGroups = getMonthlyDateGroups(
    '2027-02-01',
  );

  const leapGroups = getMonthlyDateGroups(
    '2028-02-01',
  );

  assert.equal(normalGroups.length, 4);
  assert.equal(leapGroups.length, 5);

  assert.deepEqual(
    leapGroups[4],
    {
      startDate: '2028-02-29',
      endDate: '2028-02-29',
    },
  );
});

// 23. Monthly chart coverage

test('Aylık grafik gruplarında eksik veya tekrarlanan gün bulunmaz', () => {
  for (const dateKey of [
    '2027-02-01',
    '2028-02-01',
    '2027-04-01',
    '2026-12-01',
  ]) {
    const groups = getMonthlyDateGroups(dateKey);

    const groupedDates = groups.flatMap(
      (range) => getDatesInRange(range),
    );

    const expectedDates = getDatesInRange(
      getActivityDateRange('monthly', dateKey),
    );

    assert.deepEqual(
      groupedDates,
      expectedDates,
    );

    assert.equal(
      new Set(groupedDates).size,
      groupedDates.length,
    );
  }
});