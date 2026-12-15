import { optionLabel, TECHNICAL_GUIDANCE, type CategoryDef, type Option } from './categories';
import { BUDGET_RANGES, CONTACT_PREFERENCES, TIMELINES, VISIT_DAYS, VISIT_PERIODS } from './schema';

/** Uma linha "rótulo: valor" pronta para mostrar o que o cliente informou. */
export interface DescribedField {
  label: string;
  value: string;
  /** O cliente pediu orientação técnica neste campo. */
  needsGuidance?: boolean;
}

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const asStrings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const labels = (options: readonly Option[], values: string[]) =>
  values.map((value) => optionLabel(options, value)).join(', ');

/** Respostas do formulário da categoria, na ordem dos campos. Campos vazios ficam de fora. */
export function describeDetails(category: CategoryDef, details: unknown): DescribedField[] {
  const answers = asRecord(details);
  const rows: DescribedField[] = [];
  for (const field of category.fields) {
    const value = answers[field.id];
    if (field.kind === 'boolean') {
      rows.push({ label: field.label, value: value === true ? 'Sim' : 'Não' });
    } else if (field.kind === 'select' && typeof value === 'string' && value) {
      rows.push(
        value === TECHNICAL_GUIDANCE
          ? { label: field.label, value: 'Precisa de orientação técnica', needsGuidance: true }
          : { label: field.label, value: optionLabel(field.options, value) },
      );
    } else if (
      field.kind === 'number' &&
      (typeof value === 'number' || typeof value === 'string')
    ) {
      if (value !== '') {
        rows.push({ label: field.label, value: String(value) });
      }
    }
  }
  return rows;
}

/** Prazo desejado e faixa de investimento. */
export function describePlanning(planning: unknown): DescribedField[] {
  const data = asRecord(planning);
  const rows: DescribedField[] = [];
  if (typeof data.timeline === 'string') {
    const date =
      data.timeline === 'data' && typeof data.desiredDate === 'string'
        ? data.desiredDate.split('-').reverse().join('/')
        : undefined;
    rows.push({ label: 'Prazo desejado', value: date ?? optionLabel(TIMELINES, data.timeline) });
  }
  if (typeof data.budgetRange === 'string') {
    rows.push({
      label: 'Investimento previsto',
      value: optionLabel(BUDGET_RANGES, data.budgetRange),
    });
  }
  return rows;
}

/** Dias, períodos e forma de contato preferidos para a visita. */
export function describeVisit(visit: unknown): DescribedField[] {
  const data = asRecord(visit);
  const rows: DescribedField[] = [];
  const days = asStrings(data.days);
  const periods = asStrings(data.periods);
  if (days.length > 0) {
    rows.push({ label: 'Dias para visita', value: labels(VISIT_DAYS, days) });
  }
  if (periods.length > 0) {
    rows.push({ label: 'Períodos', value: labels(VISIT_PERIODS, periods) });
  }
  if (typeof data.contactPreference === 'string') {
    rows.push({
      label: 'Prefere contato por',
      value: optionLabel(CONTACT_PREFERENCES, data.contactPreference),
    });
  }
  return rows;
}
