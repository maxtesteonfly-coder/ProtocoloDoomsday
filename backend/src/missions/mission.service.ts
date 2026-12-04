import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { GameService } from '../game/game.service';
import { Mission } from '../persistence/mission.entity';
import { MissionAttempt } from '../persistence/mission-attempt.entity';
import { MissionPart } from '../persistence/mission-part.entity';
import { normalizePassword } from './mission-logic';
import {
  getAttemptsSinceSecondTip,
  getCooldownAttemptLimit,
  unlockTip
} from '../game/tip-schedule';

@Injectable()
export class MissionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly gameService: GameService,
    @InjectRepository(Mission) private readonly missionRepo: Repository<Mission>,
    @InjectRepository(MissionPart) private readonly partRepo: Repository<MissionPart>,
    @InjectRepository(MissionAttempt) private readonly attemptRepo: Repository<MissionAttempt>
  ) {}

  async start(missionId: string) {
    await this.gameService.ensureGameStarted();
    const mission = await this.missionRepo.findOneBy({ id: missionId });
    if (!mission) throw new NotFoundException('Missão não encontrada.');
    if (mission.status === 'locked') throw new ForbiddenException('Esta missão ainda está bloqueada.');
    if (mission.status === 'completed') throw new ConflictException('Esta missão já foi concluída.');
    const now = new Date();
    const firstStart = !mission.startedAt;
    if (firstStart) mission.startedAt = now;
    const part = await this.partRepo.findOneBy({ missionId, partNumber: mission.currentPart });
    if (part && (firstStart || !part.unlockedAt)) {
      part.unlockedAt = now;
      await this.partRepo.save(part);
    }
    mission.status = 'active';
    await this.missionRepo.save(mission);
    return this.gameService.getPublicState();
  }

  async submit(missionId: string, password: string) {
    await this.gameService.ensureGameStarted();
    const now = new Date();
    const result = await this.dataSource.transaction(async (manager) => {
      const mission = await manager.findOne(Mission, {
        where: { id: missionId },
        lock: { mode: 'pessimistic_write' }
      });
      if (!mission) throw new NotFoundException('Missão não encontrada.');
      if (mission.status === 'locked') throw new ForbiddenException('Esta missão ainda está bloqueada.');
      if (mission.status === 'completed') throw new ConflictException('Esta missão já foi concluída.');
      if (mission.status !== 'active') throw new ConflictException('Inicie a missão antes de enviar uma senha.');

      const part = await manager.findOne(MissionPart, {
        where: { missionId, partNumber: mission.currentPart },
        lock: { mode: 'pessimistic_write' }
      });
      if (!part || part.completed) throw new ConflictException('A etapa ativa não está disponível.');

      const settings = await this.gameService.getSettings();
      const unlimitedAttempts = settings.unlimitedAttemptsEnabled ||
        (settings.unlimitedAfterSeconds > 0 && mission.startedAt !== null &&
          (now.getTime() - mission.startedAt.getTime()) / 1000 >= settings.unlimitedAfterSeconds) ||
        part.unlockedTips.includes(3);
      if (!unlimitedAttempts && part.cooldownUntil && part.cooldownUntil > now) {
        throw new ForbiddenException({
          message: 'A etapa está em cooldown.',
          cooldownUntil: part.cooldownUntil.toISOString()
        });
      }
      if (part.cooldownUntil && part.cooldownUntil <= now) part.cooldownUntil = null;

      part.totalAttempts += 1;
      const valid = normalizePassword(password) === normalizePassword(part.answer);
      const attempt = manager.create(MissionAttempt, {
        missionId,
        partNumber: mission.currentPart,
        correct: valid
      });

      if (valid) {
        part.completed = true;
        part.completedAt = now;
        part.cooldownUntil = null;
        if (mission.currentPart === 1) {
          mission.currentPart = 2;
          const nextPart = await manager.findOneBy(MissionPart, { missionId, partNumber: 2 });
          if (nextPart) nextPart.unlockedAt = now;
          if (nextPart) await manager.save(nextPart);
        } else {
          mission.status = 'completed';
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
        await manager.save(attempt);
        return {
          serverTime: now.toISOString(),
          valid: true,
          missionId,
          previousPart: part.partNumber,
          currentPart: mission.currentPart,
          missionCompleted: mission.status === 'completed',
          keyUnlocked: mission.status === 'completed' ? part.answer : null,
          nextMissionUnlocked: mission.nextMissionId && mission.status === 'completed'
            ? mission.nextMissionId
            : null,
          message: mission.status === 'completed'
            ? `Missão ${missionId} concluída.`
            : `Parte 1 concluída. Avance para a Parte 2.`
        };
      }

      part.wrongAttempts += 1;
      if (settings.tipAttemptsThreshold > 0 &&
          part.wrongAttempts % settings.tipAttemptsThreshold === 0 &&
          part.unlockedTips.length < 3) {
        const nextTip = part.unlockedTips.length + 1;
        unlockTip(part, nextTip, now);
      }
      const elapsed = mission.startedAt ? (now.getTime() - mission.startedAt.getTime()) / 1000 : 0;
      const currentUnlimitedAttempts = unlimitedAttempts || part.unlockedTips.includes(3);
      const cooldownAttemptLimit = getCooldownAttemptLimit(
        part,
        settings.maxAttemptsBeforeCooldown
      );
      const attemptsSinceTipTwo = getAttemptsSinceSecondTip(part);
      if (!currentUnlimitedAttempts &&
          elapsed < settings.unlimitedAfterSeconds &&
          cooldownAttemptLimit !== null &&
          attemptsSinceTipTwo > 0 &&
          attemptsSinceTipTwo % cooldownAttemptLimit === 0) {
        part.cooldownUntil = new Date(now.getTime() + settings.cooldownSeconds * 1000);
      }
      await manager.save(part);
      await manager.save(attempt);
      return {
        serverTime: now.toISOString(),
        valid: false,
        missionId,
        currentPart: mission.currentPart,
        wrongAttempts: part.wrongAttempts,
        cooldownUntil: part.cooldownUntil?.toISOString() ?? null,
        unlimitedAttempts: currentUnlimitedAttempts,
        unlockedTips: part.unlockedTips,
        message: part.cooldownUntil
          ? 'Senha incorreta. Aguarde o fim do cooldown para tentar novamente.'
          : 'Senha incorreta. Tente novamente.'
      };
    });

    return { ...result, state: await this.gameService.getPublicState() };
  }
}
