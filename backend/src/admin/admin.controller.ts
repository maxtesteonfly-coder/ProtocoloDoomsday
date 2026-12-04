import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards
} from '@nestjs/common';
import { IsBoolean, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { AdminAuthGuard } from '../auth/admin-auth.guard';
import { AdminService } from './admin.service';

class SettingsDto {
  @IsOptional()
  @IsString()
  scheduledStartTime?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  maxAttemptsBeforeCooldown?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3600)
  cooldownSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  tipAttemptsThreshold?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(86400)
  firstTipDelaySeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(86400)
  tipIntervalSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(86400)
  unlimitedAfterSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(604800)
  autoAnswerAfterSeconds?: number;

  @IsOptional()
  @IsBoolean()
  unlimitedAttemptsEnabled?: boolean;
}

class NoticeDto {
  @IsOptional()
  @IsString()
  message?: string | null;
}

@Controller('admin')
@UseGuards(AdminAuthGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  dashboard() {
    return this.adminService.dashboard();
  }

  @Put('settings')
  updateSettings(@Body() dto: SettingsDto) {
    return this.adminService.updateSettings(dto);
  }

  @Post('open')
  openNow() {
    return this.adminService.openNow();
  }

  @Put('notice')
  updateNotice(@Body() dto: NoticeDto) {
    return this.adminService.updateNotice(dto.message ?? null);
  }

  @Post('missions/:id/parts/:part/tips/:tip/release')
  releaseTip(
    @Param('id') missionId: string,
    @Param('part', ParseIntPipe) part: number,
    @Param('tip', ParseIntPipe) tip: number
  ) {
    return this.adminService.releaseTip(missionId.toUpperCase(), part, tip);
  }

  @Post('missions/:id/parts/:part/answer')
  releaseAnswer(@Param('id') missionId: string, @Param('part', ParseIntPipe) part: number) {
    return this.adminService.releaseAnswer(missionId.toUpperCase(), part);
  }

  @Post('missions/:id/parts/:part/force-complete')
  forceComplete(@Param('id') missionId: string, @Param('part', ParseIntPipe) part: number) {
    return this.adminService.forceComplete(missionId.toUpperCase(), part);
  }

  @Post('missions/:id/parts/:part/reset')
  resetAttempts(@Param('id') missionId: string, @Param('part', ParseIntPipe) part: number) {
    return this.adminService.resetAttempts(missionId.toUpperCase(), part);
  }
}
