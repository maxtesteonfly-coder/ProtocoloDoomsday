import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { GameService } from '../game/game.service';
import { GameSettings } from '../persistence/game-settings.entity';
import { Mission } from '../persistence/mission.entity';
import { MissionAttempt } from '../persistence/mission-attempt.entity';
import { MissionPart } from '../persistence/mission-part.entity';
import { MISSION_IDS } from '../missions/mission-logic';
import { unlockTip } from '../game/tip-schedule';

@Injectable()
export class AdminService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly gameService: GameService,
    @InjectRepository(GameSettings) private readonly settingsRepo: Repository<GameSettings>,
    @InjectRepository(Mission) private readonly missionRepo: Repository<Mission>,
    @InjectRepository(MissionPart) private readonly partRepo: Repository<MissionPart>,
    @InjectRepository(MissionAttempt) private readonly attemptRepo: Repository<MissionAttempt>
  ) {}

  async dashboard() {
    const state = await this.gameService.getPublicState();
    const parts = await this.partRepo.find({ order: { missionId: 'ASC', partNumber: 'ASC' } });
    const attempts = await this.attemptRepo.count({ where: { adminAction: false } });
    const exposure = [1, 2, 3].map((level) => ({
      level,
      stages: parts.filter((part) => part.unlockedTips.includes(level)).length
    }));
    return {
      state,
      metrics: {
        completionPercent: Math.round(state.vault.collectedCount / 6 * 100),
        totalAttempts: attempts,
        stages: parts.map((part) => {
          const mission = state.missions.find((entry) => entry.id === part.missionId);
          const activeStage = mission?.partState?.part === part.partNumber;
          return {
            missionId: part.missionId,
            part: part.partNumber,
            status: part.completed
              ? 'concluída'
              : mission?.status === 'locked'
                ? 'bloqueada'
                : activeStage && mission?.status === 'active'
                  ? 'em andamento'
                  : activeStage
                    ? 'disponível'
                    : 'aguardando etapa anterior',
            totalAttempts: part.totalAttempts,
            wrongAttempts: part.wrongAttempts,
            unlockedTips: part.unlockedTips,
            maximumTipLevel: Math.max(0, ...part.unlockedTips),
            unlimitedAttempts: activeStage && mission?.partState?.unlimitedAttempts === true,
            elapsedSeconds: part.unlockedAt
              ? Math.floor(((part.completedAt?.getTime() ?? Date.now()) - part.unlockedAt.getTime()) / 1000)
              : 0,
            completedAt: part.completedAt?.toISOString() ?? null,
            cooldownUntil: part.cooldownUntil?.toISOString() ?? null
          };
        }),
        tipExposure: exposure,
        unusedTips: parts.flatMap((part) =>
          [1, 2, 3]
            .filter((level) => !part.unlockedTips.includes(level))
            .map((level) => ({
              missionId: part.missionId,
              part: part.partNumber,
              level,
              text: part.complementaryTips[level - 1]
            }))
        )
      }
    };
  }

  async updateSettings(input: {
    scheduledStartTime?: string | null;
    maxAttemptsBeforeCooldown?: number;
    cooldownSeconds?: number;
    tipAttemptsThreshold?: number;
    firstTipDelaySeconds?: number;
    tipIntervalSeconds?: number;
    unlimitedAfterSeconds?: number;
    autoAnswerAfterSeconds?: number;
    unlimitedAttemptsEnabled?: boolean;
  }) {
    const settings = await this.gameService.getSettings();
    if (input.scheduledStartTime !== undefined) {
      if (input.scheduledStartTime === null || input.scheduledStartTime === '') {
        settings.scheduledStartTime = null;
      } else {
        const scheduled = new Date(input.scheduledStartTime);
        if (Number.isNaN(scheduled.getTime())) throw new BadRequestException('Horário de abertura inválido.');
        settings.scheduledStartTime = scheduled;
      }
    }

    const values: Array<keyof typeof input> = [
      'maxAttemptsBeforeCooldown',
      'cooldownSeconds',
      'tipAttemptsThreshold',
      'firstTipDelaySeconds',
      'tipIntervalSeconds',
      'unlimitedAfterSeconds',
      'autoAnswerAfterSeconds',
      'unlimitedAttemptsEnabled'
    ];
    for (const key of values) {
      if (input[key] !== undefined) Object.assign(settings, { [key]: input[key] });
    }
    await this.settingsRepo.save(settings);
    return this.gameService.getPublicState();
  }

  async openNow() {
    const settings = await this.gameService.getSettings();
    settings.manualOpen = true;
    await this.settingsRepo.save(settings);
    return this.gameService.startGame();
  }

  async updateNotice(message: string | null) {
    const settings = await this.gameService.getSettings();
    settings.globalNotice = message?.trim() || null;
    settings.globalNoticeUpdatedAt = new Date();
    await this.settingsRepo.save(settings);
    return this.gameService.getPublicState();
  }

  async releaseTip(missionId: string, partNumber: number, tipNumber: number) {
    if (tipNumber < 1 || tipNumber > 3) throw new BadRequestException('Dica deve estar entre 1 e 3.');
    const part = await this.getPart(missionId, partNumber);
    unlockTip(part, tipNumber, new Date());
    await this.partRepo.save(part);
    return this.gameService.getPublicState();
  }

  async releaseAnswer(missionId: string, partNumber: number) {
    const part = await this.getPart(missionId, partNumber);
    part.answerReleased = true;
    await this.partRepo.save(part);
    return this.gameService.getPublicState();
  }

  async resetAttempts(missionId: string, partNumber: number) {
    const part = await this.getPart(missionId, partNumber);
    part.wrongAttempts = 0;
    part.totalAttempts = 0;
    if (part.unlockedTips.includes(2)) part.attemptsAtSecondTip = 0;
    part.cooldownUntil = null;
    await this.partRepo.save(part);
    return this.gameService.getPublicState();
  }

  async forceComplete(missionId: string, partNumber: number) {
    if (partNumber !== 1 && partNumber !== 2) throw new BadRequestException('Etapa deve ser 1 ou 2.');
    await this.dataSource.transaction(async (manager) => {
      const mission = await manager.findOne(Mission, {
        where: { id: missionId },
        lock: { mode: 'pessimistic_write' }
      });
      if (!mission) throw new NotFoundException('Missão não encontrada.');
      if (mission.status === 'locked') throw new BadRequestException('Libere a missão antes de forçar a conclusão.');
      const part = await manager.findOne(MissionPart, {
        where: { missionId, partNumber },
        lock: { mode: 'pessimistic_write' }
      });
      if (!part) throw new NotFoundException('Etapa não encontrada.');
      if (mission.status === 'completed') return;

      const now = new Date();
      part.completed = true;
      part.completedAt = now;
      part.cooldownUntil = null;
      mission.status = partNumber === 2 ? 'completed' : 'active';
      mission.currentPart = partNumber === 1 ? 2 : 2;
      if (partNumber === 1) {
        const nextPart = await manager.findOneBy(MissionPart, { missionId, partNumber: 2 });
        if (nextPart && !nextPart.unlockedAt) {
          nextPart.unlockedAt = now;
          await manager.save(nextPart);
        }
      } else {
        mission.completedAt = now;
        if (mission.nextMissionId) {
          const nextMission = await manager.findOne(Mission, {
            where: { id: mission.nextMissionId },
            lock: { mode: 'pessimistic_write' }
          });
          if (nextMission?.status === 'locked') {
            nextMission.status = 'available';
            nextMission.unlockedAt = now;
            await manager.save(nextMission);
            const nextPart = await manager.findOneBy(MissionPart, {
              missionId: nextMission.id,
              partNumber: 1
            });
            if (nextPart) {
              nextPart.unlockedAt = now;
              await manager.save(nextPart);
            }
          }
        }
      }
      await manager.save(part);
      await manager.save(mission);
      await manager.save(manager.create(MissionAttempt, {
        missionId,
        partNumber,
        correct: true,
        adminAction: true
      }));
    });
    return this.gameService.getPublicState();
  }

  private async getPart(missionId: string, partNumber: number) {
    if (!MISSION_IDS.includes(missionId as (typeof MISSION_IDS)[number]) || ![1, 2].includes(partNumber)) {
      throw new BadRequestException('Missão ou etapa inválida.');
    }
    const part = await this.partRepo.findOneBy({ missionId, partNumber });
    if (!part) throw new NotFoundException('Etapa não encontrada.');
    return part;
  }
}
