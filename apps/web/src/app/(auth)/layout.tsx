import type { ReactNode } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <AuthShell
      eyebrow="Portal do cliente"
      title="Seu projeto em vidro, acompanhado de perto."
      text="Solicite orçamentos, aprove propostas e acompanhe cada etapa da sua obra em um só lugar."
      image="/categorias/fachadas.jpg"
    >
      {children}
    </AuthShell>
  );
}
