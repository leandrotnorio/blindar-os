'use client';

import { Field, describedBy, fieldClass } from '@/components/ui/field';
import { SimpleForm } from './simple-form';
import { profileSchema, supportSchema, type ProfileForm, type SupportForm } from './schemas';
import type { PortalProfile } from './types';

export function ProfileFormCard({
  profile,
  demo,
}: {
  profile: PortalProfile | null;
  demo: boolean;
}) {
  return (
    <SimpleForm<ProfileForm>
      schema={profileSchema}
      defaultValues={{
        name: profile?.name ?? '',
        phone: profile?.phone ?? '',
        isCompany: Boolean(profile?.company),
        legalName: profile?.company?.legalName ?? '',
        cnpj: profile?.company?.cnpj ?? '',
      }}
      endpoint="/portal/profile"
      method="PATCH"
      submitLabel="Salvar dados"
      successMessage="Dados atualizados."
      demo={demo}
    >
      {({ register, watch }, error) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome completo" htmlFor="name" error={error('name')} required>
              <input
                id="name"
                autoComplete="name"
                {...register('name')}
                aria-invalid={error('name') ? true : undefined}
                className={fieldClass}
              />
            </Field>
            <Field label="Telefone" htmlFor="phone" error={error('phone')} required>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                {...register('phone')}
                aria-invalid={error('phone') ? true : undefined}
                className={fieldClass}
              />
            </Field>
            <Field
              label="E-mail"
              htmlFor="email"
              hint="Para trocar o e-mail, fale com o atendimento."
              className="sm:col-span-2"
            >
              <input
                id="email"
                type="email"
                value={profile?.email ?? ''}
                disabled
                aria-describedby={describedBy('email', 'x')}
                className={fieldClass}
              />
            </Field>
          </div>

          <label className="flex cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" {...register('isCompany')} className="size-5 accent-azul" />
            Contrato em nome de empresa
          </label>

          {watch('isCompany') ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Razão social" htmlFor="legalName" error={error('legalName')} required>
                <input
                  id="legalName"
                  autoComplete="organization"
                  {...register('legalName')}
                  className={fieldClass}
                />
              </Field>
              <Field label="CNPJ" htmlFor="cnpj" error={error('cnpj')} required>
                <input id="cnpj" inputMode="numeric" {...register('cnpj')} className={fieldClass} />
              </Field>
            </div>
          ) : null}
        </>
      )}
    </SimpleForm>
  );
}

export function SupportFormCard({
  demo,
  initial,
}: {
  demo: boolean;
  initial?: Partial<SupportForm>;
}) {
  return (
    <SimpleForm<SupportForm>
      schema={supportSchema}
      defaultValues={{ quoteNumber: '', message: '', ...initial }}
      endpoint="/portal/support-requests"
      submitLabel="Enviar mensagem"
      successMessage="Mensagem enviada. Nossa equipe responde pelo e-mail cadastrado."
      demo={demo}
    >
      {({ register }, error) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Assunto" htmlFor="subject" error={error('subject')} required>
              <select
                id="subject"
                {...register('subject')}
                aria-invalid={error('subject') ? true : undefined}
                className={fieldClass}
              >
                <option value="">Selecione</option>
                <option value="orcamento">Dúvida sobre um orçamento</option>
                <option value="projeto">Andamento de um projeto</option>
                <option value="medicao">Agendar ou alterar medição</option>
                <option value="privacidade">Privacidade e meus dados (LGPD)</option>
                <option value="outro">Outro assunto</option>
              </select>
            </Field>
            <Field
              label="Número do orçamento (opcional)"
              htmlFor="quoteNumber"
              error={error('quoteNumber')}
            >
              <input
                id="quoteNumber"
                {...register('quoteNumber')}
                className={fieldClass}
                placeholder="Ex.: BV-2027-000123"
              />
            </Field>
          </div>
          <Field label="Mensagem" htmlFor="message" error={error('message')} required>
            <textarea
              id="message"
              rows={5}
              maxLength={2000}
              {...register('message')}
              aria-invalid={error('message') ? true : undefined}
              className={fieldClass}
            />
          </Field>
        </>
      )}
    </SimpleForm>
  );
}
