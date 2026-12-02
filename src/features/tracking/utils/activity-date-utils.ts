import type {
    ActivityDateRange,
    ActivityStatisticsPeriod,
} from '../types/activity-statistics';

// =========================================================
// Activity Date Utilities
// =========================================================

// 1. Local Date Formatting

export function formatLocalDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

// 2. Local Date Parsing

export function parseLocalDate(value: string): Date {
  const [year, month, day] = value
    .split('-')
    .map(Number);

  return new Date(year, month - 1, day);
}

// 3. Today's Local Date

export function getTodayDateKey(): string {
  return formatLocalDate(new Date());
}

// 4. Add Days

export function addDays(
  date: Date,
  days: number,
): Date {
  const result = new Date(date);

  result.setDate(result.getDate() + days);

  return result;
}

// 5. Start of Week (Monday)

export function getMonday(date: Date): Date {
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

// 6. Start of Month

export function getMonthStart(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    1,
  );
}

// 7. End of Month

export function getMonthEnd(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0,
  );
}

// 8. Add Months Safely

export function addMonths(
  date: Date,
  months: number,
): Date {
  const targetMonth = new Date(
    date.getFullYear(),
    date.getMonth() + months,
    1,
  );

  const lastDay = getMonthEnd(
    targetMonth,
  ).getDate();

  targetMonth.setDate(
    Math.min(date.getDate(), lastDay),
  );

  return targetMonth;
}

// 9. Statistics Date Range

export function getActivityDateRange(
  period: ActivityStatisticsPeriod,
  dateKey: string,
): ActivityDateRange {
  const date = parseLocalDate(dateKey);

  switch (period) {
    case 'daily':
      return {
        startDate: dateKey,
        endDate: dateKey,
      };

    case 'weekly': {
      const monday = getMonday(date);
      const sunday = addDays(monday, 6);

      return {
        startDate: formatLocalDate(monday),
        endDate: formatLocalDate(sunday),
      };
    }

    case 'monthly':
      return {
        startDate: formatLocalDate(
          getMonthStart(date),
        ),
        endDate: formatLocalDate(
          getMonthEnd(date),
        ),
      };
  }
}

// 10. Future Date Check

export function isFutureDate(
  dateKey: string,
  todayKey = getTodayDateKey(),
): boolean {
  return dateKey > todayKey;
}

// 11. Current Period Check

export function isCurrentActivityPeriod(
  period: ActivityStatisticsPeriod,
  dateKey: string,
  todayKey = getTodayDateKey(),
): boolean {
  const range = getActivityDateRange(
    period,
    dateKey,
  );

  return (
    todayKey >= range.startDate &&
    todayKey <= range.endDate
  );
}

// 12. Previous / Next Period Navigation

export function shiftActivityPeriod(
  period: ActivityStatisticsPeriod,
  dateKey: string,
  direction: -1 | 1,
  todayKey = getTodayDateKey(),
): string {
  const date = parseLocalDate(dateKey);

  let nextDate: Date;

  switch (period) {
    case 'daily':
      nextDate = addDays(date, direction);
      break;

    case 'weekly':
      nextDate = addDays(date, direction * 7);
      break;

    case 'monthly':
      nextDate = addMonths(date, direction);
      break;
  }

  const nextDateKey = formatLocalDate(nextDate);

  const nextRange = getActivityDateRange(
    period,
    nextDateKey,
  );

  if (nextRange.startDate > todayKey) {
    return dateKey;
  }

  return nextDateKey > todayKey
    ? todayKey
    : nextDateKey;
}

// 13. Dates Within Range

export function getDatesInRange(
  range: ActivityDateRange,
): string[] {
  const dates: string[] = [];

  let currentDate = parseLocalDate(
    range.startDate,
  );

  while (
    formatLocalDate(currentDate) <= range.endDate
  ) {
    dates.push(
      formatLocalDate(currentDate),
    );

    currentDate = addDays(currentDate, 1);
  }

  return dates;
}

// 14. Turkish Date Label

export function formatDisplayDate(
  dateKey: string,
): string {
  return parseLocalDate(
    dateKey,
  ).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// 15. Turkish Period Label

export function formatActivityPeriodLabel(
  period: ActivityStatisticsPeriod,
  dateKey: string,
): string {
  const range = getActivityDateRange(
    period,
    dateKey,
  );

  const start = parseLocalDate(
    range.startDate,
  );

  const end = parseLocalDate(
    range.endDate,
  );

  switch (period) {
    case 'daily':
      return formatDisplayDate(dateKey);

    case 'weekly': {
      const startLabel = start.toLocaleDateString(
        'tr-TR',
        {
          day: 'numeric',
          month: 'short',
          ...(start.getFullYear() !==
          end.getFullYear()
            ? { year: 'numeric' }
            : {}),
        },
      );

      const endLabel = end.toLocaleDateString(
        'tr-TR',
        {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        },
      );

      return `${startLabel} – ${endLabel}`;
    }

    case 'monthly':
      return start.toLocaleDateString(
        'tr-TR',
        {
          month: 'long',
          year: 'numeric',
        },
      );
  }
}

// 16. Monthly Chart Date Groups

export function getMonthlyDateGroups(
  dateKey: string,
): ActivityDateRange[] {
  const date = parseLocalDate(dateKey);

  const monthStart = getMonthStart(date);
  const monthEnd = getMonthEnd(date);

  const lastDay = monthEnd.getDate();

  const groups: ActivityDateRange[] = [];

  for (
    let startDay = 1;
    startDay <= lastDay;
    startDay += 7
  ) {
    const endDay = Math.min(
      startDay + 6,
      lastDay,
    );

    groups.push({
      startDate: formatLocalDate(
        new Date(
          monthStart.getFullYear(),
          monthStart.getMonth(),
          startDay,
        ),
      ),

      endDate: formatLocalDate(
        new Date(
          monthStart.getFullYear(),
          monthStart.getMonth(),
          endDay,
        ),
      ),
    });
  }

  return groups;
}