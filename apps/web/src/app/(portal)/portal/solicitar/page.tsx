import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/card';
import { CatalogBrowser } from '@/features/catalog/catalog-browser';

export const metadata: Metadata = { title: 'Solicitar orçamento' };

export default function RequestCatalogPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Novo orçamento"
        title="Escolha o modelo do seu projeto"
        description="Veja todos os modelos que a Blindar Vidros executa. Escolha o que mais se aproxima do que você imagina: no formulário você detalha medidas, acabamentos e envia fotos. Na dúvida, nossa equipe orienta."
      />
      <CatalogBrowser />
    </div>
  );
}
