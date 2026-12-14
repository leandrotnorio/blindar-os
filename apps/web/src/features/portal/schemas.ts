import { z } from 'zod';
import { PASSWORD_POLICY } from '@blindar/contracts';

const phone = z
  .string()
  .trim()
  .regex(/^\(?\d{2}\)?\s?9?\d{4}-?\d{4}$/, 'Use o formato (11) 90000-0000.');

export const profileSchema = z
  .object({
    name: z.string().trim().min(3, 'Informe seu nome completo.').max(120),
    phone,
    isCompany: z.boolean(),
    legalName: z.string().trim().max(160),
    cnpj: z.string().trim().max(18),
  })
  .superRefine((data, ctx) => {
    if (!data.isCompany) {
      return;
    }
    if (data.legalName.length < 3) {
      ctx.addIssue({ code: 'custom', path: ['legalName'], message: 'Informe a razão social.' });
    }
    if (data.cnpj.replace(/\D/g, '').length !== 14) {
      ctx.addIssue({ code: 'custom', path: ['cnpj'], message: 'CNPJ deve ter 14 números.' });
    }
  });
export type ProfileForm = z.infer<typeof profileSchema>;

export const supportSchema = z.object({
  subject: z.enum(['orcamento', 'projeto', 'medicao', 'privacidade', 'outro'], {
    errorMap: () => ({ message: 'Escolha o assunto.' }),
  }),
  quoteNumber: z.string().trim().max(30),
  message: z.string().trim().min(10, 'Conte um pouco mais (mínimo de 10 caracteres).').max(2000),
});
export type SupportForm = z.infer<typeof supportSchema>;

const password = z
  .string()
  .min(PASSWORD_POLICY.minLength, `Use pelo menos ${PASSWORD_POLICY.minLength} caracteres.`)
  .max(PASSWORD_POLICY.maxLength, `Use no máximo ${PASSWORD_POLICY.maxLength} caracteres.`);

export const loginSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
  password: z.string().min(1, 'Informe sua senha.'),
});
export type LoginForm = z.infer<typeof loginSchema>;

export const signupSchema = z
  .object({
    name: z.string().trim().min(3, 'Informe seu nome completo.').max(120),
    email: z.string().trim().email('Informe um e-mail válido.'),
    phone,
    password,
    confirmPassword: z.string(),
    acceptPrivacy: z.literal(true, {
      errorMap: () => ({ message: 'É preciso aceitar a política de privacidade.' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não conferem.',
  });
export type SignupForm = z.infer<typeof signupSchema>;

export const recoverSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
});
export type RecoverForm = z.infer<typeof recoverSchema>;

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20),
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não conferem.',
  });
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;
