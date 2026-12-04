import {
  ConflictException,
  ForbiddenException,
  Injectable,
  OnModuleInit
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { GameSettings } from '../persistence/game-settings.entity';
import { Mission } from '../persistence/mission.entity';
import { MissionAttempt } from '../persistence/mission-attempt.entity';
import { MissionPart } from '../persistence/mission-part.entity';
import { MISSION_SEEDS } from '../missions/mission-data';
import { MISSION_IDS, normalizePassword } from '../missions/mission-logic';
import {
  getAttemptsUntilCooldown,
  getDueTipLevels,
  getTipReleaseAt,
  unlockTip
} from './tip-schedule';

@Injectable()
export class GameService implements OnModuleInit {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(GameSettings) private readonly settingsRepo: Repository<GameSettings>,
    @InjectRepository(Mission) private readonly missionRepo: Repository<Mission>,
    @InjectRepository(MissionPart) private readonly partRepo: Repository<MissionPart>,
    @InjectRepository(MissionAttempt) private readonly attemptRepo: Repository<MissionAttempt>
  ) {}

  async onModuleInit() {
    if (!(await this.settingsRepo.exist({ where: { id: 1 } }))) {
      await this.settingsRepo.save(this.settingsRepo.create({ id: 1 }));
    }

    for (const seed of MISSION_SEEDS) {
      if (await this.missionRepo.exist({ where: { id: seed.id } })) {
        for (const [index, part] of seed.parts.entries()) {
          await this.partRepo.update(
            { missionId: seed.id, partNumber: index + 1 },
            { mainTip: part.mainTip, complementaryTips: part.complementaryTips }
          );
        }
        continue;
      }

      const mission = await this.missionRepo.save(this.missionRepo.create({
        id: seed.id,
        trail: seed.trail,
        stoneName: seed.stoneName,
        stoneColor: seed.stoneColor,
        nextMissionId: seed.nextMissionId,
        status: 'locked',
        currentPart: 1
      }));
      const parts = seed.parts.map((part, index) => this.partRepo.create({
        missionId: mission.id,
        partNumber: index + 1,
        floor: part.floor,
        location: part.location,
        answer: part.answer,
        mainTip: part.mainTip,
        complementaryTips: part.complementaryTips,
        unlockedTips: [],
        unlockedAt: null
      }));
      await this.partRepo.save(parts);
    }
  }

  async getSettings(): Promise<GameSettings> {
    const settings = await this.settingsRepo.findOneBy({ id: 1 });
    if (!settings) throw new Error('Configuração do jogo não foi inicializada.');
    return settings;
  }

  async startGame() {
    const settings = await this.getSettings();
    const now = new Date();
    const isScheduled = settings.scheduledStartTime !== null &&
      settings.scheduledStartTime.getTime() <= now.getTime();
    if (!settings.manualOpen && !isScheduled) {
      throw new ForbiddenException('Missões ainda aguardam o horário de abertura.');
    }

    if (!settings.gameStartedAt) {
      settings.gameStartedAt = now;
      await this.settingsRepo.save(settings);
      await this.missionRepo.update({ id: In(['M1', 'M2', 'M3']) }, { status: 'available', unlockedAt: now });
      await this.partRepo.update(
        { missionId: In(['M1', 'M2', 'M3']), partNumber: 1 },
        { unlockedAt: now }
      );
    }

    return this.getPublicState();
  }

  async ensureGameStarted(): Promise<GameSettings> {
    const settings = await this.getSettings();
    if (!settings.gameStartedAt) throw new ForbiddenException('A operação ainda não foi iniciada.');
    return settings;
  }

  async consolidate(passwords: string[]) {
    const settings = await this.getSettings();
    const missions = await this.missionRepo.findBy({ id: In([...MISSION_IDS]) });
    if (missions.filter((mission) => mission.status === 'completed').length !== 6) {
      throw new ConflictException('Conclua as seis missões antes de consolidar as chaves.');
    }
    if (passwords.length !== 6) {
      throw new ConflictException('Informe as seis chaves na ordem das missões.');
    }

    const answers = await this.partRepo.findBy({ partNumber: 2 });
    const byId = new Map(answers.map((part) => [part.missionId, part.answer]));
    const isValid = MISSION_IDS.every((id, index) =>
      normalizePassword(passwords[index] ?? '') === normalizePassword(byId.get(id) ?? '')
    );
    if (!isValid) throw new ConflictException('Uma ou mais chaves não conferem.');

    if (!settings.consolidated) {
      settings.consolidated = true;
      settings.consolidatedAt = new Date();
      await this.settingsRepo.save(settings);
    }

    return {
      serverTime: new Date().toISOString(),
      consolidated: true,
      animationEffect: 'clean_snap',
      redemptionCode: process.env.REDEMPTION_CODE ?? 'DOOMSDAY-SAVASSI-L3',
      redemptionLocation: 'Totem ou diretamente com o administrador no piso L3 / Cinemark'
    };
  }

  async getPublicState() {
    const now = new Date();
    const settings = await this.getSettings();
    const missions = await this.missionRepo.find({ order: { id: 'ASC' } });
    await this.applyAutomaticReleases(missions, settings, now);
    const parts = await this.partRepo.find({ order: { missionId: 'ASC', partNumber: 'ASC' } });
    const partsByMission = new Map<string, MissionPart[]>();
    for (const part of parts) {
      const group = partsByMission.get(part.missionId) ?? [];
      group.push(part);
      partsByMission.set(part.missionId, group);
    }

    const gameStatus = settings.gameStartedAt
      ? 'open'
      : settings.manualOpen || (settings.scheduledStartTime && settings.scheduledStartTime <= now)
        ? 'ready'
        : settings.scheduledStartTime
          ? 'scheduled'
          : 'closed';

    const publicMissions = [];
    for (const mission of missions) {
      const missionParts = partsByMission.get(mission.id) ?? [];
      const activePart = missionParts.find((part) => part.partNumber === mission.currentPart);
      const unlimitedAttempts = settings.unlimitedAttemptsEnabled ||
        (settings.unlimitedAfterSeconds > 0 && mission.startedAt !== null &&
          (now.getTime() - mission.startedAt.getTime()) / 1000 >= settings.unlimitedAfterSeconds) ||
        activePart?.unlockedTips.includes(3) === true;
      const nextTimedTipLevel = [1, 2, 3].find((level) =>
        activePart && !activePart.unlockedTips.includes(level)
      );
      const nextTimedTipAt = activePart && nextTimedTipLevel !== undefined
        ? getTipReleaseAt(
          activePart,
          nextTimedTipLevel,
          settings.firstTipDelaySeconds,
          settings.tipIntervalSeconds
        )
        : null;

      const partState = mission.status === 'locked' || !activePart ? null : {
        part: activePart.partNumber,
        floor: activePart.floor,
        location: activePart.location,
        mainTip: activePart.mainTip,
        unlockedTips: activePart.unlockedTips
          .slice()
          .sort((a, b) => a - b)
          .map((index) => ({ level: index, text: activePart.complementaryTips[index - 1] })),
        totalAttempts: activePart.totalAttempts,
        wrongAttempts: activePart.wrongAttempts,
        attemptsUntilCooldown: unlimitedAttempts
          ? null
          : getAttemptsUntilCooldown(activePart, settings.maxAttemptsBeforeCooldown),
        cooldownUntil: activePart.cooldownUntil?.toISOString() ?? null,
        unlimitedAttempts,
        elapsedSeconds: activePart.unlockedAt
          ? Math.floor((now.getTime() - activePart.unlockedAt.getTime()) / 1000)
          : 0,
        nextTipAt: mission.status === 'active' && nextTimedTipAt
          ? nextTimedTipAt.toISOString()
          : null,
        attemptsUntilNextTip: Math.max(0, settings.tipAttemptsThreshold *
          (activePart.unlockedTips.length + 1) - activePart.wrongAttempts),
        answerReleased: activePart.answerReleased,
        releasedAnswer: activePart.answerReleased ? activePart.answer : null,
        answerPhotoUrl: activePart.answerReleased
          ? `/answers/${mission.id}-part${activePart.partNumber}.jpg`
          : null
      };

      publicMissions.push({
        id: mission.id,
        trail: mission.trail,
        stoneName: mission.stoneName,
        stoneColor: mission.stoneColor,
        status: mission.status,
        currentPart: mission.currentPart,
        unlockedAt: mission.unlockedAt?.toISOString() ?? null,
        startedAt: mission.startedAt?.toISOString() ?? null,
        completedAt: mission.completedAt?.toISOString() ?? null,
        wrongAttempts: activePart?.wrongAttempts ?? 0,
        cooldownUntil: activePart?.cooldownUntil?.toISOString() ?? null,
        partState,
        key: mission.status === 'completed' && missionParts[1]
          ? { code: missionParts[1].answer, unlocked: true }
          : { code: null, unlocked: false }
      });
    }

    const collectedCount = missions.filter((mission) => mission.status === 'completed').length;
    return {
      serverTime: now.toISOString(),
      gameStatus,
      scheduledStartTime: settings.scheduledStartTime?.toISOString() ?? null,
      globalNotice: {
        active: Boolean(settings.globalNotice),
        message: settings.globalNotice,
        updatedAt: settings.globalNoticeUpdatedAt?.toISOString() ?? null
      },
      config: {
        maxAttemptsBeforeCooldown: settings.maxAttemptsBeforeCooldown,
        cooldownSeconds: settings.cooldownSeconds,
        tipAttemptsThreshold: settings.tipAttemptsThreshold,
        firstTipDelaySeconds: settings.firstTipDelaySeconds,
        tipIntervalSeconds: settings.tipIntervalSeconds,
        unlimitedAttemptsEnabled: settings.unlimitedAttemptsEnabled,
        unlimitedAfterSeconds: settings.unlimitedAfterSeconds,
        autoAnswerAfterSeconds: settings.autoAnswerAfterSeconds,
        pollIntervalSeconds: Number(process.env.POLL_INTERVAL_SECONDS ?? 15)
      },
      vault: {
        totalKeys: 6,
        collectedCount,
        keys: publicMissions.map((mission) => ({
          missionId: mission.id,
          code: mission.key.code,
          unlocked: mission.key.unlocked
        })),
        consolidationReady: collectedCount === 6,
        consolidated: settings.consolidated,
        redemptionCode: settings.consolidated
          ? process.env.REDEMPTION_CODE ?? 'DOOMSDAY-SAVASSI-L3'
          : null
      },
      missions: publicMissions
    };
  }

  private async applyAutomaticReleases(
    missions: Mission[],
    settings: GameSettings,
    now: Date
  ): Promise<void> {
    for (const mission of missions) {
      if (mission.status !== 'active') continue;
      const observedPart = await this.partRepo.findOneBy({
        missionId: mission.id,
        partNumber: mission.currentPart
      });
      if (!observedPart || !this.hasAutomaticRelease(observedPart, settings, now)) continue;

      await this.dataSource.transaction(async (manager) => {
        const currentMission = await manager.findOne(Mission, {
          where: { id: mission.id },
          lock: { mode: 'pessimistic_write' }
        });
        if (!currentMission || currentMission.status !== 'active') return;

        const currentPart = await manager.findOne(MissionPart, {
          where: { missionId: mission.id, partNumber: currentMission.currentPart },
          lock: { mode: 'pessimistic_write' }
        });
        if (!currentPart) return;

        let changed = false;
        for (const tip of getDueTipLevels(
          currentPart,
          now,
          settings.firstTipDelaySeconds,
          settings.tipIntervalSeconds
        )) {
          const releaseAt = getTipReleaseAt(
            currentPart,
            tip,
            settings.firstTipDelaySeconds,
            settings.tipIntervalSeconds
          );
          if (releaseAt) {
            unlockTip(currentPart, tip, releaseAt);
            changed = true;
          }
        }
        const elapsedSeconds = currentPart.unlockedAt
          ? Math.max(0, (now.getTime() - currentPart.unlockedAt.getTime()) / 1000)
          : 0;
        if (settings.autoAnswerAfterSeconds > 0 &&
            elapsedSeconds >= settings.autoAnswerAfterSeconds &&
            !currentPart.answerReleased) {
          currentPart.answerReleased = true;
          changed = true;
        }
        if (changed) await manager.save(currentPart);
      });
    }
  }

  private hasAutomaticRelease(part: MissionPart, settings: GameSettings, now: Date): boolean {
    if (!part.unlockedAt) return false;
    const elapsedSeconds = Math.max(0, (now.getTime() - part.unlockedAt.getTime()) / 1000);
    const hasMissingTimedTip = getDueTipLevels(
      part,
      now,
      settings.firstTipDelaySeconds,
      settings.tipIntervalSeconds
    )
      .length > 0;
    return hasMissingTimedTip ||
      (settings.autoAnswerAfterSeconds > 0 &&
        elapsedSeconds >= settings.autoAnswerAfterSeconds &&
        !part.answerReleased);
  }
}
