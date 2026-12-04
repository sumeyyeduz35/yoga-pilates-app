import assert from 'node:assert/strict';
import test from 'node:test';

import {
    cancelExerciseSession,
    completeExerciseSession,
    getExerciseSessionProgress,
    getExerciseSessionSummary,
    goToNextExercise,
    goToPreviousExercise,
    pauseExerciseSession,
    resumeExerciseSession,
    startExerciseSession,
} from '../../src/features/exercise-session/services/exercise-session-service.ts';

// =========================================================
// Exercise Session Service Tests
// =========================================================

// 1. Test Fixtures

function createSession(overrides = {}) {
  return {
    id: 'session-1',
    userId: 'user-1',
    userProgramId: 'user-program-1',
    programId: 'program-1',
    programDayId: null,

    status: 'idle',
    phase: 'ready',

    currentExerciseIndex: 0,
    completedExerciseIds: [],

    startedAt: null,
    pausedAt: null,
    completedAt: null,

    elapsedSeconds: 0,
    activeElapsedSeconds: 0,

    exercises: [
      {
        id: 'program-exercise-1',
        exerciseId: 'exercise-1',
        exerciseSlug: 'exercise-one',
        name: 'Hareket 1',
        order: 0,
        durationSeconds: 30,
        repetitionCount: null,
        restSeconds: 10,
      },
      {
        id: 'program-exercise-2',
        exerciseId: 'exercise-2',
        exerciseSlug: 'exercise-two',
        name: 'Hareket 2',
        order: 1,
        durationSeconds: 45,
        repetitionCount: null,
        restSeconds: 15,
      },
      {
        id: 'program-exercise-3',
        exerciseId: 'exercise-3',
        exerciseSlug: 'exercise-three',
        name: 'Hareket 3',
        order: 2,
        durationSeconds: 60,
        repetitionCount: null,
        restSeconds: 0,
      },
    ],

    ...overrides,
  };
}

// =========================================================
// Session Lifecycle Tests
// =========================================================

// 2. Start Session

test('Bekleyen egzersiz oturumu başlatılır', () => {
  const session = createSession();
  const result = startExerciseSession(session);

  assert.equal(result.status, 'active');
  assert.ok(result.startedAt);
  assert.ok(Number.isFinite(Date.parse(result.startedAt)));
  assert.equal(result.pausedAt, null);

  assert.equal(result.id, session.id);
  assert.equal(result.userId, session.userId);
  assert.equal(result.userProgramId, session.userProgramId);
});

// 3. Preserve Start Date

test('Mevcut başlangıç tarihi korunur', () => {
  const startedAt = '2026-12-04T10:00:00.000Z';

  const session = createSession({
    startedAt,
  });

  const result = startExerciseSession(session);

  assert.equal(result.startedAt, startedAt);
});

// 4. Empty Session

test('Egzersiz bulunmayan oturum başlatılmaz', () => {
  const session = createSession({
    exercises: [],
  });

  assert.equal(
    startExerciseSession(session),
    session,
  );
});

// 5. Already Active Session

test('Aktif oturum tekrar başlatılmaz', () => {
  const session = createSession({
    status: 'active',
    phase: 'active',
  });

  assert.equal(
    startExerciseSession(session),
    session,
  );
});

// 6. Pause Session

test('Aktif oturum duraklatılır', () => {
  const session = createSession({
    status: 'active',
    phase: 'active',
    elapsedSeconds: 40,
    activeElapsedSeconds: 30,
  });

  const result = pauseExerciseSession(session);

  assert.equal(result.status, 'paused');
  assert.ok(result.pausedAt);
  assert.ok(Number.isFinite(Date.parse(result.pausedAt)));
  assert.equal(result.elapsedSeconds, 40);
  assert.equal(result.activeElapsedSeconds, 30);
});

// 7. Invalid Pause

test('Aktif olmayan oturum duraklatılmaz', () => {
  for (const status of [
    'idle',
    'paused',
    'completed',
    'cancelled',
  ]) {
    const session = createSession({ status });

    assert.equal(
      pauseExerciseSession(session),
      session,
    );
  }
});

// 8. Resume Session

test('Duraklatılmış oturuma devam edilir', () => {
  const session = createSession({
    status: 'paused',
    phase: 'paused',
    pausedAt: '2026-12-04T10:00:00.000Z',
    elapsedSeconds: 55,
    activeElapsedSeconds: 40,
  });

  const result = resumeExerciseSession(session);

  assert.equal(result.status, 'active');
  assert.equal(result.pausedAt, null);
  assert.equal(result.elapsedSeconds, 55);
  assert.equal(result.activeElapsedSeconds, 40);
});

// 9. Invalid Resume

test('Duraklatılmamış oturuma devam işlemi uygulanmaz', () => {
  for (const status of [
    'idle',
    'active',
    'completed',
    'cancelled',
  ]) {
    const session = createSession({ status });

    assert.equal(
      resumeExerciseSession(session),
      session,
    );
  }
});

// =========================================================
// Exercise Navigation Tests
// =========================================================

// 10. Next Exercise

test('Sonraki egzersize geçilir', () => {
  const session = createSession();

  const result = goToNextExercise(session);

  assert.equal(result.currentExerciseIndex, 1);
  assert.equal(session.currentExerciseIndex, 0);
});

// 11. Last Exercise Boundary

test('Son egzersizin dışına çıkılmaz', () => {
  const session = createSession({
    currentExerciseIndex: 2,
  });

  const result = goToNextExercise(session);

  assert.equal(result.currentExerciseIndex, 2);
});

// 12. Previous Exercise

test('Önceki egzersize dönülür', () => {
  const session = createSession({
    currentExerciseIndex: 2,
  });

  const result = goToPreviousExercise(session);

  assert.equal(result.currentExerciseIndex, 1);
});

// 13. First Exercise Boundary

test('İlk egzersizin öncesine geçilmez', () => {
  const session = createSession({
    currentExerciseIndex: 0,
  });

  const result = goToPreviousExercise(session);

  assert.equal(result.currentExerciseIndex, 0);
});

// 14. Empty Exercise Navigation

test('Boş oturumda egzersiz geçişi yapılmaz', () => {
  const session = createSession({
    exercises: [],
  });

  assert.equal(
    goToNextExercise(session),
    session,
  );

  assert.equal(
    goToPreviousExercise(session),
    session,
  );
});

// =========================================================
// Session Finalization Tests
// =========================================================

// 15. Complete Session

test('Egzersiz oturumu tamamlanır', () => {
  const session = createSession({
    status: 'active',
    phase: 'active',
    currentExerciseIndex: 2,

    completedExerciseIds: [
      'program-exercise-1',
      'program-exercise-2',
      'program-exercise-3',
    ],

    elapsedSeconds: 160,
    activeElapsedSeconds: 135,
  });

  const result = completeExerciseSession(session);

  assert.equal(result.status, 'completed');
  assert.equal(result.phase, 'completed');
  assert.ok(result.completedAt);
  assert.ok(Number.isFinite(Date.parse(result.completedAt)));

  assert.equal(result.pausedAt, null);
  assert.equal(result.elapsedSeconds, 160);
  assert.equal(result.activeElapsedSeconds, 135);
});

// 16. Complete Session Twice

test('Tamamlanan oturum tekrar tamamlanmaz', () => {
  const completed = completeExerciseSession(
    createSession(),
  );

  assert.equal(
    completeExerciseSession(completed),
    completed,
  );
});

// 17. Cancel Session

test('Yarıda bırakılan oturum iptal edilir ve süreleri korunur', () => {
  const session = createSession({
    status: 'active',
    phase: 'active',

    completedExerciseIds: [
      'program-exercise-1',
    ],

    elapsedSeconds: 50,
    activeElapsedSeconds: 40,
  });

  const result = cancelExerciseSession(session);

  assert.equal(result.status, 'cancelled');
  assert.ok(result.completedAt);
  assert.ok(Number.isFinite(Date.parse(result.completedAt)));

  assert.equal(result.pausedAt, null);
  assert.equal(result.elapsedSeconds, 50);
  assert.equal(result.activeElapsedSeconds, 40);

  assert.deepEqual(
    result.completedExerciseIds,
    ['program-exercise-1'],
  );
});

// 18. Cancel Session Twice

test('İptal edilen oturum tekrar iptal edilmez', () => {
  const cancelled = cancelExerciseSession(
    createSession(),
  );

  assert.equal(
    cancelExerciseSession(cancelled),
    cancelled,
  );
});

// 19. Terminal Session Protection

test('Tamamlanan veya iptal edilen oturum yeniden değiştirilemez', () => {
  for (const status of [
    'completed',
    'cancelled',
  ]) {
    const session = createSession({
      status,
      currentExerciseIndex: 1,
    });

    for (const operation of [
      startExerciseSession,
      pauseExerciseSession,
      resumeExerciseSession,
      goToNextExercise,
      goToPreviousExercise,
      completeExerciseSession,
      cancelExerciseSession,
    ]) {
      assert.equal(
        operation(session),
        session,
      );
    }
  }
});

// =========================================================
// Exercise Progress Tests
// =========================================================

// 20. Initial Progress

test('Yeni oturumun ilerlemesi sıfırdır', () => {
  const result = getExerciseSessionProgress(
    createSession(),
  );

  assert.deepEqual(result, {
    currentExerciseIndex: 0,
    completedExerciseCount: 0,
    totalExerciseCount: 3,
    progressPercentage: 0,
  });
});

// 21. Partial Progress

test('Kısmi egzersiz ilerlemesi doğru hesaplanır', () => {
  const session = createSession({
    currentExerciseIndex: 1,

    completedExerciseIds: [
      'program-exercise-1',
    ],
  });

  const result = getExerciseSessionProgress(session);

  assert.equal(result.currentExerciseIndex, 1);
  assert.equal(result.completedExerciseCount, 1);
  assert.equal(result.totalExerciseCount, 3);

  assert.equal(
    result.progressPercentage,
    (1 / 3) * 100,
  );
});

// 22. Duplicate Completed Exercises

test('Tekrarlanan tamamlanmış hareketler çift sayılmaz', () => {
  const session = createSession({
    completedExerciseIds: [
      'program-exercise-1',
      'program-exercise-1',
      'program-exercise-2',
      'program-exercise-2',
    ],
  });

  const result = getExerciseSessionProgress(session);

  assert.equal(result.completedExerciseCount, 2);

  assert.equal(
    result.progressPercentage,
    (2 / 3) * 100,
  );
});

// 23. Invalid Completed Exercise IDs

test('Oturuma ait olmayan hareket kimlikleri sayılmaz', () => {
  const session = createSession({
    completedExerciseIds: [
      'program-exercise-1',
      'unknown-exercise',
      'invalid-exercise',
    ],
  });

  const result = getExerciseSessionProgress(session);

  assert.equal(result.completedExerciseCount, 1);
});

// 24. Full Progress

test('Tüm hareketler tamamlandığında ilerleme yüzde 100 olur', () => {
  const session = createSession({
    currentExerciseIndex: 2,

    completedExerciseIds: [
      'program-exercise-1',
      'program-exercise-2',
      'program-exercise-3',
    ],
  });

  const result = getExerciseSessionProgress(session);

  assert.equal(result.completedExerciseCount, 3);
  assert.equal(result.progressPercentage, 100);
});

// 25. Empty Progress

test('Boş oturumda ilerleme güvenli şekilde hesaplanır', () => {
  const session = createSession({
    exercises: [],
    completedExerciseIds: ['unknown-exercise'],
  });

  assert.deepEqual(
    getExerciseSessionProgress(session),
    {
      currentExerciseIndex: 0,
      completedExerciseCount: 0,
      totalExerciseCount: 0,
      progressPercentage: 0,
    },
  );
});

// 26. Progress Index Boundaries

test('İlerleme hesaplamasında hareket indeksi sınırlandırılır', () => {
  const negative = getExerciseSessionProgress(
    createSession({
      currentExerciseIndex: -10,
    }),
  );

  const overflow = getExerciseSessionProgress(
    createSession({
      currentExerciseIndex: 100,
    }),
  );

  assert.equal(negative.currentExerciseIndex, 0);
  assert.equal(overflow.currentExerciseIndex, 2);
});

// =========================================================
// Session Duration and Summary Tests
// =========================================================

// 27. Session Summary

test('Aktif egzersiz ve toplam oturum süreleri ayrı tutulur', () => {
  const session = createSession({
    elapsedSeconds: 160,
    activeElapsedSeconds: 135,

    completedExerciseIds: [
      'program-exercise-1',
      'program-exercise-2',
      'program-exercise-3',
    ],
  });

  const result = getExerciseSessionSummary(session);

  assert.deepEqual(result, {
    completedExerciseCount: 3,
    totalExerciseCount: 3,
    elapsedSeconds: 160,
    activeElapsedSeconds: 135,
    progressPercentage: 100,
  });

  assert.equal(
    result.elapsedSeconds - result.activeElapsedSeconds,
    25,
  );
});

// 28. Invalid Duration Values

test('Geçersiz süre değerleri sıfıra dönüştürülür', () => {
  for (const seconds of [
    -1,
    -100,
    NaN,
    Infinity,
    -Infinity,
  ]) {
    const session = createSession({
      elapsedSeconds: seconds,
      activeElapsedSeconds: seconds,
    });

    const result = getExerciseSessionSummary(session);

    assert.equal(result.elapsedSeconds, 0);
    assert.equal(result.activeElapsedSeconds, 0);
  }
});

// 29. Decimal Duration Values

test('Ondalıklı süreler tam saniyeye dönüştürülür', () => {
  const session = createSession({
    elapsedSeconds: 120.9,
    activeElapsedSeconds: 95.7,
  });

  const result = getExerciseSessionSummary(session);

  assert.equal(result.elapsedSeconds, 120);
  assert.equal(result.activeElapsedSeconds, 95);
});

// 30. Active Duration Boundary

test('Aktif egzersiz süresi toplam oturum süresini aşamaz', () => {
  const session = createSession({
    elapsedSeconds: 100,
    activeElapsedSeconds: 150,
  });

  const result = getExerciseSessionSummary(session);

  assert.equal(result.elapsedSeconds, 100);
  assert.equal(result.activeElapsedSeconds, 100);
});