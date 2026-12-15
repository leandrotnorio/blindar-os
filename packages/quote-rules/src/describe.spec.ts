import { TECHNICAL_GUIDANCE, getCategory } from './categories';
import { describeDetails, describePlanning, describeVisit } from './describe';

describe('descrição do pedido para a equipe', () => {
  it('traduz as respostas da categoria e marca pedidos de orientação técnica', () => {
    const category = getCategory('box-banheiro');
    if (!category) {
      throw new Error('categoria ausente');
    }
    const select = category.fields.find((field) => field.kind === 'select');
    if (!select) {
      throw new Error('categoria sem campo de escolha');
    }
    const rows = describeDetails(category, { [select.id]: TECHNICAL_GUIDANCE });
    const row = rows.find((item) => item.label === select.label);
    expect(row).toEqual({
      label: select.label,
      value: 'Precisa de orientação técnica',
      needsGuidance: true,
    });
  });

  it('mostra a data específica no formato brasileiro', () => {
    expect(
      describePlanning({ timeline: 'data', desiredDate: '2027-03-15', budgetRange: '2-5k' }),
    ).toEqual([
      { label: 'Prazo desejado', value: '15/03/2027' },
      { label: 'Investimento previsto', value: 'De R$ 2 mil a R$ 5 mil' },
    ]);
  });

  it('lista dias, períodos e contato da visita', () => {
    expect(
      describeVisit({ days: ['seg', 'sab'], periods: ['tarde'], contactPreference: 'telefone' }),
    ).toEqual([
      { label: 'Dias para visita', value: 'Segunda, Sábado' },
      { label: 'Períodos', value: 'Tarde (13h às 18h)' },
      { label: 'Prefere contato por', value: 'Ligação' },
    ]);
  });

  it('pedido antigo sem prazo e visita não quebra', () => {
    expect(describePlanning(null)).toEqual([]);
    expect(describeVisit(undefined)).toEqual([]);
  });
});
