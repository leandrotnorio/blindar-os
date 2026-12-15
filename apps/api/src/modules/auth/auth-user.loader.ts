import { Injectable } from '@nestjs/common';
import type { Permission, Role } from '@blindar/contracts';
import type { UserStatus } from '@blindar/db';
import { accessAreaOf, permissionsForArea } from '../../common/auth/access-area';
import { PrismaService } from '../../prisma/prisma.service';

export interface LoadedUser {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  roles: Role[];
  permissions: Permission[];
  customerId: string | null;
}

/** Carrega o usuário com perfis e permissões atuais do banco, já limitados à área da conta. */
@Injectable()
export class AuthUserLoader {
  constructor(private readonly prisma: PrismaService) {}

  async load(userId: string): Promise<LoadedUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        customer: { select: { id: true } },
        roles: {
          select: {
            role: {
              select: {
                code: true,
                permissions: { select: { permission: { select: { code: true } } } },
              },
            },
          },
        },
      },
    });
    if (!user) {
      return null;
    }
    const roles = user.roles.map(({ role }) => role.code as Role);
    const stored = [
      ...new Set(
        user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.code)),
      ),
    ] as Permission[];
    // Conta da equipe não carrega permissões nem cadastro de cliente, e vice-versa
    const permissions = permissionsForArea(roles, stored);
    const isPortal = accessAreaOf(roles) === 'PORTAL';
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      status: user.status,
      roles,
      permissions,
      customerId: isPortal ? (user.customer?.id ?? null) : null,
    };
  }
}
