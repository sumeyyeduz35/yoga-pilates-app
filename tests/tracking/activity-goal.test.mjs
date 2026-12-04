import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

// Resolve extensionless TypeScript imports in Node.js.

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (
        error.code === 'ERR_MODULE_NOT_FOUND' &&
        specifier.startsWith('.') &&
        !/\.[a-z]+$/i.test(specifier)
      ) {
        return nextResolve(
          `${specifier}.ts`,
          context,
        );
      }

      throw error;
    }
  },
});

const {
  isValidActivityGoal,
  resolveActivityGoalMinutes,
  calculateActivityGoalProgress,
} = await import(
  '../../src/features/tracking/utils/activity-goal.ts'
);

const {
  DEFAULT_ACTIVITY_GOAL_MINUTES,
  MIN_ACTIVITY_GOAL_MINUTES,
  MAX_ACTIVITY_GOAL_MINUTES,
  ACTIVITY_GOAL_PRESETS,
} = await import(
  '../../src/features/tracking/types/activity-goal.ts'
);

// =========================================================
// 1. Goal Constants
// =========================================================

test('default activity goal is 40 minutes', () => {
  assert.equal(DEFAULT_ACTIVITY_GOAL_MINUTES, 40);
});

test('minimum activity goal is 5 minutes', () => {
  assert.equal(MIN_ACTIVITY_GOAL_MINUTES, 5);
});

test('maximum activity goal is 180 minutes', () => {
  assert.equal(MAX_ACTIVITY_GOAL_MINUTES, 180);
});

test('all preset goals are valid', () => {
  for (const minutes of ACTIVITY_GOAL_PRESETS) {
    assert.equal(isValidActivityGoal(minutes), true);
  }
});

// =========================================================
// 2. Goal Validation
// =========================================================

test('accepts minimum goal', () => {
  assert.equal(isValidActivityGoal(5), true);
});

test('accepts maximum goal', () => {
  assert.equal(isValidActivityGoal(180), true);
});

test('accepts custom integer goal', () => {
  assert.equal(isValidActivityGoal(47), true);
});

test('rejects goal below minimum', () => {
  assert.equal(isValidActivityGoal(4), false);
});

test('rejects goal above maximum', () => {
  assert.equal(isValidActivityGoal(181), false);
});

test('rejects zero goal', () => {
  assert.equal(isValidActivityGoal(0), false);
});

test('rejects negative goal', () => {
  assert.equal(isValidActivityGoal(-20), false);
});

test('rejects decimal goal', () => {
  assert.equal(isValidActivityGoal(40.5), false);
});

test('rejects string goal', () => {
  assert.equal(isValidActivityGoal('40'), false);
});

test('rejects null and undefined', () => {
  assert.equal(isValidActivityGoal(null), false);
  assert.equal(isValidActivityGoal(undefined), false);
});

test('rejects NaN and infinite values', () => {
  assert.equal(isValidActivityGoal(NaN), false);
  assert.equal(isValidActivityGoal(Infinity), false);
  assert.equal(isValidActivityGoal(-Infinity), false);
});

test('rejects boolean and object values', () => {
  assert.equal(isValidActivityGoal(true), false);
  assert.equal(isValidActivityGoal({}), false);
  assert.equal(isValidActivityGoal([]), false);
});

// =========================================================
// 3. Goal Resolution
// =========================================================

test('returns valid stored goal', () => {
  assert.equal(resolveActivityGoalMinutes(60), 60);
});

test('returns default for missing goal', () => {
  assert.equal(resolveActivityGoalMinutes(null), 40);
  assert.equal(resolveActivityGoalMinutes(undefined), 40);
});

test('returns default for invalid goal', () => {
  assert.equal(resolveActivityGoalMinutes(0), 40);
  assert.equal(resolveActivityGoalMinutes(181), 40);
  assert.equal(resolveActivityGoalMinutes('40'), 40);
});

// =========================================================
// 4. Goal Progress
// =========================================================

test('calculates empty activity progress', () => {
  const result = calculateActivityGoalProgress(0, 40);

  assert.equal(result.goalSeconds, 2400);
  assert.equal(result.completedSeconds, 0);
  assert.equal(result.remainingSeconds, 2400);
  assert.equal(result.remainingMinutes, 40);
  assert.equal(result.percentage, 0);
  assert.equal(result.isCompleted, false);
});

test('calculates 25 percent progress', () => {
  const result = calculateActivityGoalProgress(600, 40);

  assert.equal(result.completedMinutes, 10);
  assert.equal(result.remainingMinutes, 30);
  assert.equal(result.percentage, 25);
  assert.equal(result.isCompleted, false);
});

test('calculates 50 percent progress', () => {
  const result = calculateActivityGoalProgress(1200, 40);

  assert.equal(result.percentage, 50);
  assert.equal(result.remainingMinutes, 20);
});

test('calculates 75 percent progress', () => {
  const result = calculateActivityGoalProgress(1800, 40);

  assert.equal(result.percentage, 75);
  assert.equal(result.remainingMinutes, 10);
});

test('recognizes exactly completed goal', () => {
  const result = calculateActivityGoalProgress(2400, 40);

  assert.equal(result.percentage, 100);
  assert.equal(result.remainingSeconds, 0);
  assert.equal(result.remainingMinutes, 0);
  assert.equal(result.isCompleted, true);
});

test('caps percentage when goal is exceeded', () => {
  const result = calculateActivityGoalProgress(3600, 40);

  assert.equal(result.percentage, 100);
  assert.equal(result.completedMinutes, 60);
  assert.equal(result.remainingSeconds, 0);
  assert.equal(result.isCompleted, true);
});

test('does not complete goal one second early', () => {
  const result = calculateActivityGoalProgress(2399, 40);

  assert.equal(result.percentage, 99);
  assert.equal(result.remainingSeconds, 1);
  assert.equal(result.remainingMinutes, 1);
  assert.equal(result.isCompleted, false);
});

test('preserves partial minute activity duration', () => {
  const result = calculateActivityGoalProgress(147, 40);

  assert.equal(result.completedSeconds, 147);
  assert.equal(result.completedMinutes, 2.45);
  assert.equal(result.remainingSeconds, 2253);
  assert.equal(result.percentage, 6);
});

test('calculates progress for custom goal', () => {
  const result = calculateActivityGoalProgress(1800, 60);

  assert.equal(result.goalMinutes, 60);
  assert.equal(result.goalSeconds, 3600);
  assert.equal(result.percentage, 50);
  assert.equal(result.remainingMinutes, 30);
});

test('recalculates progress after goal change', () => {
  const before = calculateActivityGoalProgress(1200, 40);
  const after = calculateActivityGoalProgress(1200, 20);

  assert.equal(before.percentage, 50);
  assert.equal(after.percentage, 100);
  assert.equal(after.isCompleted, true);
  assert.equal(after.completedSeconds, before.completedSeconds);
});

test('uses default goal when goal is omitted', () => {
  const result = calculateActivityGoalProgress(1200);

  assert.equal(result.goalMinutes, 40);
  assert.equal(result.percentage, 50);
});

test('uses default goal when supplied goal is invalid', () => {
  const result = calculateActivityGoalProgress(1200, 0);

  assert.equal(result.goalMinutes, 40);
  assert.equal(result.percentage, 50);
});

test('normalizes negative activity duration', () => {
  const result = calculateActivityGoalProgress(-100, 40);

  assert.equal(result.completedSeconds, 0);
  assert.equal(result.percentage, 0);
  assert.equal(result.isCompleted, false);
});

test('normalizes invalid activity durations', () => {
  for (const duration of [NaN, Infinity, -Infinity]) {
    const result = calculateActivityGoalProgress(duration, 40);

    assert.equal(result.completedSeconds, 0);
    assert.equal(result.percentage, 0);
    assert.equal(result.remainingSeconds, 2400);
  }
});

test('normalizes fractional seconds', () => {
  const result = calculateActivityGoalProgress(120.9, 40);

  assert.equal(result.completedSeconds, 120);
  assert.equal(result.completedMinutes, 2);
});

test('supports minimum goal progress', () => {
  const result = calculateActivityGoalProgress(300, 5);

  assert.equal(result.percentage, 100);
  assert.equal(result.isCompleted, true);
});

test('supports maximum goal progress', () => {
  const result = calculateActivityGoalProgress(5400, 180);

  assert.equal(result.percentage, 50);
  assert.equal(result.remainingMinutes, 90);
});