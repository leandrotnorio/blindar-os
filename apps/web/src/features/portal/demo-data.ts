import type { PortalProfile, PortalProject, PortalQuoteDetail } from './types';

/**
 * DADOS DE DEMONSTRAÇÃO — fictícios, apenas para revisar as telas enquanto o
 * login e a API do portal não existem. Não representam clientes, preços nem
 * projetos reais da Blindar Vidros. Só aparecem com PORTAL_DEMO=true fora de
 * produção, e toda tela que os usa mostra o aviso de demonstração.
 */

export const DEMO_PROFILE: PortalProfile = {
  name: 'Cliente de demonstração',
  email: 'cliente.demo@exemplo.com',
  phone: '(11) 90000-0000',
};

export const DEMO_QUOTES: PortalQuoteDetail[] = [
  {
    id: 'demo-001',
    number: 'BV-DEMO-0001',
    title: 'Box de correr — banheiro social',
    categoryId: 'box-banheiro',
    status: 'AGUARDANDO_APROVACAO',
    requestedAt: '2026-12-02T13:10:00Z',
    updatedAt: '2026-12-10T17:40:00Z',
    issuedAt: '2026-12-10T17:40:00Z',
    validUntil: '2026-12-25T23:59:00Z',
    versionLabel: 'Versão 1',
    total: '1980.00',
    items: [
      {
        description: 'Box de correr em vidro temperado',
        specs: ['Vidro incolor 8 mm', 'Ferragens em preto fosco', 'Instalação inclusa'],
        quantity: 1,
        measures: '120 × 190 cm',
        total: '1980.00',
      },
    ],
    servicesIncluded: ['Medição técnica', 'Instalação', 'Retirada de entulho do serviço'],
    paymentTerms: 'Exemplo: 50% na aprovação e 50% na instalação',
    deliveryEstimate: 'Exemplo: até 15 dias úteis após a medição',
    warranty: 'Exemplo: garantia conforme o termo da proposta',
    measuresArePreliminary: false,
    timeline: [
      { status: 'RECEBIDA', at: '2026-12-02T13:10:00Z' },
      { status: 'EM_ANALISE', at: '2026-12-04T09:00:00Z' },
      { status: 'AGUARDANDO_APROVACAO', at: '2026-12-10T17:40:00Z' },
    ],
    canDecide: true,
  },
  {
    id: 'demo-002',
    number: 'BV-DEMO-0002',
    title: 'Guarda-corpo de vidro — sacada',
    categoryId: 'guarda-corpos',
    status: 'MEDICAO',
    requestedAt: '2026-12-08T10:25:00Z',
    updatedAt: '2026-12-11T15:00:00Z',
    items: [
      {
        description: 'Guarda-corpo de vidro para sacada',
        specs: ['Perfil embutido no piso', 'Com corrimão', 'Vidro definido pela equipe técnica'],
        quantity: 1,
        measures: 'Comprimento aproximado de 4,2 m',
        total: '0',
      },
    ],
    servicesIncluded: [],
    measuresArePreliminary: true,
    timeline: [
      { status: 'RECEBIDA', at: '2026-12-08T10:25:00Z' },
      { status: 'EM_ANALISE', at: '2026-12-09T08:30:00Z' },
    ],
    canDecide: false,
    pendingQuestion: undefined,
  },
  {
    id: 'demo-003',
    number: 'BV-DEMO-0003',
    title: 'Espelho bisotado — lavabo',
    categoryId: 'espelhos',
    status: 'EM_EXECUCAO',
    requestedAt: '2026-11-12T16:00:00Z',
    updatedAt: '2026-12-01T11:00:00Z',
    issuedAt: '2026-11-18T14:00:00Z',
    total: '640.00',
    versionLabel: 'Versão 2',
    items: [
      {
        description: 'Espelho sob medida',
        specs: ['Borda bisotada', 'Fixação colada', 'Instalação inclusa'],
        quantity: 1,
        measures: '80 × 100 cm',
        total: '640.00',
      },
    ],
    servicesIncluded: ['Instalação'],
    paymentTerms: 'Exemplo: à vista na aprovação',
    deliveryEstimate: 'Exemplo: até 10 dias úteis',
    warranty: 'Exemplo: garantia conforme o termo da proposta',
    measuresArePreliminary: false,
    timeline: [
      { status: 'RECEBIDA', at: '2026-11-12T16:00:00Z' },
      { status: 'EM_ANALISE', at: '2026-11-13T09:00:00Z' },
      { status: 'AGUARDANDO_APROVACAO', at: '2026-11-18T14:00:00Z' },
      { status: 'APROVADO', at: '2026-11-19T10:12:00Z' },
      { status: 'EM_EXECUCAO', at: '2026-12-01T11:00:00Z' },
    ],
    canDecide: false,
    decision: { kind: 'APROVADO', at: '2026-11-19T10:12:00Z' },
  },
];

export const DEMO_PROJECTS: PortalProject[] = [
  {
    id: 'demo-proj-003',
    quoteNumber: 'BV-DEMO-0003',
    title: 'Espelho bisotado — lavabo',
    address: 'Endereço de demonstração',
    stages: [
      { label: 'Proposta aprovada', done: true, at: '2026-11-19T10:12:00Z' },
      { label: 'Medição conferida', done: true, at: '2026-11-24T14:00:00Z' },
      { label: 'Em fabricação', done: true, at: '2026-12-01T11:00:00Z' },
      { label: 'Instalação agendada', done: false },
      { label: 'Concluído', done: false },
    ],
    nextStep: 'Nossa equipe vai entrar em contato para agendar a instalação.',
  },
];
