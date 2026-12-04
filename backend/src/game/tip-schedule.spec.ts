import {
  getAttemptsUntilCooldown,
  getCooldownAttemptLimit,
  getDueTipLevels,
  getTipReleaseAt,
  TipScheduleState,
  unlockTip
} from './tip-schedule';

describe('tip schedule', () => {
  const stageStart = new Date('2026-12-04T12:00:00Z');
  const createPart = (overrides: Partial<TipScheduleState> = {}): TipScheduleState => ({
    unlockedAt: stageStart,
    firstTipUnlockedAt: null,
    secondTipUnlockedAt: null,
    attemptsAtSecondTip: 0,
    wrongAttempts: 0,
    unlockedTips: [],
    cooldownUntil: null,
    ...overrides
  });

  it('schedules each tip after the previous tip is released', () => {
    const part = createPart();
    const firstAt = new Date(stageStart.getTime() + 15 * 60 * 1000);
    const secondAt = new Date(firstAt.getTime() + 10 * 60 * 1000);
    const thirdAt = new Date(secondAt.getTime() + 10 * 60 * 1000);

    expect(getTipReleaseAt(part, 1, 900, 600)).toEqual(firstAt);
    expect(getDueTipLevels(part, new Date(firstAt.getTime() - 1), 900, 600)).toEqual([]);
    expect(getDueTipLevels(part, firstAt, 900, 600)).toEqual([1]);

    unlockTip(part, 1, firstAt);
    expect(getTipReleaseAt(part, 2, 900, 600)).toEqual(secondAt);
    unlockTip(part, 2, secondAt);
    expect(getTipReleaseAt(part, 3, 900, 600)).toEqual(thirdAt);
  });

  it('subtracts three minutes from the third-tip delay for each four wrong attempts after tip two', () => {
    const secondAt = new Date(stageStart.getTime() + 20 * 60 * 1000);
    const part = createPart({
      secondTipUnlockedAt: secondAt,
      unlockedTips: [1, 2],
      attemptsAtSecondTip: 5,
      wrongAttempts: 8
    });

    expect(getTipReleaseAt(part, 3, 900, 600)).toEqual(
      new Date(secondAt.getTime() + 10 * 60 * 1000)
    );
    part.wrongAttempts = 9;
    expect(getTipReleaseAt(part, 3, 900, 600)).toEqual(
      new Date(secondAt.getTime() + 7 * 60 * 1000)
    );
    expect(getDueTipLevels(
      part,
      new Date(secondAt.getTime() + 6 * 60 * 1000),
      900,
      600
    )).toEqual([]);
    expect(getDueTipLevels(
      part,
      new Date(secondAt.getTime() + 7 * 60 * 1000),
      900,
      600
    )).toEqual([3]);
    part.wrongAttempts = 13;
    expect(getTipReleaseAt(part, 3, 900, 600)).toEqual(
      new Date(secondAt.getTime() + 4 * 60 * 1000)
    );
    part.wrongAttempts = 21;
    expect(getTipReleaseAt(part, 3, 900, 600)).toEqual(secondAt);
    part.cooldownUntil = new Date(secondAt.getTime() + 2 * 60 * 1000);
    unlockTip(part, 3, secondAt);
    expect(part.cooldownUntil).toBeNull();
  });

  it('doubles the cooldown attempt limit after tip two and disables cooldown after tip three', () => {
    const part = createPart();
    expect(getCooldownAttemptLimit(part, 2)).toBe(2);
    part.unlockedTips = [1, 2];
    part.attemptsAtSecondTip = 5;
    part.wrongAttempts = 8;
    expect(getCooldownAttemptLimit(part, 2)).toBe(4);
    expect(getAttemptsUntilCooldown(part, 2)).toBe(1);
    part.wrongAttempts = 9;
    expect(getAttemptsUntilCooldown(part, 2)).toBe(4);
    part.unlockedTips.push(3);
    expect(getCooldownAttemptLimit(part, 2)).toBeNull();
    expect(getAttemptsUntilCooldown(part, 2)).toBeNull();
  });

  it('keeps timing disabled when its configured delay is zero', () => {
    const part = createPart();
    expect(getTipReleaseAt(part, 1, 0, 600)).toBeNull();
    unlockTip(part, 1, stageStart);
    expect(getTipReleaseAt(part, 2, 900, 0)).toBeNull();
  });
});
