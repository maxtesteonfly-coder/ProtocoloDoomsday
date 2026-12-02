import { Body, Controller, Param, Post } from '@nestjs/common';
import { IsString, Length } from 'class-validator';
import { MissionService } from './mission.service';

class SubmitPasswordDto {
  @IsString()
  @Length(1, 80)
  password!: string;
}

@Controller('missions')
export class MissionController {
  constructor(private readonly missionService: MissionService) {}

  @Post(':id/start')
  start(@Param('id') missionId: string) {
    return this.missionService.start(missionId.toUpperCase());
  }

  @Post(':id/submit')
  submit(@Param('id') missionId: string, @Body() dto: SubmitPasswordDto) {
    return this.missionService.submit(missionId.toUpperCase(), dto.password);
  }
}
