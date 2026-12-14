import { Check } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { formatDate } from './format';
import type { PortalProject } from './types';

export function ProjectCard({ project }: { project: PortalProject }) {
  const doneCount = project.stages.filter((stage) => stage.done).length;
  const current = project.stages.find((stage) => !stage.done);

  return (
    <Card as="article" className="flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <span className="text-xs text-ink-muted">Orçamento {project.quoteNumber}</span>
        <h3 className="font-display text-2xl font-medium leading-tight">{project.title}</h3>
        <p className="text-sm text-ink-muted">{project.address}</p>
      </div>

      <div
        className="h-1 w-full overflow-hidden rounded-full bg-mineral"
        role="progressbar"
        aria-label="Andamento do projeto"
        aria-valuemin={0}
        aria-valuemax={project.stages.length}
        aria-valuenow={doneCount}
      >
        <div
          className="h-full bg-azul transition-[width] duration-700"
          style={{ width: `${(doneCount / project.stages.length) * 100}%` }}
        />
      </div>

      <ol className="flex flex-col gap-3">
        {project.stages.map((stage) => {
          const isCurrent = stage === current;
          return (
            <li key={stage.label} className="flex items-center gap-3 text-sm">
              <span
                className={cn(
                  'flex size-6 shrink-0 items-center justify-center rounded-full border',
                  stage.done && 'border-azul bg-azul text-white',
                  isCurrent && 'border-champagne bg-champagne/20',
                  !stage.done && !isCurrent && 'border-line',
                )}
              >
                {stage.done ? <Check aria-hidden className="size-3.5" /> : null}
              </span>
              <span
                className={cn(
                  'flex-1',
                  stage.done || isCurrent ? 'text-ink' : 'text-ink-muted',
                  isCurrent && 'font-semibold',
                )}
              >
                {stage.label}
                {isCurrent ? <span className="sr-only"> (etapa atual)</span> : null}
              </span>
              {stage.at ? (
                <span className="text-xs text-ink-muted">{formatDate(stage.at)}</span>
              ) : null}
            </li>
          );
        })}
      </ol>

      {project.nextStep ? (
        <p className="border-t border-line-soft pt-4 text-sm text-ink-muted">
          <span className="font-semibold text-ink">Próximo passo: </span>
          {project.nextStep}
        </p>
      ) : null}
    </Card>
  );
}
