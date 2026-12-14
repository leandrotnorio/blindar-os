import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/brand/wordmark';

export const metadata: Metadata = { title: 'Política de privacidade' };

/**
 * PENDENTE: o texto oficial da política de privacidade precisa ser redigido e
 * aprovado pela Blindar Vidros (de preferência com apoio jurídico). Esta página
 * reserva o endereço e resume as finalidades previstas no projeto.
 */
export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-mineral">
      <header className="bg-grafite">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4 sm:px-6">
          <Link href="/" aria-label="Blindar Vidros">
            <Logo className="h-9 w-auto" />
          </Link>
        </div>
      </header>
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-12 sm:px-6">
        <p className="eyebrow">LGPD</p>
        <h1 className="font-display text-5xl font-medium">Política de privacidade</h1>
        <p className="rounded-card border border-champagne/60 bg-champagne/15 px-4 py-3 text-sm">
          O texto completo desta política está em elaboração pela Blindar Vidros e será publicado
          aqui.
        </p>
        <section className="flex flex-col gap-3 text-[15px] leading-relaxed text-carvao">
          <h2 className="font-display text-2xl font-medium text-ink">Para que usamos seus dados</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Preparar orçamentos e propostas a partir das informações e fotos enviadas.</li>
            <li>Agendar medições técnicas e instalações no endereço informado.</li>
            <li>Registrar a aprovação de propostas e acompanhar a execução dos projetos.</li>
            <li>Comunicar o andamento dos seus pedidos por e-mail.</li>
          </ul>
          <p>
            Você pode pedir uma cópia ou a exclusão dos seus dados pela área “Minha conta” do
            portal. Alguns registros são mantidos pelo prazo exigido em lei.
          </p>
        </section>
      </main>
    </div>
  );
}
