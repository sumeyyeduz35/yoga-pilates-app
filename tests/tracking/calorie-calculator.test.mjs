import assert from 'node:assert/strict';
import test from 'node:test';

import {
    calculateActivityCalories,
    getActivityMetValue,
    isValidActivityDuration,
    isValidActivityWeight,
} from '../../src/features/tracking/utils/calorie-calculator.ts';

// =========================================================
// Activity Calorie Calculator Tests
// =========================================================

const walkingActivity = {
  met_light: 2.8,
  met_moderate: 3.8,
  met_vigorous: 4.8,
};

const reformerActivity = {
  met_light: 2.5,
  met_moderate: 2.5,
  met_vigorous: 2.5,
};

const otherActivity = {
  met_light: null,
  met_moderate: null,
  met_vigorous: null,
};

const defaultInput = {
  activityType: walkingActivity,
  intensity: 'moderate',
  durationSeconds: 1800,
  weightKg: 70,
};

// 1. Normal calorie calculation

test('Normal kalori hesaplaması', () => {
  const result = calculateActivityCalories(defaultInput);

  assert.deepEqual(result, {
    weightKg: 70,
    metValue: 3.8,
    caloriesBurned: 139.65,
  });
});

// 2. Light intensity

test('Hafif yoğunluk MET seçimi', () => {
  assert.equal(
    getActivityMetValue(walkingActivity, 'light'),
    2.8,
  );
});

// 3. Moderate intensity

test('Orta yoğunluk MET seçimi', () => {
  assert.equal(
    getActivityMetValue(walkingActivity, 'moderate'),
    3.8,
  );
});

// 4. Vigorous intensity

test('Yüksek yoğunluk MET seçimi', () => {
  assert.equal(
    getActivityMetValue(walkingActivity, 'vigorous'),
    4.8,
  );
});

// 5. Fixed Reformer MET

test('Reformer sabit MET hesaplaması', () => {
  for (const intensity of ['light', 'moderate', 'vigorous']) {
    const result = calculateActivityCalories({
      ...defaultInput,
      activityType: reformerActivity,
      intensity,
    });

    assert.equal(result.metValue, 2.5);
    assert.equal(result.caloriesBurned, 91.88);
  }
});

// 6. Missing weight

test('Kilo bilgisi bulunmadığında kalori hesaplanmaz', () => {
  const result = calculateActivityCalories({
    ...defaultInput,
    weightKg: null,
  });

  assert.equal(result.weightKg, null);
  assert.equal(result.caloriesBurned, null);
});

// 7. Missing MET

test('MET bilgisi bulunmadığında kalori hesaplanmaz', () => {
  const result = calculateActivityCalories({
    ...defaultInput,
    activityType: otherActivity,
  });

  assert.equal(result.metValue, null);
  assert.equal(result.caloriesBurned, null);
});

// 8. Minimum weight validation

test('20 kg altındaki kilo geçersizdir', () => {
  assert.equal(isValidActivityWeight(19), false);

  const result = calculateActivityCalories({
    ...defaultInput,
    weightKg: 19,
  });

  assert.equal(result.weightKg, null);
  assert.equal(result.caloriesBurned, null);
});

// 9. Maximum weight validation

test('500 kg üzerindeki kilo geçersizdir', () => {
  assert.equal(isValidActivityWeight(501), false);

  const result = calculateActivityCalories({
    ...defaultInput,
    weightKg: 501,
  });

  assert.equal(result.caloriesBurned, null);
});

// 10. Weight boundaries

test('Kilo sınır değerleri geçerlidir', () => {
  assert.equal(isValidActivityWeight(20), true);
  assert.equal(isValidActivityWeight(500), true);
});

// 11. Zero duration

test('Sıfır süre kabul edilmez', () => {
  assert.equal(isValidActivityDuration(0), false);

  assert.throws(() => {
    calculateActivityCalories({
      ...defaultInput,
      durationSeconds: 0,
    });
  });
});

// 12. Negative duration

test('Negatif süre kabul edilmez', () => {
  assert.equal(isValidActivityDuration(-60), false);

  assert.throws(() => {
    calculateActivityCalories({
      ...defaultInput,
      durationSeconds: -60,
    });
  });
});

// 13. Decimal duration

test('Ondalıklı saniye kabul edilmez', () => {
  assert.equal(isValidActivityDuration(60.5), false);

  assert.throws(() => {
    calculateActivityCalories({
      ...defaultInput,
      durationSeconds: 60.5,
    });
  });
});

// 14. Invalid MET

test('Geçersiz MET değerleri kabul edilmez', () => {
  for (const met of [0, -1, NaN, Infinity]) {
    const result = calculateActivityCalories({
      ...defaultInput,
      activityType: {
        ...walkingActivity,
        met_moderate: met,
      },
    });

    assert.equal(result.metValue, null);
    assert.equal(result.caloriesBurned, null);
  }
});

// 15. Calorie rounding

test('Kalori iki ondalık basamağa yuvarlanır', () => {
  const result = calculateActivityCalories({
    ...defaultInput,
    weightKg: 73,
    durationSeconds: 1250,
  });

  assert.equal(result.caloriesBurned, 101.14);
});

// 16. Invalid numeric weights

test('Geçersiz sayısal kilo değerleri reddedilir', () => {
  assert.equal(isValidActivityWeight(NaN), false);
  assert.equal(isValidActivityWeight(Infinity), false);
  assert.equal(isValidActivityWeight(null), false);
});

// 17. Duration upper boundary

test('Süre veritabanı integer sınırını aşamaz', () => {
  assert.equal(isValidActivityDuration(2147483647), true);
  assert.equal(isValidActivityDuration(2147483648), false);
});