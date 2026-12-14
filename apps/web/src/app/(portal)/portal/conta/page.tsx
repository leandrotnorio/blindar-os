import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Download, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { Card, PageHeader } from '@/components/ui/card';
import { DataSourceNotice } from '@/features/portal/demo-banner';
import { LogoutButton } from '@/features/auth/logout-button';
import { ProfileFormCard } from '@/features/portal/forms';
import { loadProfile } from '@/features/portal/portal-data';

export const metadata: Metadata = { title: 'Minha conta' };

export default async function AccountPage() {
  const profile = await loadProfile();
  const demo = profile.source === 'demo';

  return (
    <div className="flex flex-col gap-8">
      <DataSourceNotice source={profile.source} />
      <PageHeader
        eyebrow="Minha conta"
        title="Seus dados"
        description="Mantenha seus dados atualizados para receber as propostas e avisos."
      />

      <Card className="p-5 sm:p-6">
        <h2 className="mb-5 font-display text-2xl font-medium">Dados pessoais e da empresa</h2>
        <ProfileFormCard profile={profile.data} demo={demo} />
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-2xl font-medium">
            <ShieldCheck aria-hidden className="size-5 text-azul" /> Segurança
          </h2>
          <ul className="flex flex-col gap-1 text-sm">
            <AccountLink href="/recuperar-senha" icon={<KeyRound aria-hidden className="size-4" />}>
              Alterar minha senha
            </AccountLink>
            <li>
              <LogoutButton
                className="min-h-11 text-azul hover:underline"
                label="Sair deste dispositivo"
              />
            </li>
            <li>
              <LogoutButton
                everywhere
                className="min-h-11 text-azul hover:underline"
                label="Sair de todos os dispositivos"
              />
            </li>
          </ul>
        </Card>

        <Card className="flex flex-col gap-4 p-5 sm:p-6">
          <h2 className="font-display text-2xl font-medium">Privacidade (LGPD)</h2>
          <p className="text-sm text-ink-muted">
            Você pode pedir uma cópia dos seus dados ou a exclusão da conta. Alguns registros, como
            propostas aceitas e documentos fiscais, são mantidos pelo prazo exigido em lei.
          </p>
          <ul className="flex flex-col gap-1 text-sm">
            <AccountLink
              href="/portal/atendimento?assunto=dados"
              icon={<Download aria-hidden className="size-4" />}
            >
              Solicitar cópia dos meus dados
            </AccountLink>
            <AccountLink
              href="/portal/atendimento?assunto=exclusao"
              icon={<Trash2 aria-hidden className="size-4" />}
            >
              Solicitar exclusão da conta
            </AccountLink>
          </ul>
        </Card>
      </div>
    </div>
  );
}

function AccountLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <li>
      <a href={href} className="flex min-h-11 items-center gap-3 text-azul hover:underline">
        {icon}
        {children}
      </a>
    </li>
  );
}
