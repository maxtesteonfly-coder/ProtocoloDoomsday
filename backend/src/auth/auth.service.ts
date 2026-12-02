import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, timingSafeEqual } from 'node:crypto';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  async login(username: string, password: string) {
    const configuredUser = process.env.ADMIN_USERNAME;
    const configuredPassword = process.env.ADMIN_PASSWORD;
    const secret = process.env.JWT_SECRET;
    if (!configuredUser || !configuredPassword || !secret) {
      throw new UnauthorizedException('Configure ADMIN_USERNAME, ADMIN_PASSWORD e JWT_SECRET no servidor.');
    }

    const validUser = this.secureEquals(username, configuredUser);
    const validPassword = this.secureEquals(password, configuredPassword);
    if (!validUser || !validPassword) {
      throw new UnauthorizedException('Usuário ou senha inválidos.');
    }

    return {
      accessToken: await this.jwtService.signAsync({ sub: configuredUser, role: 'admin' }),
      expiresIn: 43200
    };
  }

  private secureEquals(left: string, right: string): boolean {
    const leftHash = createHash('sha256').update(left).digest();
    const rightHash = createHash('sha256').update(right).digest();
    return timingSafeEqual(leftHash, rightHash);
  }
}
