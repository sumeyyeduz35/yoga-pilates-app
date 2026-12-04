import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test, { beforeEach } from 'node:test';

// Node.js test ortamında uzantısız
// TypeScript servis importunu çözümle.

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      specifier === './services/exercise-session-service' &&
      context.parentURL?.endsWith('/exercise-session-store.ts')
    ) {
      return nextResolve(
        `${specifier}.ts`,
        context,
      );
    }

    return nextResolve(specifier, context);
  },
});

const { useExerciseSessionStore } = await import(
  '../../src/features/exercise-session/exercise-session-store.ts'
);

// =========================================================
// Exercise Session Store Tests
// =========================================================

// 1. Test Helpers

function getStore() {
  return useExerciseSessionStore.getState();
}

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
        durationSeconds: 3,
        repetitionCount: null,
        restSeconds: 2,
      },
      {
        id: 'program-exercise-2',
        exerciseId: 'exercise-2',
        exerciseSlug: 'exercise-two',
        name: 'Hareket 2',
        order: 1,
        durationSeconds: 5,
        repetitionCount: null,
        restSeconds: 0,
      },
    ],

    ...overrides,
  };
}

function startActiveExercise() {
  getStore().startCountdown();

  for (let index = 0; index < 3; index++) {
    getStore().decrementCountdown();
  }

  getStore().startCurrentExercise();
}

function tickExercise() {
  getStore().incrementElapsedSeconds();
  getStore().decrementRemainingSeconds();
}

function tickRest() {
  getStore().incrementElapsedSeconds();
  getStore().decrementRest();
}

beforeEach(() => {
  getStore().clearSession();
});

// =========================================================
// Initialization Tests
// =========================================================

// 1

test('Store başlangıçta boş durumdadır', () => {
  const state = getStore();

  assert.equal(state.session, null);
  assert.equal(state.remainingSeconds, null);
  assert.equal(state.restRemainingSeconds, null);
  assert.equal(state.countdownSeconds, null);
});

// 2

test('Yeni oturum doğru şekilde oluşturulur', () => {
  const session = createSession();

  getStore().setSession(session);

  assert.deepEqual(
    getStore().session,
    session,
  );

  assert.equal(getStore().remainingSeconds, null);
  assert.equal(getStore().countdownSeconds, null);
  assert.equal(getStore().restRemainingSeconds, null);
});

// 3

test('Yeni oturum eski sayaçları sıfırlar', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  tickExercise();

  getStore().setSession(
    createSession({ id: 'session-2' }),
  );

  const state = getStore();

  assert.equal(state.session.id, 'session-2');
  assert.equal(state.session.elapsedSeconds, 0);
  assert.equal(state.session.activeElapsedSeconds, 0);
  assert.equal(state.remainingSeconds, null);
  assert.equal(state.restRemainingSeconds, null);
  assert.equal(state.countdownSeconds, null);
});

// 4

test('Oturum temizlendiğinde bütün sayaçlar sıfırlanır', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  tickExercise();

  getStore().clearSession();

  const state = getStore();

  assert.equal(state.session, null);
  assert.equal(state.remainingSeconds, null);
  assert.equal(state.restRemainingSeconds, null);
  assert.equal(state.countdownSeconds, null);
});

// =========================================================
// Countdown Tests
// =========================================================

// 5

test('Hazırlık ekranından üç saniyelik geri sayım başlar', () => {
  getStore().setSession(createSession());

  getStore().startCountdown();

  assert.equal(getStore().session.phase, 'countdown');
  assert.equal(getStore().countdownSeconds, 3);
});

// 6

test('Geri sayım sıfırın altına düşmez', () => {
  getStore().setSession(createSession());

  getStore().startCountdown();

  for (let index = 0; index < 10; index++) {
    getStore().decrementCountdown();
  }

  assert.equal(getStore().countdownSeconds, 0);
});

// 7

test('Geri sayım bitmeden egzersiz başlatılmaz', () => {
  getStore().setSession(createSession());

  getStore().startCountdown();
  getStore().startCurrentExercise();

  assert.equal(getStore().session.phase, 'countdown');
  assert.equal(getStore().countdownSeconds, 3);
});

// 8

test('Geri sayım tamamlandığında aktif egzersiz başlar', () => {
  getStore().setSession(createSession());

  startActiveExercise();

  const state = getStore();

  assert.equal(state.session.phase, 'active');
  assert.equal(state.session.status, 'active');
  assert.equal(state.remainingSeconds, 3);
  assert.equal(state.countdownSeconds, null);
  assert.ok(state.session.startedAt);
});

// 9

test('Geri sayım egzersiz süresine dahil edilmez', () => {
  getStore().setSession(createSession());

  getStore().startCountdown();

  for (let index = 0; index < 3; index++) {
    getStore().incrementElapsedSeconds();
    getStore().decrementCountdown();
  }

  assert.equal(getStore().session.elapsedSeconds, 0);
  assert.equal(getStore().session.activeElapsedSeconds, 0);
});

// 10

test('Egzersizi olmayan oturumda geri sayım başlamaz', () => {
  getStore().setSession(
    createSession({ exercises: [] }),
  );

  getStore().startCountdown();

  assert.equal(getStore().session.phase, 'ready');
  assert.equal(getStore().countdownSeconds, null);
});

// =========================================================
// Active Exercise Timer Tests
// =========================================================

// 11

test('Aktif egzersizde toplam ve aktif süre artar', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  tickExercise();

  const state = getStore();

  assert.equal(state.session.elapsedSeconds, 1);
  assert.equal(state.session.activeElapsedSeconds, 1);
  assert.equal(state.remainingSeconds, 2);
});

// 12

test('Egzersizin son saniyesi süreye dahil edilir', () => {
  getStore().setSession(createSession());

  startActiveExercise();

  for (let index = 0; index < 3; index++) {
    tickExercise();
  }

  const state = getStore();

  assert.equal(state.remainingSeconds, 0);
  assert.equal(state.session.elapsedSeconds, 3);
  assert.equal(state.session.activeElapsedSeconds, 3);
});

// 13

test('Egzersiz süresi sıfırlandıktan sonra sayaç artmaz', () => {
  getStore().setSession(createSession());

  startActiveExercise();

  for (let index = 0; index < 10; index++) {
    tickExercise();
  }

  const state = getStore();

  assert.equal(state.remainingSeconds, 0);
  assert.equal(state.session.elapsedSeconds, 3);
  assert.equal(state.session.activeElapsedSeconds, 3);
});

// 14

test('Hazırlık aşamasında süre sayılmaz', () => {
  getStore().setSession(createSession());

  getStore().incrementElapsedSeconds();

  assert.equal(getStore().session.elapsedSeconds, 0);
  assert.equal(getStore().session.activeElapsedSeconds, 0);
});

// 15

test('Tekrar bazlı egzersizde aktif süre ölçülür', () => {
  const session = createSession();

  session.exercises[0] = {
    ...session.exercises[0],
    durationSeconds: null,
    repetitionCount: 10,
  };

  getStore().setSession(session);

  startActiveExercise();

  for (let index = 0; index < 5; index++) {
    tickExercise();
  }

  const state = getStore();

  assert.equal(state.remainingSeconds, null);
  assert.equal(state.session.elapsedSeconds, 5);
  assert.equal(state.session.activeElapsedSeconds, 5);
});

// =========================================================
// Pause and Resume Tests
// =========================================================

// 16

test('Aktif egzersiz duraklatılabilir', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  getStore().pause();

  assert.equal(getStore().session.phase, 'paused');
  assert.equal(getStore().session.status, 'paused');
  assert.ok(getStore().session.pausedAt);
});

// 17

test('Duraklatılan egzersizde sayaçlar ilerlemez', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  tickExercise();

  getStore().pause();

  for (let index = 0; index < 5; index++) {
    tickExercise();
  }

  const state = getStore();

  assert.equal(state.remainingSeconds, 2);
  assert.equal(state.session.elapsedSeconds, 1);
  assert.equal(state.session.activeElapsedSeconds, 1);
});

// 18

test('Egzersiz kaldığı süreden devam eder', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  tickExercise();

  getStore().pause();
  getStore().resume();

  assert.equal(getStore().session.status, 'active');
  assert.equal(getStore().session.phase, 'active');
  assert.equal(getStore().session.pausedAt, null);

  tickExercise();

  assert.equal(getStore().remainingSeconds, 1);
  assert.equal(getStore().session.elapsedSeconds, 2);
  assert.equal(getStore().session.activeElapsedSeconds, 2);
});

// =========================================================
// Rest Timer Tests
// =========================================================

// 19

test('Dinlenme aşaması doğru şekilde başlar', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  getStore().startRest(2);

  const state = getStore();

  assert.equal(state.session.phase, 'resting');
  assert.equal(state.session.status, 'active');
  assert.equal(state.restRemainingSeconds, 2);
  assert.equal(state.remainingSeconds, null);
});

// 20

test('Dinlenme yalnızca toplam oturum süresini artırır', () => {
  getStore().setSession(createSession());

  startActiveExercise();

  for (let index = 0; index < 3; index++) {
    tickExercise();
  }

  getStore().startRest(2);

  tickRest();
  tickRest();

  const state = getStore();

  assert.equal(state.restRemainingSeconds, 0);
  assert.equal(state.session.elapsedSeconds, 5);
  assert.equal(state.session.activeElapsedSeconds, 3);
});

// 21

test('Dinlenme bittiğinde toplam süre artmaya devam etmez', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  getStore().startRest(2);

  for (let index = 0; index < 10; index++) {
    tickRest();
  }

  const state = getStore();

  assert.equal(state.restRemainingSeconds, 0);
  assert.equal(state.session.elapsedSeconds, 2);
  assert.equal(state.session.activeElapsedSeconds, 0);
});

// 22

test('Geçersiz dinlenme süreleri reddedilir', () => {
  getStore().setSession(createSession());

  startActiveExercise();

  for (const seconds of [
    0,
    -1,
    NaN,
    Infinity,
    -Infinity,
  ]) {
    getStore().startRest(seconds);

    assert.equal(getStore().session.phase, 'active');
    assert.equal(getStore().restRemainingSeconds, null);
  }
});

// 23

test('Dinlenme tamamlanınca sonraki harekete geçilebilir', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  getStore().startRest(2);

  tickRest();
  tickRest();

  getStore().finishRest();
  getStore().nextExercise();

  const state = getStore();

  assert.equal(state.session.currentExerciseIndex, 1);
  assert.equal(state.session.phase, 'ready');
  assert.equal(state.session.status, 'idle');
  assert.equal(state.restRemainingSeconds, null);
});

// =========================================================
// Exercise Progress Tests
// =========================================================

// 24

test('Tamamlanan hareketin kimliği kaydedilir', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  getStore().markCurrentExerciseCompleted();

  assert.deepEqual(
    getStore().session.completedExerciseIds,
    ['program-exercise-1'],
  );
});

// 25

test('Aynı hareket birden fazla kez tamamlanmış sayılmaz', () => {
  getStore().setSession(createSession());

  startActiveExercise();

  for (let index = 0; index < 5; index++) {
    getStore().markCurrentExerciseCompleted();
  }

  assert.deepEqual(
    getStore().session.completedExerciseIds,
    ['program-exercise-1'],
  );
});

// 26

test('Sonraki harekete geçildiğinde önceki süreler korunur', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  tickExercise();

  getStore().markCurrentExerciseCompleted();
  getStore().nextExercise();

  const state = getStore();

  assert.equal(state.session.currentExerciseIndex, 1);
  assert.equal(state.session.elapsedSeconds, 1);
  assert.equal(state.session.activeElapsedSeconds, 1);
  assert.equal(state.session.phase, 'ready');

  assert.deepEqual(
    state.session.completedExerciseIds,
    ['program-exercise-1'],
  );
});

// 27

test('İlk ve son hareket sınırları korunur', () => {
  getStore().setSession(createSession());

  getStore().previousExercise();

  assert.equal(
    getStore().session.currentExerciseIndex,
    0,
  );

  getStore().nextExercise();
  getStore().nextExercise();

  assert.equal(
    getStore().session.currentExerciseIndex,
    1,
  );
});

// 28

test('Önceki harekete dönülünce oturum süresi korunur', () => {
  getStore().setSession(
    createSession({
      currentExerciseIndex: 1,
      elapsedSeconds: 20,
      activeElapsedSeconds: 15,
    }),
  );

  getStore().previousExercise();

  const state = getStore();

  assert.equal(state.session.currentExerciseIndex, 0);
  assert.equal(state.session.elapsedSeconds, 20);
  assert.equal(state.session.activeElapsedSeconds, 15);
  assert.equal(state.session.phase, 'ready');
});

// =========================================================
// Session Finalization Tests
// =========================================================

// 29

test('Tamamlanan oturumun sayaçları temizlenir', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  tickExercise();

  getStore().complete();

  const state = getStore();

  assert.equal(state.session.status, 'completed');
  assert.equal(state.session.phase, 'completed');
  assert.ok(state.session.completedAt);

  assert.equal(state.remainingSeconds, null);
  assert.equal(state.restRemainingSeconds, null);
  assert.equal(state.countdownSeconds, null);

  assert.equal(state.session.elapsedSeconds, 1);
  assert.equal(state.session.activeElapsedSeconds, 1);
});

// 30

test('Tamamlanan oturumda süre sayımı devam etmez', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  tickExercise();

  getStore().complete();

  tickExercise();
  tickRest();

  assert.equal(getStore().session.elapsedSeconds, 1);
  assert.equal(getStore().session.activeElapsedSeconds, 1);
});

// 31

test('İptal edilen oturum kısmi egzersiz süresini korur', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  tickExercise();
  tickExercise();

  getStore().cancel();

  const state = getStore();

  assert.equal(state.session.status, 'cancelled');
  assert.ok(state.session.completedAt);
  assert.equal(state.session.elapsedSeconds, 2);
  assert.equal(state.session.activeElapsedSeconds, 2);

  assert.equal(state.remainingSeconds, null);
  assert.equal(state.restRemainingSeconds, null);
  assert.equal(state.countdownSeconds, null);
});

// 32

test('İptal edilen oturum yeniden başlatılmaz', () => {
  getStore().setSession(createSession());

  startActiveExercise();
  tickExercise();

  getStore().cancel();

  getStore().startCountdown();
  getStore().startCurrentExercise();
  getStore().resume();
  getStore().nextExercise();

  tickExercise();

  const state = getStore();

  assert.equal(state.session.status, 'cancelled');
  assert.equal(state.session.elapsedSeconds, 1);
  assert.equal(state.session.activeElapsedSeconds, 1);
  assert.equal(state.countdownSeconds, null);
});

// 33

test('Sonlandırılmış oturumların ilerleme bilgileri korunur', () => {
  for (const status of [
    'completed',
    'cancelled',
  ]) {
    getStore().setSession(
      createSession({
        status,
        completedExerciseIds: [
          'program-exercise-1',
        ],
      }),
    );

    const snapshot = getStore().session;

    getStore().markCurrentExerciseCompleted();
    getStore().nextExercise();
    getStore().previousExercise();
    getStore().complete();
    getStore().cancel();
    getStore().startRest(10);
    getStore().setPhase('active');

    assert.deepEqual(
      getStore().session,
      snapshot,
    );
  }
});

// =========================================================
// Timer Validation Tests
// =========================================================

// 34

test('Geçersiz kalan süre değerleri kabul edilmez', () => {
  getStore().setSession(createSession());

  startActiveExercise();

  for (const seconds of [
    -1,
    NaN,
    Infinity,
    -Infinity,
  ]) {
    getStore().setRemainingSeconds(seconds);

    assert.equal(getStore().remainingSeconds, 3);
  }
});

// 35

test('Ondalıklı kalan süre tam saniyeye dönüştürülür', () => {
  getStore().setSession(createSession());

  startActiveExercise();

  getStore().setRemainingSeconds(10.8);

  assert.equal(getStore().remainingSeconds, 10);
});

// 36

test('Oturum bulunmadığında işlemler hata oluşturmaz', () => {
  const operations = [
    'startCountdown',
    'decrementCountdown',
    'startCurrentExercise',
    'pause',
    'resume',
    'nextExercise',
    'previousExercise',
    'markCurrentExerciseCompleted',
    'complete',
    'cancel',
    'decrementRemainingSeconds',
    'decrementRest',
    'incrementElapsedSeconds',
  ];

  for (const operation of operations) {
    assert.doesNotThrow(() => {
      getStore()[operation]();
    });
  }

  assert.equal(getStore().session, null);
});

// =========================================================
// Full Session Simulation
// =========================================================

// 37

test('Tam oturumda aktif süre ve dinlenme doğru hesaplanır', () => {
  getStore().setSession(createSession());

  // First exercise: 3 seconds

  startActiveExercise();

  for (let index = 0; index < 3; index++) {
    tickExercise();
  }

  getStore().markCurrentExerciseCompleted();

  // Rest: 2 seconds

  getStore().startRest(2);

  tickRest();
  tickRest();

  getStore().finishRest();
  getStore().nextExercise();

  // Second exercise: 5 seconds

  startActiveExercise();

  for (let index = 0; index < 5; index++) {
    tickExercise();
  }

  getStore().markCurrentExerciseCompleted();
  getStore().complete();

  const state = getStore();

  assert.equal(state.session.status, 'completed');
  assert.equal(state.session.phase, 'completed');

  assert.equal(state.session.elapsedSeconds, 10);
  assert.equal(state.session.activeElapsedSeconds, 8);

  assert.deepEqual(
    state.session.completedExerciseIds,
    [
      'program-exercise-1',
      'program-exercise-2',
    ],
  );

  assert.equal(state.remainingSeconds, null);
  assert.equal(state.restRemainingSeconds, null);
  assert.equal(state.countdownSeconds, null);
});