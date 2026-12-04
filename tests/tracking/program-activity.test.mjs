import assert from 'node:assert/strict';
import test from 'node:test';

import {
    DEFAULT_PROGRAM_ACTIVITY_INTENSITY,
    isProgramActivityDiscipline,
    resolveProgramActivityType,
} from '../../src/features/tracking/utils/program-activity.ts';

// =========================================================
// Program Activity Mapping Tests
// =========================================================

// 1. Test Fixtures

const yogaActivity = {
  id: 'activity-yoga',
  slug: 'yoga',
  name: 'Yoga',
  discipline_id: 'discipline-yoga',
  parent_id: null,
  is_active: true,
  met_light: 2.3,
  met_moderate: 2.3,
  met_vigorous: 2.3,
};

const pilatesActivity = {
  id: 'activity-pilates',
  slug: 'pilates',
  name: 'Pilates',
  discipline_id: 'discipline-pilates',
  parent_id: null,
  is_active: true,
  met_light: 2.8,
  met_moderate: 2.8,
  met_vigorous: 2.8,
};

const reformerActivity = {
  id: 'activity-reformer',
  slug: 'reformer',
  name: 'Reformer',
  discipline_id: 'discipline-reformer',
  parent_id: null,
  is_active: true,
  met_light: 2.5,
  met_moderate: 2.5,
  met_vigorous: 2.5,
};

const yogaSubtype = {
  ...yogaActivity,
  id: 'activity-yoga-flexibility',
  slug: 'yoga-flexibility',
  name: 'Esneklik',
  parent_id: yogaActivity.id,
};

const walkingActivity = {
  id: 'activity-walking',
  slug: 'walking',
  name: 'Yürüyüş',
  discipline_id: null,
  parent_id: null,
  is_active: true,
};

const activityTypes = [
  yogaSubtype,
  walkingActivity,
  yogaActivity,
  pilatesActivity,
  reformerActivity,
];

// 2. Default Intensity

test('Otomatik aktivite varsayılan yoğunluğu orta seviyedir', () => {
  assert.equal(
    DEFAULT_PROGRAM_ACTIVITY_INTENSITY,
    'moderate',
  );
});

// 3. Supported Disciplines

test('Yoga, Pilates ve Reformer desteklenen disiplinlerdir', () => {
  for (const slug of ['yoga', 'pilates', 'reformer']) {
    assert.equal(
      isProgramActivityDiscipline(slug),
      true,
    );
  }
});

// 4. Unsupported Disciplines

test('Desteklenmeyen disiplinler reddedilir', () => {
  for (const value of [
    'walking',
    'fitness',
    'yoga-flexibility',
    'Yoga',
    '',
    null,
    undefined,
    123,
    {},
  ]) {
    assert.equal(
      isProgramActivityDiscipline(value),
      false,
    );
  }
});

// 5. Yoga Mapping

test('Yoga programı doğru ana aktivite türüyle eşleşir', () => {
  const result = resolveProgramActivityType(
    activityTypes,
    'discipline-yoga',
  );

  assert.deepEqual(result, yogaActivity);
});

// 6. Pilates Mapping

test('Pilates programı doğru ana aktivite türüyle eşleşir', () => {
  const result = resolveProgramActivityType(
    activityTypes,
    'discipline-pilates',
  );

  assert.deepEqual(result, pilatesActivity);
});

// 7. Reformer Mapping

test('Reformer programı doğru ana aktivite türüyle eşleşir', () => {
  const result = resolveProgramActivityType(
    activityTypes,
    'discipline-reformer',
  );

  assert.deepEqual(result, reformerActivity);
});

// 8. Subtype Exclusion

test('Alt aktivite türleri otomatik eşleştirmede seçilmez', () => {
  const result = resolveProgramActivityType(
    [yogaSubtype],
    'discipline-yoga',
  );

  assert.equal(result, null);
});

// 9. Inactive Activity

test('Pasif aktivite türü seçilmez', () => {
  const result = resolveProgramActivityType(
    [
      {
        ...yogaActivity,
        is_active: false,
      },
    ],
    'discipline-yoga',
  );

  assert.equal(result, null);
});

// 10. Missing Discipline

test('Eksik disiplin kimliği eşleştirilmez', () => {
  for (const disciplineId of [
    null,
    undefined,
    '',
    '   ',
  ]) {
    assert.equal(
      resolveProgramActivityType(
        activityTypes,
        disciplineId,
      ),
      null,
    );
  }
});

// 11. Unknown Discipline

test('Bilinmeyen disiplin kimliği eşleştirilmez', () => {
  const result = resolveProgramActivityType(
    activityTypes,
    'unknown-discipline',
  );

  assert.equal(result, null);
});

// 12. Empty Activity List

test('Boş aktivite listesinde eşleşme bulunmaz', () => {
  assert.equal(
    resolveProgramActivityType(
      [],
      'discipline-yoga',
    ),
    null,
  );
});

// 13. Ambiguous Mapping

test('Birden fazla geçerli eşleşme bulunduğunda kayıt türü seçilmez', () => {
  const duplicate = {
    ...yogaActivity,
    id: 'duplicate-yoga',
  };

  const result = resolveProgramActivityType(
    [yogaActivity, duplicate],
    'discipline-yoga',
  );

  assert.equal(result, null);
});

// 14. Unsupported Activity With Matching Discipline

test('Disiplin kimliği eşleşse bile desteklenmeyen aktivite seçilmez', () => {
  const result = resolveProgramActivityType(
    [
      {
        ...walkingActivity,
        discipline_id: 'discipline-yoga',
      },
    ],
    'discipline-yoga',
  );

  assert.equal(result, null);
});

// 15. Active and Inactive Duplicate

test('Pasif eşleşme aktif ana kategorinin seçilmesini engellemez', () => {
  const inactiveDuplicate = {
    ...yogaActivity,
    id: 'inactive-yoga',
    is_active: false,
  };

  const result = resolveProgramActivityType(
    [inactiveDuplicate, yogaActivity],
    'discipline-yoga',
  );

  assert.deepEqual(result, yogaActivity);
});

// 16. Reformer MET Preservation

test('Reformer sabit MET değerleri korunur', () => {
  const result = resolveProgramActivityType(
    activityTypes,
    'discipline-reformer',
  );

  assert.ok(result);
  assert.equal(result.met_light, 2.5);
  assert.equal(result.met_moderate, 2.5);
  assert.equal(result.met_vigorous, 2.5);
});

// 17. Parent Validation

test('Slug doğru olsa bile alt kategori niteliğindeki aktivite seçilmez', () => {
  const result = resolveProgramActivityType(
    [
      {
        ...yogaActivity,
        parent_id: 'another-activity',
      },
    ],
    'discipline-yoga',
  );

  assert.equal(result, null);
});