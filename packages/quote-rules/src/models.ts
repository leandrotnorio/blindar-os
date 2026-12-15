import { CATEGORIES, type CategoryId } from './categories';

/**
 * Descrição de cada modelo para o catálogo do portal: o que é e quando costuma
 * ser indicado. Textos orientativos: a especificação final é sempre confirmada
 * pela equipe técnica.
 */
export interface ModelInfo {
  description: string;
  indicatedFor: string;
}

const MODEL_INFO: Record<string, ModelInfo> = {
  // Vidros e espelhos
  'vidros-espelhos:temperado': {
    description:
      'Vidro tratado termicamente, bem mais resistente que o comum. Se quebrar, vira pequenos fragmentos.',
    indicatedFor: 'Portas, box, tampos e peças sujeitas a impacto.',
  },
  'vidros-espelhos:laminado': {
    description:
      'Duas lâminas unidas por uma película. Se trincar, os pedaços ficam presos à película.',
    indicatedFor: 'Coberturas, vitrines e locais onde a peça não pode se desfazer.',
  },
  'vidros-espelhos:temperado-laminado': {
    description: 'Une a resistência do temperado à segurança da película do laminado.',
    indicatedFor: 'Guarda-corpos, pisos e aplicações de alta exigência.',
  },
  'vidros-espelhos:comum': {
    description: 'Vidro float sem tratamento, de menor custo.',
    indicatedFor: 'Quadros, tampos protegidos e peças sem risco de impacto.',
  },
  'vidros-espelhos:extra-clear': {
    description:
      'Vidro com menos ferro na composição: bem mais transparente, sem o tom esverdeado.',
    indicatedFor: 'Vitrines, móveis e projetos em que a cor do vidro aparece.',
  },
  'vidros-espelhos:reflecta': {
    description:
      'Vidro com camada refletiva que espelha por fora e reduz a luz e o calor que entram.',
    indicatedFor: 'Fachadas e janelas com sol forte ou que pedem privacidade.',
  },
  'vidros-espelhos:serigrafado': {
    description: 'Vidro com tinta cerâmica aplicada e fixada no forno, em cor sólida ou desenho.',
    indicatedFor: 'Divisórias, fachadas e peças decorativas.',
  },
  'vidros-espelhos:espelho': {
    description: 'Espelho cortado sob medida, com acabamento nas bordas.',
    indicatedFor: 'Banheiros, quartos, academias e decoração.',
  },
  'vidros-espelhos:espelho-bisotado': {
    description: 'Espelho com chanfro nas bordas, que dá um contorno brilhante e sofisticado.',
    indicatedFor: 'Salas, lavabos e ambientes de destaque.',
  },
  'vidros-espelhos:especial': {
    description:
      'Vidros fora do padrão: curvos, acidatos, coloridos, impressos ou com outros tratamentos.',
    indicatedFor: 'Projetos específicos. Descreva o que imagina nas observações.',
  },

  // Box de banheiro
  'box-banheiro:correr': {
    description: 'Uma folha fixa e uma que corre sobre trilho. Não precisa de espaço para abrir.',
    indicatedFor: 'A maioria dos banheiros, inclusive os pequenos.',
  },
  'box-banheiro:abrir': {
    description: 'Porta de vidro com dobradiças que abre para fora, como uma porta comum.',
    indicatedFor: 'Banheiros com espaço livre na frente do box.',
  },
  'box-banheiro:frontal': {
    description: 'Painel reto fechando a frente do chuveiro, de parede a parede.',
    indicatedFor: 'Áreas de banho em nicho, entre duas paredes.',
  },
  'box-banheiro:canto': {
    description: 'Dois lados de vidro formando um L, com abertura no canto.',
    indicatedFor: 'Chuveiro no canto do banheiro.',
  },
  'box-banheiro:ate-o-teto': {
    description: 'Vidro do piso ao teto, fechando toda a altura do banho.',
    indicatedFor: 'Banho com efeito sauna e visual mais limpo.',
  },
  'box-banheiro:especial': {
    description:
      'Formatos sob medida: curvo, com recortes, articulado ou com ferragens diferenciadas.',
    indicatedFor: 'Banheiros com formato ou necessidade fora do comum.',
  },

  // Portas e divisórias
  'portas-divisorias:porta-vidro': {
    description: 'Porta de vidro temperado com dobradiças e puxador.',
    indicatedFor: 'Entradas, escritórios e passagens internas.',
  },
  'portas-divisorias:divisoria': {
    description: 'Painéis de vidro que dividem ambientes sem bloquear a luz.',
    indicatedFor: 'Escritórios, salas de reunião e integração de ambientes.',
  },
  'portas-divisorias:porta-correr': {
    description: 'Folha de vidro que corre por um trilho aparente ou embutido.',
    indicatedFor: 'Passagens onde não há espaço para a porta abrir.',
  },
  'portas-divisorias:porta-pivotante': {
    description: 'Porta que gira sobre um eixo no piso e no topo, em vez de dobradiças.',
    indicatedFor: 'Entradas amplas e projetos de alto padrão.',
  },
  'portas-divisorias:ferragens-especiais': {
    description:
      'Porta com ferragens diferenciadas: puxadores longos, fechaduras digitais, molas ou acabamentos especiais.',
    indicatedFor: 'Projetos que pedem funcionamento ou visual específico.',
  },

  // Esquadrias
  'esquadrias:janela': {
    description: 'Janela com perfis de alumínio e vidro, em folhas de correr ou de abrir.',
    indicatedFor: 'Quartos, salas, cozinhas e áreas de serviço.',
  },
  'esquadrias:porta-aluminio': {
    description: 'Porta com estrutura de alumínio e vidro, mais robusta para áreas externas.',
    indicatedFor: 'Acessos a varandas, quintais e áreas de serviço.',
  },
  'esquadrias:sistema-correr': {
    description: 'Conjunto de várias folhas de correr em perfis de alumínio, para vãos grandes.',
    indicatedFor: 'Salas integradas a varandas e grandes aberturas.',
  },

  // Guarda-corpos
  'guarda-corpos:sacada': {
    description: 'Proteção de vidro na borda da sacada, com ou sem corrimão.',
    indicatedFor: 'Sacadas e varandas de casas e apartamentos.',
  },
  'guarda-corpos:escada': {
    description:
      'Vidro acompanhando a inclinação da escada, com fixação lateral, no piso ou em colunas.',
    indicatedFor: 'Escadas internas e externas.',
  },
  'guarda-corpos:mezanino': {
    description: 'Proteção de vidro na borda de mezaninos e pisos elevados.',
    indicatedFor: 'Mezaninos, passarelas e vãos abertos.',
  },
  'guarda-corpos:protecao-arquitetonica': {
    description: 'Proteção de vidro em áreas como piscinas, terraços e jardins elevados.',
    indicatedFor: 'Áreas externas que precisam de segurança sem perder a vista.',
  },
  'guarda-corpos:outro': {
    description: 'Outros locais que precisam de guarda-corpo de vidro.',
    indicatedFor: 'Descreva o local nas observações.',
  },

  // Fachadas
  'fachadas:comercial': {
    description: 'Frente de loja ou empresa em vidro, com portas e vitrines.',
    indicatedFor: 'Lojas, escritórios e salas comerciais.',
  },
  'fachadas:residencial': {
    description: 'Grandes panos de vidro na frente ou em lateral de casas.',
    indicatedFor: 'Casas que buscam luz natural e integração com o exterior.',
  },
  'fachadas:pele-de-vidro': {
    description: 'Fachada contínua de vidro fixada em estrutura de alumínio por trás.',
    indicatedFor: 'Prédios comerciais e edifícios de vários andares.',
  },
  'fachadas:paineis': {
    description:
      'Painéis de vidro como elemento arquitetônico: brises, revestimentos e composições.',
    indicatedFor: 'Projetos de arquitetura com fachada diferenciada.',
  },

  // Espelhos
  'espelhos:sob-medida': {
    description: 'Espelho cortado no tamanho exato da parede ou do móvel.',
    indicatedFor: 'Banheiros, quartos, closets e academias.',
  },
  'espelhos:decorativo': {
    description: 'Espelhos com formatos orgânicos, redondos ou com recortes.',
    indicatedFor: 'Salas, halls e lavabos.',
  },
  'espelhos:com-iluminacao': {
    description: 'Espelho com iluminação embutida ou por trás, que cria um contorno de luz.',
    indicatedFor: 'Banheiros, penteadeiras e lavabos.',
  },
  'espelhos:revestimento': {
    description: 'Parede inteira ou grande área revestida com espelho.',
    indicatedFor: 'Ampliar ambientes, academias e estúdios.',
  },

  // Envidraçamento
  'envidracamento:sacada': {
    description: 'Folhas de vidro que fecham a sacada e podem ser abertas quando quiser.',
    indicatedFor: 'Proteger a varanda de vento, chuva e barulho.',
  },
  'envidracamento:area-gourmet': {
    description: 'Fechamento de vidro para áreas gourmet e de churrasqueira.',
    indicatedFor: 'Usar o espaço em qualquer clima.',
  },
  'envidracamento:fechamento': {
    description: 'Fechamento de vidro para transformar áreas abertas em ambientes.',
    indicatedFor: 'Quintais cobertos, corredores e terraços.',
  },
  'envidracamento:especial': {
    description:
      'Sistemas sob medida: vãos curvos, grandes alturas ou combinação de abertura e fixos.',
    indicatedFor: 'Projetos com vão fora do padrão.',
  },
};

export function getModelInfo(category: CategoryId, type: string): ModelInfo | undefined {
  return MODEL_INFO[`${category}:${type}`];
}

/** Lista plana de todos os modelos, para busca no catálogo. */
export function allModels() {
  return CATEGORIES.flatMap((category) =>
    category.types.map((type) => ({
      category,
      type,
      info: getModelInfo(category.id, type.value),
    })),
  );
}
