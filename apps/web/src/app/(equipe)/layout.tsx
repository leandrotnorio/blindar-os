import type { ReactNode } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';

export default function EquipeAuthLayout({ children }: { children: ReactNode }) {
  return (
    <AuthShell
      eyebrow="Portal do administrador"
      title="Gestão Blindar Vidros, do pedido à obra entregue."
      text="Solicitações, orçamentos, projetos e equipe em um só painel. Acesso restrito à equipe da empresa."
      image="/categorias/esquadrias.jpg"
    >
      {children}
    </AuthShell>
  );
}
