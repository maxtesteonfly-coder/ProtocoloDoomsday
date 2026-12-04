import { MissionPart } from '../persistence/mission-part.entity';

const ATTEMPTS_PER_TIP_TIME_REDUCTION = 4;
const TIP_TIME_REDUCTION_SECONDS = 180;

export type TipScheduleState = Pick<
  MissionPart,
  | 'unlockedAt'
  | 'firstTipUnlockedAt'
  | 'secondTipUnlockedAt'
  | 'attemptsAtSecondTip'
  | 'wrongAttempts'
  | 'unlockedTips'
  | 'cooldownUntil'
>;

export function getTipReleaseAt(
  part: TipScheduleState,
  level: number,
  firstTipDelaySeconds: number,
  tipIntervalSeconds: number
): Date | null {
  if (!part.unlockedAt || level < 1 || level > 3) return null;
  if (level === 1) {
    if (part.firstTipUnlockedAt) return part.firstTipUnlockedAt;
    return firstTipDelaySeconds > 0
      ? new Date(part.unlockedAt.getTime() + firstTipDelaySeconds * 1000)
      : null;
  }

  const firstTipAt = part.firstTipUnlockedAt ??
    getTipReleaseAt(part, 1, firstTipDelaySeconds, tipIntervalSeconds);
  if (!firstTipAt || tipIntervalSeconds <= 0) return null;
  if (level === 2) {
    return part.secondTipUnlockedAt ??
      new Date(firstTipAt.getTime() + tipIntervalSeconds * 1000);
  }

  const secondTipAt = part.secondTipUnlockedAt ??
    getTipReleaseAt(part, 2, firstTipDelaySeconds, tipIntervalSeconds);
  if (!secondTipAt) return null;
  const attemptsAfterSecondTip = part.unlockedTips.includes(2)
    ? Math.max(0, part.wrongAttempts - part.attemptsAtSecondTip)
    : 0;
  const reductions = Math.floor(attemptsAfterSecondTip / ATTEMPTS_PER_TIP_TIME_REDUCTION);
  const adjustedInterval = Math.max(
    0,
    tipIntervalSeconds - reductions * TIP_TIME_REDUCTION_SECONDS
  );
  return new Date(secondTipAt.getTime() + adjustedInterval * 1000);
}

export function getDueTipLevels(
  part: TipScheduleState,
  now: Date,
  firstTipDelaySeconds: number,
  tipIntervalSeconds: number
): number[] {
  return [1, 2, 3].filter((level) => {
    if (part.unlockedTips.includes(level)) return false;
    const releaseAt = getTipReleaseAt(part, level, firstTipDelaySeconds, tipIntervalSeconds);
    return releaseAt !== null && releaseAt <= now;
  });
}

export function unlockTip(part: TipScheduleState, level: number, unlockedAt: Date): void {
  if (!part.unlockedTips.includes(level)) {
    part.unlockedTips.push(level);
    part.unlockedTips.sort((a, b) => a - b);
  }
  if (level === 1 && !part.firstTipUnlockedAt) {
    part.firstTipUnlockedAt = unlockedAt;
  }
  if (level === 2 && !part.secondTipUnlockedAt) {
    part.secondTipUnlockedAt = unlockedAt;
    part.attemptsAtSecondTip = part.wrongAttempts;
  }
  if (level === 3) part.cooldownUntil = null;
}

export function getCooldownAttemptLimit(
  part: Pick<MissionPart, 'unlockedTips'>,
  configuredLimit: number
): number | null {
  if (part.unlockedTips.includes(3)) return null;
  return configuredLimit * (part.unlockedTips.includes(2) ? 2 : 1);
}

export function getAttemptsSinceSecondTip(
  part: Pick<MissionPart, 'unlockedTips' | 'wrongAttempts' | 'attemptsAtSecondTip'>
): number {
  return part.unlockedTips.includes(2)
    ? Math.max(0, part.wrongAttempts - part.attemptsAtSecondTip)
    : part.wrongAttempts;
}

export function getAttemptsUntilCooldown(
  part: Pick<MissionPart, 'unlockedTips' | 'wrongAttempts' | 'attemptsAtSecondTip'>,
  configuredLimit: number
): number | null {
  const limit = getCooldownAttemptLimit(part, configuredLimit);
  if (limit === null) return null;
  const attemptsSinceSecondTip = getAttemptsSinceSecondTip(part);
  return Math.max(0, limit - (attemptsSinceSecondTip % limit));
}
