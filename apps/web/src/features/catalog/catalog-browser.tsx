'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Info, Search, X } from 'lucide-react';
import { CATEGORIES, getModelInfo } from '@blindar/quote-rules';
import { cn } from '@/lib/cn';
import { ModelIllustration } from './model-illustration';

/** Tira acentos e caixa para a busca achar "porta pivotante" ao digitar "pivo". */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Catálogo de todos os modelos disponíveis, agrupados por categoria, com
 * desenho técnico, descrição e indicação. Escolher um modelo abre o formulário
 * já com ele selecionado.
 */
export function CatalogBrowser() {
  const [query, setQuery] = useState('');
  const term = normalize(query.trim());

  const sections = useMemo(
    () =>
      CATEGORIES.map((category) => ({
        category,
        models: category.types
          .map((type) => ({ type, info: getModelInfo(category.id, type.value) }))
          .filter(
            ({ type, info }) =>
              !term ||
              normalize(
                `${category.name} ${type.label} ${info?.description ?? ''} ${info?.indicatedFor ?? ''}`,
              ).includes(term),
          ),
      })).filter((section) => section.models.length > 0),
    [term],
  );

  const total = sections.reduce((sum, section) => sum + section.models.length, 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="sticky top-16 z-20 -mx-4 flex flex-col gap-3 bg-mineral/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-[72px]">
        <label className="relative block">
          <span className="sr-only">Buscar modelo</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar: box de correr, espelho bisotado, sacada…"
            className="block min-h-12 w-full rounded-card border border-line bg-surface py-3 pl-10 pr-10 text-base text-ink placeholder:text-ink-muted/70 focus:border-azul focus:outline-none focus:ring-3 focus:ring-azul/15"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpar busca"
              className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center text-ink-muted hover:text-ink"
            >
              <X aria-hidden className="size-4" />
            </button>
          ) : null}
        </label>

        {!term ? (
          <nav aria-label="Categorias" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ul className="flex w-max gap-2">
              {CATEGORIES.map((category) => (
                <li key={category.id}>
                  <a
                    href={`#${category.id}`}
                    className="flex min-h-9 items-center rounded-full border border-line bg-surface px-3.5 text-sm text-ink-muted transition-colors hover:border-grafite hover:text-ink"
                  >
                    {category.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : (
          <p className="text-sm text-ink-muted" role="status">
            {total === 0
              ? 'Nenhum modelo encontrado.'
              : `${total} ${total === 1 ? 'modelo encontrado' : 'modelos encontrados'}`}
          </p>
        )}
      </div>

      {total === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-card border border-line-soft bg-surface p-6">
          <p className="font-display text-2xl">Não achou o que procura?</p>
          <p className="text-sm text-ink-muted">
            Escolha "Vidro especial" ou "Box especial" e descreva o projeto, ou fale com nosso
            atendimento.
          </p>
          <Link
            href="/portal/atendimento"
            className="text-sm font-semibold text-azul hover:underline"
          >
            Falar com o atendimento
          </Link>
        </div>
      ) : null}

      {sections.map(({ category, models }) => (
        <section
          key={category.id}
          id={category.id}
          aria-labelledby={`titulo-${category.id}`}
          className="flex scroll-mt-44 flex-col gap-4"
        >
          <div className="flex flex-col gap-1">
            <h2 id={`titulo-${category.id}`} className="font-display text-3xl font-medium">
              {category.name}
            </h2>
            <p className="text-sm text-ink-muted">{category.description}</p>
            {category.technicalNote ? (
              <p className="mt-1 flex items-start gap-2 text-xs text-azul">
                <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                {category.technicalNote}
              </p>
            ) : null}
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {models.map(({ type, info }) => (
              <li key={type.value}>
                <Link
                  href={`/portal/solicitar/${category.id}?modelo=${type.value}`}
                  className={cn(
                    'group flex h-full flex-col overflow-hidden rounded-card border border-line-soft bg-surface transition-[transform,box-shadow,border-color] duration-500',
                    'hover:-translate-y-1 hover:border-prata hover:shadow-[0_28px_50px_-30px_rgba(23,26,29,0.45)]',
                  )}
                >
                  <ModelIllustration
                    category={category.id}
                    type={type.value}
                    className="aspect-[4/3] w-full"
                  />
                  <div className="flex flex-1 flex-col gap-2 border-t border-line-soft p-4">
                    <h3 className="font-display text-xl font-medium leading-tight">{type.label}</h3>
                    {info ? (
                      <>
                        <p className="text-sm text-ink-muted">{info.description}</p>
                        <p className="text-xs text-carvao">
                          <span className="font-semibold">Indicado para: </span>
                          {info.indicatedFor}
                        </p>
                      </>
                    ) : null}
                    <span className="mt-auto flex items-center gap-2 pt-2 text-xs font-semibold uppercase tracking-[0.16em] text-azul">
                      Escolher este modelo
                      <ArrowRight
                        aria-hidden
                        className="size-3.5 transition-transform group-hover:translate-x-1"
                      />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
