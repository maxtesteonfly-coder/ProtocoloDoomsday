export type GameState = {
  serverTime: string;
  gameStatus: 'closed' | 'scheduled' | 'ready' | 'open';
  scheduledStartTime: string | null;
  globalNotice: { active: boolean; message: string | null; updatedAt: string | null };
  config: {
    maxAttemptsBeforeCooldown: number;
    cooldownSeconds: number;
    tipAttemptsThreshold: number;
    firstTipDelaySeconds: number;
    tipIntervalSeconds: number;
    unlimitedAttemptsEnabled: boolean;
    unlimitedAfterSeconds: number;
    autoAnswerAfterSeconds: number;
    pollIntervalSeconds: number;
  };
  vault: {
    totalKeys: number;
    collectedCount: number;
    keys: Array<{ missionId: string; code: string | null; unlocked: boolean }>;
    consolidationReady: boolean;
    consolidated: boolean;
    redemptionCode: string | null;
  };
  missions: Mission[];
};

export type Mission = {
  id: string;
  trail: 'alpha' | 'beta' | 'gamma';
  stoneName: string;
  stoneColor: string;
  status: 'locked' | 'available' | 'active' | 'completed';
  currentPart: number;
  unlockedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  wrongAttempts: number;
  cooldownUntil: string | null;
  partState: null | {
    part: number;
    floor: string;
    location: string;
    mainTip: string;
    unlockedTips: Array<{ level: number; text: string }>;
    totalAttempts: number;
    wrongAttempts: number;
    attemptsUntilCooldown: number | null;
    cooldownUntil: string | null;
    unlimitedAttempts: boolean;
    elapsedSeconds: number;
    nextTipAt: string | null;
    attemptsUntilNextTip: number;
    answerReleased: boolean;
    releasedAnswer: string | null;
    answerPhotoUrl: string | null;
  };
  key: { code: string | null; unlocked: boolean };
};

export type AdminDashboard = {
  state: GameState;
  metrics: {
    completionPercent: number;
    totalAttempts: number;
    stages: Array<{
      missionId: string;
      part: number;
      status: string;
      totalAttempts: number;
      wrongAttempts: number;
      unlockedTips: number[];
      maximumTipLevel: number;
      unlimitedAttempts: boolean;
      elapsedSeconds: number;
      completedAt: string | null;
      cooldownUntil: string | null;
    }>;
    tipExposure: Array<{ level: number; stages: number }>;
    unusedTips: Array<{ missionId: string; part: number; level: number; text: string }>;
  };
};
