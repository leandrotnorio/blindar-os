import type { Metadata } from 'next';
import { Clock, Mail } from 'lucide-react';
import { Card, PageHeader } from '@/components/ui/card';
import { SupportFormCard } from '@/features/portal/forms';
import { isPortalDemo } from '@/features/portal/portal-data';

export const metadata: Metadata = { title: 'Atendimento' };

const PRESETS: Record<string, { subject: 'privacidade'; message: string }> = {
  dados: { subject: 'privacidade', message: 'Solicito uma cópia dos meus dados pessoais.' },
  exclusao: {
    subject: 'privacidade',
    message: 'Solicito a exclusão da minha conta e dos meus dados pessoais.',
  },
};

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ assunto?: string }>;
}) {
  const { assunto } = await searchParams;
  const preset = assunto ? PRESETS[assunto] : undefined;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Atendimento"
        title="Como podemos ajudar?"
        description="Envie sua dúvida sobre um orçamento, uma medição ou o andamento do seu projeto."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_18rem] lg:items-start">
        <Card className="p-5 sm:p-6">
          <SupportFormCard demo={isPortalDemo} initial={preset} />
        </Card>
        <Card className="flex flex-col gap-4 p-5 text-sm sm:p-6">
          <p className="flex items-start gap-3">
            <Mail aria-hidden className="mt-0.5 size-4 shrink-0 text-azul" />A resposta chega no
            e-mail da sua conta e fica registrada no portal.
          </p>
          <p className="flex items-start gap-3">
            <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-azul" />
            Para mudanças em um orçamento, informe o número dele para agilizar.
          </p>
        </Card>
      </div>
    </div>
  );
}
