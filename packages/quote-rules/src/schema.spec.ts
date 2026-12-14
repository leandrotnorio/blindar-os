import { CATEGORIES, TECHNICAL_GUIDANCE, getCategory, type CategoryId } from './categories';
import { buildQuoteRequestSchema, toMillimeters, type QuoteRequestInput } from './schema';

function schemaFor(id: CategoryId) {
  const category = getCategory(id);
  if (!category) {
    throw new Error(`Categoria ${id} não encontrada`);
  }
  return buildQuoteRequestSchema(category);
}

const endereco = {
  cep: '01310-100',
  street: 'Rua Exemplo',
  number: '100',
  district: 'Centro',
  city: 'São Paulo',
  state: 'sp',
};

const boxValido: QuoteRequestInput = {
  category: 'box-banheiro',
  type: 'correr',
  environment: 'banheiro',
  details: { corVidro: 'incolor', acabamentoFerragens: 'preto-fosco' },
  unit: 'cm',
  items: [{ quantity: 1, width: 120, height: 190 }],
  address: endereco,
};

function mensagens(result: {
  success: boolean;
  error?: { issues: { path: (string | number)[] }[] };
}) {
  return result.error?.issues.map((issue) => issue.path.join('.')) ?? [];
}

describe('categorias', () => {
  it('têm identificadores únicos e ao menos um tipo cada', () => {
    const ids = CATEGORIES.map((category) => category.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const category of CATEGORIES) {
      expect(category.types.length).toBeGreaterThan(0);
    }
  });
});

describe('buildQuoteRequestSchema', () => {
  it('aceita uma solicitação de box completa', () => {
    const result = schemaFor('box-banheiro').safeParse(boxValido);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.address.state).toBe('SP');
    }
  });

  it('aceita "preciso de orientação técnica" nos campos técnicos', () => {
    const result = schemaFor('box-banheiro').safeParse({
      ...boxValido,
      details: { corVidro: TECHNICAL_GUIDANCE, acabamentoFerragens: TECHNICAL_GUIDANCE },
    });
    expect(result.success).toBe(true);
  });

  it('rejeita tipo de outra categoria', () => {
    const result = schemaFor('box-banheiro').safeParse({ ...boxValido, type: 'pele-de-vidro' });
    expect(mensagens(result)).toContain('type');
  });

  it('exige os campos próprios da categoria', () => {
    const result = schemaFor('box-banheiro').safeParse({ ...boxValido, details: {} });
    expect(mensagens(result)).toEqual(
      expect.arrayContaining(['details.corVidro', 'details.acabamentoFerragens']),
    );
  });

  it('exige medidas quando o cliente não pediu medição técnica', () => {
    const result = schemaFor('box-banheiro').safeParse({
      ...boxValido,
      items: [{ quantity: 1 }],
    });
    expect(mensagens(result)).toEqual(expect.arrayContaining(['items.0.width', 'items.0.height']));
  });

  it('dispensa medidas quando o cliente pede medição técnica no local', () => {
    const result = schemaFor('box-banheiro').safeParse({
      ...boxValido,
      needsOnSiteMeasurement: true,
      items: [{ quantity: 1 }],
    });
    expect(result.success).toBe(true);
  });

  it('dispensa medidas em categorias com medição presencial obrigatória', () => {
    const result = schemaFor('guarda-corpos').safeParse({
      category: 'guarda-corpos',
      type: 'sacada',
      environment: 'sacada',
      details: { fixacao: 'perfil-piso', acabamentoFerragens: 'inox-escovado' },
      items: [{ quantity: 1 }],
      address: endereco,
    });
    expect(result.success).toBe(true);
  });

  it('avisa quando a medida parece estar na unidade errada', () => {
    const result = schemaFor('box-banheiro').safeParse({
      ...boxValido,
      unit: 'm',
      items: [{ quantity: 1, width: 120, height: 190 }],
    });
    expect(mensagens(result)).toEqual(expect.arrayContaining(['items.0.width']));
  });

  it('valida o número de pavimentos da fachada', () => {
    const base = {
      category: 'fachadas' as const,
      type: 'comercial',
      environment: 'area-externa',
      items: [{ quantity: 1 }],
      address: endereco,
    };
    expect(
      schemaFor('fachadas').safeParse({
        ...base,
        details: { pavimentos: '3', corVidro: 'incolor' },
      }).success,
    ).toBe(true);
    expect(
      mensagens(
        schemaFor('fachadas').safeParse({
          ...base,
          details: { pavimentos: '0', corVidro: 'incolor' },
        }),
      ),
    ).toContain('details.pavimentos');
  });

  it('rejeita CEP inválido', () => {
    const result = schemaFor('box-banheiro').safeParse({
      ...boxValido,
      address: { ...endereco, cep: '123' },
    });
    expect(mensagens(result)).toContain('address.cep');
  });
});

describe('toMillimeters', () => {
  it('converte as unidades aceitas', () => {
    expect(toMillimeters(120, 'cm')).toBe(1200);
    expect(toMillimeters(1.2, 'm')).toBe(1200);
    expect(toMillimeters(1200, 'mm')).toBe(1200);
  });
});
