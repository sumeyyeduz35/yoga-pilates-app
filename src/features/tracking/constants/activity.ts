import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import type {
    ActivityIntensity,
    ActivitySource,
    ActivityStatus,
} from '../types/activity';

// =========================================================
// Activity Tracking Constants
// =========================================================

type ActivityIconName = ComponentProps<typeof Ionicons>['name'];

// 1. Activity Intensity Labels

export const ACTIVITY_INTENSITY_LABELS: Record<
  ActivityIntensity,
  string
> = {
  light: 'Hafif',
  moderate: 'Orta',
  vigorous: 'Yüksek',
};

// 2. Activity Intensity Options

export const ACTIVITY_INTENSITY_OPTIONS: {
  value: ActivityIntensity;
  label: string;
  description: string;
}[] = [
  {
    value: 'light',
    label: 'Hafif',
    description: 'Düşük efor ve rahat tempo',
  },
  {
    value: 'moderate',
    label: 'Orta',
    description: 'Orta düzey efor ve kontrollü tempo',
  },
  {
    value: 'vigorous',
    label: 'Yüksek',
    description: 'Yüksek efor ve yoğun tempo',
  },
];

// 3. Activity Source Labels

export const ACTIVITY_SOURCE_LABELS: Record<
  ActivitySource,
  string
> = {
  manual: 'Manuel Kayıt',
  automatic: 'Program Kaydı',
};

// 4. Activity Status Labels

export const ACTIVITY_STATUS_LABELS: Record<
  ActivityStatus,
  string
> = {
  completed: 'Tamamlandı',
  partial: 'Kısmen Tamamlandı',
};

// 5. Activity Icons

export const ACTIVITY_ICONS: Record<
  string,
  ActivityIconName
> = {
  walking: 'walk-outline',
  running: 'fitness-outline',
  cycling: 'bicycle-outline',
  swimming: 'water-outline',
  yoga: 'leaf-outline',
  pilates: 'body-outline',
  reformer: 'resize-outline',
  fitness: 'barbell-outline',
  dancing: 'musical-notes-outline',
  stretching: 'accessibility-outline',
  other: 'ellipsis-horizontal-circle-outline',
};

// 6. Resolve Activity Icon

export function getActivityIcon(
  slug: string,
): ActivityIconName {
  const mainSlug = slug.split('-')[0];

  return (
    ACTIVITY_ICONS[mainSlug] ??
    ACTIVITY_ICONS.other
  );
}

// 7. Activity Form Defaults

export const DEFAULT_ACTIVITY_INTENSITY: ActivityIntensity =
  'moderate';

export const DEFAULT_ACTIVITY_DURATION_MINUTES = 30;

// 8. Quick Duration Options

export const ACTIVITY_DURATION_OPTIONS = [
  5,
  10,
  15,
  20,
  30,
  45,
  60,
  90,
] as const;

// 9. Activity Form Limits

export const ACTIVITY_FORM_LIMITS = {
  minDurationMinutes: 1,
  maxDurationMinutes: 1440,

  minWeightKg: 20,
  maxWeightKg: 500,

  minDistanceKm: 0.001,
  maxDistanceKm: 99999.999,

  maxCustomNameLength: 100,
  maxNotesLength: 500,
} as const;

// 10. Daily Activity Goal

export const DEFAULT_DAILY_ACTIVITY_GOAL_MINUTES = 40;

// 11. Activities Supporting Distance

export const DISTANCE_ACTIVITY_SLUGS = [
  'walking',
  'running',
  'cycling',
  'swimming',
] as const;

export function supportsActivityDistance(
  slug: string,
): boolean {
  const mainSlug = slug.split('-')[0];

  return DISTANCE_ACTIVITY_SLUGS.some(
    (activitySlug) => activitySlug === mainSlug,
  );
}

// 12. Fixed MET Activities

export const FIXED_MET_ACTIVITY_SLUGS = [
  'yoga',
  'pilates',
  'reformer',
  'stretching',
  'swimming-butterfly',
] as const;

// 13. Activity Display Messages

export const ACTIVITY_MESSAGES = {
  missingWeight:
    'Tahmini kalori hesaplamak için kilo bilgini ekleyebilirsin.',

  missingMet:
    'Bu aktivite için kalori tahmini bulunmuyor.',

  fixedMet:
    'Bu aktivitede yoğunluk seçimi kalori tahminini değiştirmez.',

  calorieDisclaimer:
    'Kalori değerleri tahminidir ve kişiden kişiye değişebilir.',

  saveSuccess:
    'Aktiviten başarıyla kaydedildi.',

  deleteSuccess:
    'Aktivite kaydı silindi.',

  updateSuccess:
    'Aktivite notu güncellendi.',

  emptyHistory:
    'Seçilen tarihte henüz aktivite kaydın bulunmuyor.',
} as const;