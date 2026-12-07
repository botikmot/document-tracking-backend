import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './login.dto';
import { RegisterDto } from './register.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: dto.email }, { username: dto.username }],
      },
    });

    if (existing) {
      throw new BadRequestException('User already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        username: dto.username,
        passwordHash,
      },
    });

    return user;
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: {
        username: dto.username,
      },
      include: {
        roles: {
          include: {
            role: true,
          },
        },
        offices: {
          include: {
            office: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const roles = user.roles.map((userRole) => userRole.role.name);
    const officeIds = user.offices.map((userOffice) => userOffice.officeId);
    const offices = user.offices.map((userOffice) => ({
      officeId: userOffice.office.id,
      officeName: userOffice.office.officeName,
      isOfficeHead: userOffice.isOfficeHead,
    }));

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = {
      sub: user.id,
      username: user.username,
      roles,
      officeIds,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: {
        userId: user.id,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        roles,
        officeIds,
        offices,
      },
    };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },

      include: {
        offices: {
          include: {
            office: true,
          },
        },

        roles: {
          include: {
            role: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      userId: user.id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      mobileNumber: user.mobileNumber,
      profileImageUrl: user.profileImageUrl,
      profileImageId: user.profileImageId,
      status: user.status,
      roles: user.roles.map((r) => r.role.name),
      officeUsers: user.offices.map((item) => ({
        id: item.id,
        officeId: item.officeId,
        userId: item.userId,
        designation: item.designation,
        isOfficeAdmin: item.isOfficeAdmin,
        isOfficeHead: item.isOfficeHead,
        office: item.office,
      })),
    };
  }
}
