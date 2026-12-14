import {
  BarChart3,
  Boxes,
  Calculator,
  ClipboardList,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

export interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** Menu administrativo, na ordem definida na especificação. */
export const ADMIN_NAV: readonly AdminNavItem[] = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/clientes', label: 'Clientes', icon: Users },
  { href: '/admin/solicitacoes', label: 'Solicitações', icon: ClipboardList },
  { href: '/admin/orcamentos', label: 'Orçamentos', icon: FileText },
  { href: '/admin/projetos', label: 'Projetos', icon: FolderKanban },
  { href: '/admin/produtos', label: 'Produtos e materiais', icon: Boxes },
  { href: '/admin/fornecedores', label: 'Fornecedores', icon: Truck },
  { href: '/admin/custos', label: 'Tabela de custos', icon: Calculator },
  { href: '/admin/servicos', label: 'Serviços e mão de obra', icon: Wrench },
  { href: '/admin/relatorios', label: 'Relatórios', icon: BarChart3 },
  { href: '/admin/usuarios', label: 'Usuários e permissões', icon: ShieldCheck },
  { href: '/admin/configuracoes', label: 'Configurações', icon: Settings },
];
