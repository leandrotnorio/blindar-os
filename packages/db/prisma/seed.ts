/**
 * Seed inicial: perfis, permissões, matriz perfil → permissões, categorias e,
 * se informado no .env, o primeiro administrador. Pode rodar várias vezes.
 *
 * Não cria clientes, preços, fornecedores ou orçamentos: dados reais entram
 * pelo sistema.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as argon2 from 'argon2';
import { PrismaClient, type RoleCode } from '@prisma/client';
import {
  ALL_PERMISSIONS,
  PASSWORD_POLICY,
  ROLE_NAMES,
  ROLE_PERMISSIONS,
  ROLES,
} from '@blindar/contracts';

const rootEnv = resolve(__dirname, '../../../.env');
if (process.env.NODE_ENV !== 'production' && existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv);
}

const prisma = new PrismaClient();

/** As mesmas categorias de @blindar/quote-rules. */
const CATEGORIES: [slug: string, name: string][] = [
  ['vidros-espelhos', 'Vidros e espelhos'],
  ['box-banheiro', 'Box de banheiro'],
  ['portas-divisorias', 'Portas e divisórias'],
  ['esquadrias', 'Esquadrias'],
  ['guarda-corpos', 'Guarda-corpos'],
  ['fachadas', 'Fachadas'],
  ['espelhos', 'Espelhos'],
  ['envidracamento', 'Envidraçamento'],
];

async function seedAccessControl(): Promise<void> {
  for (const code of ALL_PERMISSIONS) {
    await prisma.permission.upsert({ where: { code }, update: {}, create: { code } });
  }

  for (const code of Object.values(ROLES)) {
    const role = await prisma.role.upsert({
      where: { code: code as RoleCode },
      update: { name: ROLE_NAMES[code] },
      create: { code: code as RoleCode, name: ROLE_NAMES[code] },
    });

    const wanted = await prisma.permission.findMany({
      where: { code: { in: [...ROLE_PERMISSIONS[code]] } },
      select: { id: true },
    });

    // A matriz do código é a fonte da verdade: remove o que saiu, inclui o que entrou
    await prisma.$transaction([
      prisma.rolePermission.deleteMany({
        where: { roleId: role.id, permissionId: { notIn: wanted.map((p) => p.id) } },
      }),
      prisma.rolePermission.createMany({
        data: wanted.map((p) => ({ roleId: role.id, permissionId: p.id })),
        skipDuplicates: true,
      }),
    ]);
  }
}

async function seedCategories(): Promise<void> {
  for (const [slug, name] of CATEGORIES) {
    await prisma.productCategory.upsert({
      where: { slug },
      update: { name },
      create: { slug, name },
    });
  }
}

async function seedFirstAdmin(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.SEED_ADMIN_NAME?.trim();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !name || !password) {
    console.warn('SEED_ADMIN_* não informado: nenhum administrador criado.');
    return;
  }
  if (password.length < PASSWORD_POLICY.minLength) {
    throw new Error(
      `SEED_ADMIN_PASSWORD precisa ter pelo menos ${PASSWORD_POLICY.minLength} caracteres.`,
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.warn(`Administrador ${email} já existe: nada alterado.`);
    return;
  }

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { code: 'ADMIN' } });
  await prisma.user.create({
    data: {
      email,
      name,
      passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
      status: 'ATIVO',
      emailVerifiedAt: new Date(),
      roles: { create: { roleId: adminRole.id } },
    },
  });
  console.warn(
    `Administrador ${email} criado. No login, a segunda etapa é um código enviado para esse e-mail.`,
  );
}

async function main(): Promise<void> {
  await seedAccessControl();
  await seedCategories();
  await seedFirstAdmin();
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
