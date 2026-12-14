'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useFieldArray, useForm, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, CheckCircle2, Info, Plus, Ruler, Trash2 } from 'lucide-react';
import {
  ENVIRONMENTS,
  MEASUREMENT_UNITS,
  TECHNICAL_GUIDANCE,
  TECHNICAL_GUIDANCE_LABEL,
  buildQuoteRequestSchema,
  getCategory,
  optionLabel,
  type CategoryDef,
  type CategoryId,
  type QuoteRequestData,
  type QuoteRequestInput,
} from '@blindar/quote-rules';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, Notice } from '@/components/ui/card';
import { Field, describedBy, fieldClass } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { send } from '@/features/portal/api-client';
import { AttachmentsField } from './attachments-field';

type Path = FieldPath<QuoteRequestInput>;

const STEPS = ['Projeto', 'Medidas', 'Local e fotos', 'Revisão'] as const;

/** Prefixos de campo que pertencem a cada etapa, para validar uma etapa por vez. */
const STEP_PATHS: readonly (readonly string[])[] = [
  ['type', 'environment', 'details'],
  ['unit', 'needsOnSiteMeasurement', 'items'],
  ['address', 'notes'],
];

/** Valores válidos usados só para conferir uma etapa antes das seguintes estarem preenchidas. Nunca são enviados. */
const PLACEHOLDER_ADDRESS = {
  cep: '00000-000',
  street: 'Rua',
  number: '1',
  district: 'Bairro',
  city: 'Cidade',
  state: 'SP',
};

const decimal = (value: unknown) =>
  typeof value === 'string' ? value.replace(',', '.').trim() : value;

function defaultValues(category: CategoryDef): QuoteRequestInput {
  const details: Record<string, string | boolean> = {};
  for (const field of category.fields) {
    details[field.id] = field.kind === 'boolean' ? false : '';
  }
  return {
    category: category.id,
    type: '',
    environment: '',
    details,
    unit: 'cm',
    needsOnSiteMeasurement: false,
    items: [{ quantity: 1, width: '', height: '', description: '' }],
    address: { cep: '', street: '', number: '', complement: '', district: '', city: '', state: '' },
    notes: '',
  };
}

function errorAt(errors: unknown, path: string): string | undefined {
  let node: unknown = errors;
  for (const key of path.split('.')) {
    if (node === null || typeof node !== 'object') {
      return undefined;
    }
    node = (node as Record<string, unknown>)[key];
  }
  const message = (node as { message?: unknown } | undefined)?.message;
  return typeof message === 'string' ? message : undefined;
}

export function RequestWizard({ categoryId, demo }: { categoryId: CategoryId; demo: boolean }) {
  const category = getCategory(categoryId);
  if (!category) {
    throw new Error(`Categoria desconhecida: ${categoryId}`);
  }
  return <Wizard category={category} demo={demo} />;
}

function Wizard({ category, demo }: { category: CategoryDef; demo: boolean }) {
  const schema = useMemo(() => buildQuoteRequestSchema(category), [category]);
  const form = useForm<QuoteRequestInput, unknown, QuoteRequestData>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues(category),
    mode: 'onTouched',
  });
  const { register, control, watch, setError, clearErrors, getValues, handleSubmit, formState } =
    form;
  const items = useFieldArray({ control, name: 'items' });

  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string>();
  const [done, setDone] = useState<{ protocol?: string; demo: boolean }>();

  const errors = formState.errors;
  const err = (path: string) => errorAt(errors, path);
  const needsOnSite = watch('needsOnSiteMeasurement');
  const unit = watch('unit');
  const onSiteAlways = category.measurement.requiresOnSiteMeasurement;

  function checkStep(index: number): boolean {
    const values = getValues();
    const probe: QuoteRequestInput = {
      ...values,
      ...(index < 1 ? { items: [{ quantity: 1 }], needsOnSiteMeasurement: true } : {}),
      ...(index < 2 ? { address: PLACEHOLDER_ADDRESS, notes: '' } : {}),
    };
    const result = schema.safeParse(probe);
    const prefixes = STEP_PATHS[index] ?? [];
    for (const prefix of prefixes) {
      clearErrors(prefix as Path);
    }
    if (result.success) {
      return true;
    }
    let valid = true;
    for (const issue of result.error.issues) {
      const path = issue.path.join('.');
      if (prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}.`))) {
        setError(path as Path, { type: 'manual', message: issue.message });
        valid = false;
      }
    }
    return valid;
  }

  function next() {
    if (checkStep(step)) {
      setStep((current) => Math.min(current + 1, STEPS.length - 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function back() {
    setStep((current) => Math.max(current - 1, 0));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit(data: QuoteRequestData) {
    setSendError(undefined);
    if (demo) {
      setDone({ demo: true });
      return;
    }
    setSending(true);
    const body = new FormData();
    body.append('data', JSON.stringify(data));
    files.forEach((file) => body.append('files', file));
    const response = await send<{ number?: string }>('/portal/quote-requests', body);
    setSending(false);
    if (response.ok) {
      setDone({ protocol: response.data?.number, demo: false });
    } else {
      setSendError(response.message);
    }
  }

  if (done) {
    return (
      <Card className="flex flex-col items-center gap-4 px-6 py-12 text-center">
        <CheckCircle2 aria-hidden className="size-12 text-success" />
        <h2 className="font-display text-3xl font-medium">
          {done.demo ? 'Solicitação validada' : 'Solicitação enviada'}
        </h2>
        <p className="max-w-md text-sm text-ink-muted">
          {done.demo
            ? 'Modo de demonstração: o formulário está correto, mas nada foi enviado.'
            : `Recebemos seu pedido${done.protocol ? ` (protocolo ${done.protocol})` : ''}. Nossa equipe vai analisar e avisar você por e-mail. As medidas informadas serão conferidas antes da fabricação.`}
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/portal/orcamentos">Ver meus orçamentos</ButtonLink>
          <ButtonLink href="/portal" variant="secondary">
            Voltar ao início
          </ButtonLink>
        </div>
      </Card>
    );
  }

  const values = getValues();

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-6">
      {/* Etapas */}
      <ol className="grid grid-cols-4 gap-2" aria-label="Etapas da solicitação">
        {STEPS.map((label, index) => (
          <li
            key={label}
            className="flex flex-col gap-2"
            aria-current={index === step ? 'step' : undefined}
          >
            <span className={cn('h-1 rounded-full', index <= step ? 'bg-azul' : 'bg-line')} />
            <span
              className={cn(
                'text-[11px] font-semibold uppercase tracking-[0.12em]',
                index === step ? 'text-ink' : 'text-ink-muted',
              )}
            >
              <span className="sm:hidden">{index === step ? label : index + 1}</span>
              <span className="hidden sm:inline">{label}</span>
            </span>
          </li>
        ))}
      </ol>

      {/* 1. Projeto */}
      {step === 0 ? (
        <div className="flex flex-col gap-6">
          {category.technicalNote ? <Notice tone="info">{category.technicalNote}</Notice> : null}

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 text-sm font-medium text-ink">
              {category.typeLabel}{' '}
              <span className="text-danger" aria-hidden>
                *
              </span>
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {category.types.map((type) => (
                <label
                  key={type.value}
                  className="flex min-h-14 cursor-pointer items-center gap-3 rounded-card border border-line bg-surface px-4 text-sm transition-colors has-[:checked]:border-azul has-[:checked]:bg-brand-50"
                >
                  <input
                    type="radio"
                    value={type.value}
                    {...register('type')}
                    className="size-4 accent-azul"
                  />
                  {type.label}
                </label>
              ))}
            </div>
            {err('type') ? (
              <p role="alert" className="text-xs font-medium text-danger">
                {err('type')}
              </p>
            ) : null}
          </fieldset>

          <Field label="Tipo de ambiente" htmlFor="environment" error={err('environment')} required>
            <select
              id="environment"
              {...register('environment')}
              aria-invalid={err('environment') ? true : undefined}
              className={fieldClass}
            >
              <option value="">Selecione</option>
              {ENVIRONMENTS.map((environment) => (
                <option key={environment.value} value={environment.value}>
                  {environment.label}
                </option>
              ))}
            </select>
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            {category.fields.map((field) => {
              const id = `details-${field.id}`;
              const path = `details.${field.id}` as Path;
              const error = err(path);
              if (field.kind === 'boolean') {
                return (
                  <label
                    key={field.id}
                    className="flex cursor-pointer items-start gap-3 text-sm sm:col-span-2"
                  >
                    <input
                      type="checkbox"
                      {...register(path)}
                      className="mt-0.5 size-5 shrink-0 accent-azul"
                    />
                    <span>
                      {field.label}
                      {field.help ? (
                        <span className="block text-xs text-ink-muted">{field.help}</span>
                      ) : null}
                    </span>
                  </label>
                );
              }
              if (field.kind === 'number') {
                return (
                  <Field
                    key={field.id}
                    label={field.label}
                    htmlFor={id}
                    error={error}
                    hint={field.help}
                    required={field.required}
                  >
                    <input
                      id={id}
                      type="number"
                      inputMode="numeric"
                      min={field.min}
                      max={field.max}
                      {...register(path)}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={describedBy(id, field.help, error)}
                      className={fieldClass}
                    />
                  </Field>
                );
              }
              return (
                <Field
                  key={field.id}
                  label={field.label}
                  htmlFor={id}
                  error={error}
                  hint={field.help}
                  required={field.required}
                >
                  <select
                    id={id}
                    {...register(path)}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy(id, field.help, error)}
                    className={fieldClass}
                  >
                    <option value="">Selecione</option>
                    {field.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                    {field.allowGuidance ? (
                      <option value={TECHNICAL_GUIDANCE}>{TECHNICAL_GUIDANCE_LABEL}</option>
                    ) : null}
                  </select>
                </Field>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* 2. Medidas */}
      {step === 1 ? (
        <div className="flex flex-col gap-6">
          <Notice tone="info" title="Medidas preliminares">
            As medidas que você informar servem para a primeira análise. Antes da fabricação, nossa
            equipe confere tudo tecnicamente
            {onSiteAlways ? ', sempre com medição no local para esta categoria' : ''}.
          </Notice>

          {!onSiteAlways ? (
            <label className="flex cursor-pointer items-start gap-3 rounded-card border border-line bg-surface p-4 text-sm has-[:checked]:border-azul has-[:checked]:bg-brand-50">
              <input
                type="checkbox"
                {...register('needsOnSiteMeasurement')}
                className="mt-0.5 size-5 shrink-0 accent-azul"
              />
              <span>
                <span className="font-medium">Não tenho as medidas</span>
                <span className="block text-xs text-ink-muted">
                  Agendaremos uma medição técnica no local.
                </span>
              </span>
            </label>
          ) : null}

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">Unidade das medidas</legend>
            <div className="inline-flex w-fit rounded-card border border-line bg-surface p-1">
              {MEASUREMENT_UNITS.map((option) => (
                <label
                  key={option}
                  className="flex min-h-10 min-w-14 cursor-pointer items-center justify-center rounded-card px-3 text-sm text-ink-muted has-[:checked]:bg-grafite has-[:checked]:text-mineral"
                >
                  <input type="radio" value={option} {...register('unit')} className="sr-only" />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-4">
            {items.fields.map((item, index) => {
              const optionalMeasures = onSiteAlways || needsOnSite;
              return (
                <Card key={item.id} className="flex flex-col gap-4 p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <Ruler aria-hidden className="size-4 text-azul" /> Peça {index + 1}
                    </span>
                    {items.fields.length > 1 ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => items.remove(index)}
                        aria-label={`Remover peça ${index + 1}`}
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </Button>
                    ) : null}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Field
                      label="Qtd."
                      htmlFor={`qtd-${index}`}
                      error={err(`items.${index}.quantity`)}
                      required
                    >
                      <input
                        id={`qtd-${index}`}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        {...register(`items.${index}.quantity`)}
                        className={fieldClass}
                      />
                    </Field>
                    <Field
                      label={`${category.measurement.widthLabel} (${unit})`}
                      htmlFor={`larg-${index}`}
                      error={err(`items.${index}.width`)}
                      required={!optionalMeasures}
                    >
                      <input
                        id={`larg-${index}`}
                        inputMode="decimal"
                        {...register(`items.${index}.width`, { setValueAs: decimal })}
                        aria-invalid={err(`items.${index}.width`) ? true : undefined}
                        className={fieldClass}
                      />
                    </Field>
                    <Field
                      label={`${category.measurement.heightLabel} (${unit})`}
                      htmlFor={`alt-${index}`}
                      error={err(`items.${index}.height`)}
                      required={!optionalMeasures}
                    >
                      <input
                        id={`alt-${index}`}
                        inputMode="decimal"
                        {...register(`items.${index}.height`, { setValueAs: decimal })}
                        aria-invalid={err(`items.${index}.height`) ? true : undefined}
                        className={fieldClass}
                      />
                    </Field>
                  </div>
                  <Field
                    label="Identificação (opcional)"
                    htmlFor={`desc-${index}`}
                    hint="Ex.: banheiro da suíte, janela da sala."
                  >
                    <input
                      id={`desc-${index}`}
                      maxLength={120}
                      {...register(`items.${index}.description`)}
                      className={fieldClass}
                    />
                  </Field>
                </Card>
              );
            })}
            {items.fields.length < 20 ? (
              <Button
                variant="secondary"
                onClick={() =>
                  items.append({ quantity: 1, width: '', height: '', description: '' })
                }
              >
                <Plus aria-hidden className="size-4" /> Adicionar outra peça
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* 3. Local e fotos */}
      {step === 2 ? (
        <div className="flex flex-col gap-6">
          <fieldset className="grid gap-4 sm:grid-cols-6">
            <legend className="mb-1 font-display text-2xl font-medium sm:col-span-6">
              Endereço da instalação
            </legend>
            <Field
              label="CEP"
              htmlFor="cep"
              error={err('address.cep')}
              required
              className="sm:col-span-2"
            >
              <input
                id="cep"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={9}
                {...register('address.cep')}
                className={fieldClass}
              />
            </Field>
            <Field
              label="Rua"
              htmlFor="street"
              error={err('address.street')}
              required
              className="sm:col-span-4"
            >
              <input
                id="street"
                autoComplete="address-line1"
                {...register('address.street')}
                className={fieldClass}
              />
            </Field>
            <Field
              label="Número"
              htmlFor="number"
              error={err('address.number')}
              required
              className="sm:col-span-2"
            >
              <input id="number" {...register('address.number')} className={fieldClass} />
            </Field>
            <Field
              label="Complemento"
              htmlFor="complement"
              error={err('address.complement')}
              className="sm:col-span-4"
            >
              <input
                id="complement"
                autoComplete="address-line2"
                {...register('address.complement')}
                className={fieldClass}
              />
            </Field>
            <Field
              label="Bairro"
              htmlFor="district"
              error={err('address.district')}
              required
              className="sm:col-span-3"
            >
              <input id="district" {...register('address.district')} className={fieldClass} />
            </Field>
            <Field
              label="Cidade"
              htmlFor="city"
              error={err('address.city')}
              required
              className="sm:col-span-2"
            >
              <input
                id="city"
                autoComplete="address-level2"
                {...register('address.city')}
                className={fieldClass}
              />
            </Field>
            <Field
              label="UF"
              htmlFor="state"
              error={err('address.state')}
              required
              className="sm:col-span-1"
            >
              <input
                id="state"
                autoComplete="address-level1"
                maxLength={2}
                {...register('address.state')}
                className={cn(fieldClass, 'uppercase')}
              />
            </Field>
          </fieldset>

          <div className="flex flex-col gap-2">
            <h2 className="font-display text-2xl font-medium">Fotos e documentos</h2>
            <p className="text-sm text-ink-muted">
              Fotos do local ajudam nossa equipe a entender a obra antes da visita.
            </p>
            <AttachmentsField files={files} onChange={setFiles} />
          </div>

          <Field
            label="Observações"
            htmlFor="notes"
            error={err('notes')}
            hint="Conte detalhes da obra, prazos ou dúvidas. Se escolheu orientação técnica, explique o que você imagina."
          >
            <textarea
              id="notes"
              rows={4}
              maxLength={2000}
              {...register('notes')}
              className={fieldClass}
            />
          </Field>
        </div>
      ) : null}

      {/* 4. Revisão */}
      {step === 3 ? (
        <div className="flex flex-col gap-4">
          <Card className="divide-y divide-line-soft">
            <ReviewRow label="Categoria" value={category.name} />
            <ReviewRow
              label={category.typeLabel}
              value={optionLabel(category.types, values.type)}
            />
            <ReviewRow label="Ambiente" value={optionLabel(ENVIRONMENTS, values.environment)} />
            {category.fields.map((field) => {
              const value = values.details?.[field.id];
              const shown =
                field.kind === 'boolean'
                  ? value
                    ? 'Sim'
                    : 'Não'
                  : field.kind === 'select'
                    ? optionLabel(field.options, typeof value === 'string' ? value : undefined)
                    : String(value ?? '—');
              return <ReviewRow key={field.id} label={field.label} value={shown} />;
            })}
            <ReviewRow
              label="Peças"
              value={values.items
                .map((item, index) => {
                  const measures =
                    item.width && item.height
                      ? `${String(item.width)} × ${String(item.height)} ${values.unit}`
                      : 'medidas na visita técnica';
                  return `${index + 1}. ${String(item.quantity)} un. — ${measures}${item.description ? ` (${item.description})` : ''}`;
                })
                .join('\n')}
            />
            <ReviewRow
              label="Endereço"
              value={`${values.address.street}, ${values.address.number}${values.address.complement ? ` — ${values.address.complement}` : ''}\n${values.address.district}, ${values.address.city}/${values.address.state.toUpperCase()} · ${values.address.cep}`}
            />
            <ReviewRow
              label="Anexos"
              value={files.length > 0 ? `${files.length} arquivo(s)` : 'Nenhum'}
            />
            {values.notes ? <ReviewRow label="Observações" value={values.notes} /> : null}
          </Card>

          <p className="flex items-start gap-2 text-xs text-ink-muted">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            Ao enviar, você autoriza a Blindar Vidros a usar estes dados para preparar seu
            orçamento, conforme nossa{' '}
            <Link href="/privacidade" className="underline">
              política de privacidade
            </Link>
            .
          </p>

          {sendError ? <Notice tone="danger">{sendError}</Notice> : null}
        </div>
      ) : null}

      {/* Navegação */}
      <div className="flex flex-col-reverse gap-3 border-t border-line-soft pt-6 sm:flex-row sm:justify-between">
        {step > 0 ? (
          <Button variant="ghost" onClick={back}>
            <ArrowLeft aria-hidden className="size-4" /> Voltar
          </Button>
        ) : (
          <span />
        )}
        {step < STEPS.length - 1 ? (
          <Button onClick={next}>
            Continuar <ArrowRight aria-hidden className="size-4" />
          </Button>
        ) : (
          <Button type="submit" disabled={sending}>
            {sending ? 'Enviando…' : 'Enviar solicitação'}
          </Button>
        )}
      </div>
    </form>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:gap-6">
      <span className="w-44 shrink-0 text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
        {label}
      </span>
      <span className="whitespace-pre-line text-sm text-ink">{value}</span>
    </div>
  );
}
