import { Body, Controller, Get, Post } from '@nestjs/common';
import { IsArray, IsString, Length } from 'class-validator';
import { GameService } from './game.service';

class ConsolidateDto {
  @IsArray()
  @Length(1, 32, { each: true })
  @IsString({ each: true })
  passwords!: string[];
}

@Controller()
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Get('state')
  getState() {
    return this.gameService.getPublicState();
  }

  @Post('game/start')
  startGame() {
    return this.gameService.startGame();
  }

  @Post('vault/consolidate')
  consolidate(@Body() dto: ConsolidateDto) {
    return this.gameService.consolidate(dto.passwords);
  }
}
