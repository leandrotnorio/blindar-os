/**
 * Formulários de solicitação de orçamento por categoria.
 *
 * Cada categoria pede apenas o que é relevante para ela. Todo campo de escolha
 * técnica aceita "Preciso de orientação técnica", para o cliente que não sabe a
 * especificação. Esta definição é usada pelo portal (para montar a tela) e pela
 * API (para validar o que chega). Regras de segurança por aplicação, como o tipo
 * de vidro exigido em guarda-corpos, são definidas pela equipe técnica, nunca
 * pelo cliente.
 */

export const TECHNICAL_GUIDANCE = 'ORIENTACAO_TECNICA' as const;
export const TECHNICAL_GUIDANCE_LABEL = 'Preciso de orientação técnica';

export interface Option {
  value: string;
  label: string;
}

interface FieldBase {
  id: string;
  label: string;
  help?: string;
}

export interface SelectField extends FieldBase {
  kind: 'select';
  options: readonly Option[];
  required: boolean;
  /** Acrescenta a opção "Preciso de orientação técnica". */
  allowGuidance: boolean;
}

export interface NumberField extends FieldBase {
  kind: 'number';
  min: number;
  max: number;
  required: boolean;
}

export interface BooleanField extends FieldBase {
  kind: 'boolean';
}

export type FieldDef = SelectField | NumberField | BooleanField;

export const CATEGORY_IDS = [
  'vidros-espelhos',
  'box-banheiro',
  'portas-divisorias',
  'esquadrias',
  'guarda-corpos',
  'fachadas',
  'espelhos',
  'envidracamento',
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface CategoryDef {
  id: CategoryId;
  name: string;
  description: string;
  /** Caminho da foto ilustrativa no portal. */
  image: string;
  typeLabel: string;
  types: readonly Option[];
  fields: readonly FieldDef[];
  measurement: {
    widthLabel: string;
    heightLabel: string;
    /** A obra sempre passa por medição técnica presencial antes do orçamento final. */
    requiresOnSiteMeasurement: boolean;
  };
  /** Aviso técnico exibido ao cliente nesta categoria. */
  technicalNote?: string;
}

const opt = (value: string, label: string): Option => ({ value, label });

const GLASS_COLORS = [
  opt('incolor', 'Incolor'),
  opt('fume', 'Fumê'),
  opt('bronze', 'Bronze'),
  opt('verde', 'Verde'),
] as const;

const HARDWARE_FINISHES = [
  opt('cromado', 'Cromado'),
  opt('inox-escovado', 'Inox escovado'),
  opt('preto-fosco', 'Preto fosco'),
  opt('branco', 'Branco'),
  opt('dourado', 'Dourado'),
] as const;

const PROFILE_COLORS = [
  opt('branco', 'Branco'),
  opt('preto', 'Preto'),
  opt('bronze', 'Bronze'),
  opt('natural', 'Alumínio natural'),
] as const;

const EDGE_FINISHES = [opt('lapidado', 'Lapidado'), opt('bisotado', 'Bisotado')] as const;

const glassColor: SelectField = {
  kind: 'select',
  id: 'corVidro',
  label: 'Cor do vidro',
  options: GLASS_COLORS,
  required: true,
  allowGuidance: true,
};

const hardwareFinish: SelectField = {
  kind: 'select',
  id: 'acabamentoFerragens',
  label: 'Acabamento das ferragens',
  options: HARDWARE_FINISHES,
  required: true,
  allowGuidance: true,
};

const profileColor: SelectField = {
  kind: 'select',
  id: 'corPerfil',
  label: 'Cor dos perfis de alumínio',
  options: PROFILE_COLORS,
  required: true,
  allowGuidance: true,
};

const needsInstallation: BooleanField = {
  kind: 'boolean',
  id: 'comInstalacao',
  label: 'Quero que a Blindar faça a instalação',
};

export const CATEGORIES: readonly CategoryDef[] = [
  {
    id: 'vidros-espelhos',
    name: 'Vidros e espelhos',
    description: 'Vidros temperados, laminados e especiais cortados sob medida.',
    image: '/categorias/vidros-espelhos.jpg',
    typeLabel: 'Tipo de vidro',
    types: [
      opt('temperado', 'Vidro temperado'),
      opt('laminado', 'Vidro laminado'),
      opt('temperado-laminado', 'Vidro temperado laminado'),
      opt('comum', 'Vidro comum'),
      opt('extra-clear', 'Extra clear'),
      opt('reflecta', 'Reflecta'),
      opt('serigrafado', 'Serigrafado'),
      opt('espelho', 'Espelho'),
      opt('espelho-bisotado', 'Espelho bisotado'),
      opt('especial', 'Vidro especial'),
    ],
    fields: [
      {
        kind: 'select',
        id: 'espessura',
        label: 'Espessura',
        options: [
          opt('4', '4 mm'),
          opt('6', '6 mm'),
          opt('8', '8 mm'),
          opt('10', '10 mm'),
          opt('12', '12 mm'),
        ],
        required: true,
        allowGuidance: true,
      },
      glassColor,
      {
        kind: 'select',
        id: 'acabamentoBorda',
        label: 'Acabamento da borda',
        options: [...EDGE_FINISHES, opt('sem-acabamento', 'Sem acabamento')],
        required: true,
        allowGuidance: true,
      },
      {
        kind: 'boolean',
        id: 'furosRecortes',
        label: 'A peça precisa de furos ou recortes',
        help: 'Descreva onde nas observações ou envie um desenho.',
      },
      needsInstallation,
    ],
    measurement: { widthLabel: 'Largura', heightLabel: 'Altura', requiresOnSiteMeasurement: false },
  },
  {
    id: 'box-banheiro',
    name: 'Box de banheiro',
    description: 'Box de correr, de abrir, de canto ou até o teto.',
    image: '/categorias/box-banheiro.jpg',
    typeLabel: 'Modelo do box',
    types: [
      opt('correr', 'Box de correr'),
      opt('abrir', 'Box de abrir'),
      opt('frontal', 'Box frontal'),
      opt('canto', 'Box de canto'),
      opt('ate-o-teto', 'Box até o teto'),
      opt('especial', 'Box especial'),
    ],
    fields: [glassColor, hardwareFinish],
    measurement: {
      widthLabel: 'Largura do vão',
      heightLabel: 'Altura',
      requiresOnSiteMeasurement: false,
    },
  },
  {
    id: 'portas-divisorias',
    name: 'Portas e divisórias',
    description: 'Portas de vidro, divisórias, portas de correr e pivotantes.',
    image: '/categorias/portas-divisorias.jpg',
    typeLabel: 'O que você precisa',
    types: [
      opt('porta-vidro', 'Porta de vidro'),
      opt('divisoria', 'Divisória'),
      opt('porta-correr', 'Porta de correr'),
      opt('porta-pivotante', 'Porta pivotante'),
      opt('ferragens-especiais', 'Porta com ferragens especiais'),
    ],
    fields: [
      glassColor,
      hardwareFinish,
      { kind: 'boolean', id: 'fechadura', label: 'Precisa de fechadura' },
    ],
    measurement: {
      widthLabel: 'Largura do vão',
      heightLabel: 'Altura do vão',
      requiresOnSiteMeasurement: false,
    },
  },
  {
    id: 'esquadrias',
    name: 'Esquadrias',
    description: 'Janelas e portas de alumínio e vidro, sistemas de correr.',
    image: '/categorias/esquadrias.jpg',
    typeLabel: 'Tipo de esquadria',
    types: [
      opt('janela', 'Janela de vidro'),
      opt('porta-aluminio', 'Porta de alumínio e vidro'),
      opt('sistema-correr', 'Sistema de correr'),
    ],
    fields: [
      profileColor,
      {
        kind: 'select',
        id: 'folhas',
        label: 'Número de folhas',
        options: [
          opt('2', '2 folhas'),
          opt('3', '3 folhas'),
          opt('4', '4 folhas'),
          opt('6', '6 folhas'),
        ],
        required: true,
        allowGuidance: true,
      },
      glassColor,
    ],
    measurement: {
      widthLabel: 'Largura do vão',
      heightLabel: 'Altura do vão',
      requiresOnSiteMeasurement: false,
    },
  },
  {
    id: 'guarda-corpos',
    name: 'Guarda-corpos',
    description: 'Guarda-corpos de vidro para sacadas, escadas e mezaninos.',
    image: '/categorias/guarda-corpos.jpg',
    typeLabel: 'Onde será instalado',
    types: [
      opt('sacada', 'Sacada'),
      opt('escada', 'Escada'),
      opt('mezanino', 'Mezanino'),
      opt('protecao-arquitetonica', 'Proteção arquitetônica'),
      opt('outro', 'Outro local'),
    ],
    fields: [
      {
        kind: 'select',
        id: 'fixacao',
        label: 'Tipo de fixação',
        options: [
          opt('perfil-piso', 'Perfil embutido no piso'),
          opt('lateral-botoes', 'Fixação lateral com botões'),
          opt('colunas', 'Colunas'),
        ],
        required: true,
        allowGuidance: true,
      },
      { kind: 'boolean', id: 'corrimao', label: 'Quero corrimão' },
      hardwareFinish,
    ],
    measurement: {
      widthLabel: 'Comprimento',
      heightLabel: 'Altura desejada',
      requiresOnSiteMeasurement: true,
    },
    technicalNote:
      'O tipo e a espessura do vidro de guarda-corpos são definidos pela nossa equipe técnica, conforme as normas de segurança. A medição é sempre feita no local.',
  },
  {
    id: 'fachadas',
    name: 'Fachadas',
    description: 'Fachadas comerciais e residenciais, pele de vidro e painéis.',
    image: '/categorias/fachadas.jpg',
    typeLabel: 'Tipo de fachada',
    types: [
      opt('comercial', 'Fachada comercial'),
      opt('residencial', 'Fachada residencial'),
      opt('pele-de-vidro', 'Pele de vidro'),
      opt('paineis', 'Painéis arquitetônicos'),
    ],
    fields: [
      {
        kind: 'number',
        id: 'pavimentos',
        label: 'Número de pavimentos',
        min: 1,
        max: 80,
        required: true,
      },
      glassColor,
    ],
    measurement: {
      widthLabel: 'Largura aproximada',
      heightLabel: 'Altura aproximada',
      requiresOnSiteMeasurement: true,
    },
    technicalNote:
      'Fachadas exigem visita técnica e projeto específico. As medidas informadas aqui servem só para a primeira análise.',
  },
  {
    id: 'espelhos',
    name: 'Espelhos',
    description: 'Espelhos sob medida, decorativos, com iluminação e revestimentos.',
    image: '/categorias/espelhos.jpg',
    typeLabel: 'Tipo de espelho',
    types: [
      opt('sob-medida', 'Espelho sob medida'),
      opt('decorativo', 'Espelho decorativo'),
      opt('com-iluminacao', 'Espelho com iluminação'),
      opt('revestimento', 'Revestimento espelhado'),
    ],
    fields: [
      {
        kind: 'select',
        id: 'acabamentoBorda',
        label: 'Acabamento da borda',
        options: EDGE_FINISHES,
        required: true,
        allowGuidance: true,
      },
      {
        kind: 'select',
        id: 'fixacao',
        label: 'Fixação',
        options: [
          opt('colado', 'Colado na parede'),
          opt('botoes', 'Com botões'),
          opt('moldura', 'Com moldura'),
        ],
        required: true,
        allowGuidance: true,
      },
      needsInstallation,
    ],
    measurement: { widthLabel: 'Largura', heightLabel: 'Altura', requiresOnSiteMeasurement: false },
  },
  {
    id: 'envidracamento',
    name: 'Envidraçamento',
    description: 'Sacadas, áreas gourmet e fechamento de ambientes.',
    image: '/categorias/envidracamento.jpg',
    typeLabel: 'O que será envidraçado',
    types: [
      opt('sacada', 'Sacada'),
      opt('area-gourmet', 'Área gourmet'),
      opt('fechamento', 'Fechamento de ambiente'),
      opt('especial', 'Sistema especial'),
    ],
    fields: [
      {
        kind: 'select',
        id: 'sistema',
        label: 'Sistema de abertura',
        options: [
          opt('retratil', 'Retrátil (as folhas recolhem para o canto)'),
          opt('correr', 'De correr'),
        ],
        required: true,
        allowGuidance: true,
      },
      profileColor,
    ],
    measurement: {
      widthLabel: 'Largura do vão',
      heightLabel: 'Altura do vão',
      requiresOnSiteMeasurement: true,
    },
    technicalNote:
      'Envidraçamentos sempre passam por medição técnica no local antes da fabricação.',
  },
];

export function getCategory(id: string): CategoryDef | undefined {
  return CATEGORIES.find((category) => category.id === id);
}

/** Tipos de ambiente oferecidos em todas as categorias. */
export const ENVIRONMENTS: readonly Option[] = [
  opt('banheiro', 'Banheiro'),
  opt('cozinha', 'Cozinha'),
  opt('sala', 'Sala'),
  opt('quarto', 'Quarto'),
  opt('sacada', 'Sacada ou varanda'),
  opt('area-gourmet', 'Área gourmet'),
  opt('escada', 'Escada'),
  opt('area-externa', 'Fachada ou área externa'),
  opt('comercial', 'Ambiente comercial'),
  opt('outro', 'Outro'),
];

/** Rótulo de um valor escolhido, incluindo a opção de orientação técnica. */
export function optionLabel(options: readonly Option[], value: string | undefined): string {
  if (value === TECHNICAL_GUIDANCE) {
    return TECHNICAL_GUIDANCE_LABEL;
  }
  return options.find((option) => option.value === value)?.label ?? '—';
}
