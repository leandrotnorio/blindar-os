import { z } from 'zod';
import { CATEGORY_IDS, ENVIRONMENTS, TECHNICAL_GUIDANCE, type CategoryDef } from './categories';

export const MEASUREMENT_UNITS = ['cm', 'm', 'mm'] as const;
export type MeasurementUnit = (typeof MEASUREMENT_UNITS)[number];

const MM_PER_UNIT: Record<MeasurementUnit, number> = { mm: 1, cm: 10, m: 1000 };

/** Limites de medida aceitos, em milímetros. */
export const MEASURE_LIMITS_MM = { min: 50, max: 20_000 } as const;

/** Converte para milímetros inteiros, a unidade usada no banco. */
export function toMillimeters(value: number, unit: MeasurementUnit): number {
  return Math.round(value * MM_PER_UNIT[unit]);
}

/** Regras de anexos: as mesmas no portal (aviso imediato) e na API (validação real). */
export const ATTACHMENT_RULES = {
  maxFiles: 10,
  maxBytes: 10 * 1024 * 1024,
  acceptedTypes: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
    'application/pdf',
  ],
  acceptedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.pdf'],
} as const;

const optionalNumber = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? undefined : value),
  z.coerce.number().positive('Informe um valor maior que zero.').optional(),
);

const itemSchema = z.object({
  quantity: z.coerce
    .number({ invalid_type_error: 'Informe a quantidade.' })
    .int('Use um número inteiro.')
    .min(1, 'Mínimo de 1.')
    .max(500, 'Para mais de 500 peças, fale com o atendimento.'),
  width: optionalNumber,
  height: optionalNumber,
  description: z.string().trim().max(120).optional(),
});

const addressSchema = z.object({
  cep: z
    .string()
    .trim()
    .regex(/^\d{5}-?\d{3}$/, 'CEP deve ter 8 números.'),
  street: z.string().trim().min(2, 'Informe a rua.').max(160),
  number: z.string().trim().min(1, 'Informe o número ou "s/n".').max(20),
  complement: z.string().trim().max(80).optional(),
  district: z.string().trim().min(2, 'Informe o bairro.').max(80),
  city: z.string().trim().min(2, 'Informe a cidade.').max(80),
  state: z
    .string()
    .trim()
    .length(2, 'Use a sigla do estado, ex.: SP.')
    .transform((value) => value.toUpperCase()),
});

const environmentValues = ENVIRONMENTS.map((environment) => environment.value);

const opt = (value: string, label: string) => ({ value, label });

/** Quando o cliente precisa da obra. */
export const TIMELINE_VALUES = ['urgente', '30-dias', '30-60-dias', '60-mais', 'data'] as const;
export const TIMELINES = [
  opt('urgente', 'O quanto antes'),
  opt('30-dias', 'Em até 30 dias'),
  opt('30-60-dias', 'De 30 a 60 dias'),
  opt('60-mais', 'Em mais de 60 dias'),
  opt('data', 'Tenho uma data específica'),
] as const;

/** Faixa de investimento prevista pelo cliente (orientativa, não vira preço). */
export const BUDGET_VALUES = [
  'ate-2k',
  '2-5k',
  '5-10k',
  '10-30k',
  '30k-mais',
  'nao-informar',
] as const;
export const BUDGET_RANGES = [
  opt('ate-2k', 'Até R$ 2 mil'),
  opt('2-5k', 'De R$ 2 mil a R$ 5 mil'),
  opt('5-10k', 'De R$ 5 mil a R$ 10 mil'),
  opt('10-30k', 'De R$ 10 mil a R$ 30 mil'),
  opt('30k-mais', 'Acima de R$ 30 mil'),
  opt('nao-informar', 'Prefiro não informar'),
] as const;

export const VISIT_DAY_VALUES = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab'] as const;
export const VISIT_DAYS = [
  opt('seg', 'Segunda'),
  opt('ter', 'Terça'),
  opt('qua', 'Quarta'),
  opt('qui', 'Quinta'),
  opt('sex', 'Sexta'),
  opt('sab', 'Sábado'),
] as const;

export const VISIT_PERIOD_VALUES = ['manha', 'tarde'] as const;
export const VISIT_PERIODS = [
  opt('manha', 'Manhã (8h às 12h)'),
  opt('tarde', 'Tarde (13h às 18h)'),
] as const;

export const CONTACT_VALUES = ['whatsapp', 'telefone', 'email'] as const;
export const CONTACT_PREFERENCES = [
  opt('whatsapp', 'WhatsApp'),
  opt('telefone', 'Ligação'),
  opt('email', 'E-mail'),
] as const;

const planningSchema = z.object({
  timeline: z.enum(TIMELINE_VALUES, { errorMap: () => ({ message: 'Escolha o prazo.' }) }),
  desiredDate: z
    .string()
    .optional()
    .transform((value) => value || undefined),
  budgetRange: z.enum(BUDGET_VALUES, { errorMap: () => ({ message: 'Escolha uma faixa.' }) }),
});

const visitSchema = z.object({
  days: z.array(z.enum(VISIT_DAY_VALUES)).min(1, 'Escolha pelo menos um dia.'),
  periods: z.array(z.enum(VISIT_PERIOD_VALUES)).min(1, 'Escolha pelo menos um período.'),
  contactPreference: z.enum(CONTACT_VALUES, {
    errorMap: () => ({ message: 'Escolha como prefere ser contatado.' }),
  }),
});

/** Data de hoje (AAAA-MM-DD) no horário de Brasília. */
function todayInBrazil(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

export const quoteRequestBaseSchema = z.object({
  category: z.enum(CATEGORY_IDS),
  type: z.string().min(1, 'Escolha uma opção.'),
  environment: z
    .string()
    .refine((value) => environmentValues.includes(value), 'Escolha o tipo de ambiente.'),
  details: z.record(z.union([z.string(), z.number(), z.boolean()])).default({}),
  unit: z.enum(MEASUREMENT_UNITS).default('cm'),
  /** O cliente não tem as medidas e pede medição técnica no local. */
  needsOnSiteMeasurement: z.boolean().default(false),
  items: z.array(itemSchema).min(1, 'Inclua pelo menos uma peça.').max(20),
  address: addressSchema,
  notes: z.string().trim().max(2000, 'Use até 2000 caracteres.').optional(),
  planning: planningSchema,
  visit: visitSchema,
});

export type QuoteRequestInput = z.input<typeof quoteRequestBaseSchema>;
export type QuoteRequestData = z.output<typeof quoteRequestBaseSchema>;

/**
 * Monta a validação completa para uma categoria: tipo válido, campos próprios da
 * categoria e medidas. Medidas são obrigatórias só quando a categoria não exige
 * medição presencial e o cliente não pediu medição.
 */
export function buildQuoteRequestSchema(category: CategoryDef) {
  const typeValues = category.types.map((type) => type.value);

  return quoteRequestBaseSchema.superRefine((data, ctx) => {
    if (data.planning.timeline === 'data') {
      const date = data.planning.desiredDate;
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        ctx.addIssue({
          code: 'custom',
          path: ['planning', 'desiredDate'],
          message: 'Informe a data.',
        });
      } else if (date < todayInBrazil()) {
        ctx.addIssue({
          code: 'custom',
          path: ['planning', 'desiredDate'],
          message: 'Use uma data a partir de hoje.',
        });
      }
    }

    if (data.category !== category.id) {
      ctx.addIssue({ code: 'custom', path: ['category'], message: 'Categoria inválida.' });
    }

    if (!typeValues.includes(data.type)) {
      ctx.addIssue({ code: 'custom', path: ['type'], message: 'Escolha uma opção.' });
    }

    for (const field of category.fields) {
      const value = data.details[field.id];
      const path = ['details', field.id];

      if (field.kind === 'select') {
        const allowed = field.options.map((option) => option.value);
        if (field.allowGuidance) {
          allowed.push(TECHNICAL_GUIDANCE);
        }
        if (value === undefined || value === '') {
          if (field.required) {
            ctx.addIssue({ code: 'custom', path, message: 'Escolha uma opção.' });
          }
        } else if (typeof value !== 'string' || !allowed.includes(value)) {
          ctx.addIssue({ code: 'custom', path, message: 'Opção inválida.' });
        }
      }

      if (field.kind === 'number') {
        const number = typeof value === 'string' && value !== '' ? Number(value) : value;
        if (number === undefined || number === '') {
          if (field.required) {
            ctx.addIssue({ code: 'custom', path, message: 'Informe um número.' });
          }
        } else if (
          typeof number !== 'number' ||
          !Number.isInteger(number) ||
          number < field.min ||
          number > field.max
        ) {
          ctx.addIssue({
            code: 'custom',
            path,
            message: `Use um número inteiro entre ${field.min} e ${field.max}.`,
          });
        }
      }

      if (field.kind === 'boolean' && value !== undefined && typeof value !== 'boolean') {
        ctx.addIssue({ code: 'custom', path, message: 'Valor inválido.' });
      }
    }

    const measuresRequired =
      !category.measurement.requiresOnSiteMeasurement && !data.needsOnSiteMeasurement;

    data.items.forEach((item, index) => {
      for (const side of ['width', 'height'] as const) {
        const value = item[side];
        const path = ['items', index, side];
        if (value === undefined) {
          if (measuresRequired) {
            ctx.addIssue({ code: 'custom', path, message: 'Informe a medida.' });
          }
          continue;
        }
        const mm = toMillimeters(value, data.unit);
        if (mm < MEASURE_LIMITS_MM.min || mm > MEASURE_LIMITS_MM.max) {
          ctx.addIssue({
            code: 'custom',
            path,
            message: 'Medida fora do esperado. Confira a unidade escolhida.',
          });
        }
      }
    });
  });
}
