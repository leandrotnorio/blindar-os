import type { Metadata } from 'next';
import { FolderKanban } from 'lucide-react';
import { EmptyState, PageHeader } from '@/components/ui/card';
import { DataSourceNotice } from '@/features/portal/demo-banner';
import { loadProjects } from '@/features/portal/portal-data';
import { ProjectCard } from '@/features/portal/project-card';

export const metadata: Metadata = { title: 'Projetos' };

export default async function ProjectsPage() {
  const projects = await loadProjects();
  return (
    <div className="flex flex-col gap-8">
      <DataSourceNotice source={projects.source} />
      <PageHeader
        eyebrow="Projetos"
        title="Acompanhe sua obra"
        description="Da aprovação à instalação, cada etapa aparece aqui assim que nossa equipe atualiza."
      />
      {projects.data.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {projects.data.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<FolderKanban aria-hidden className="size-5" />}
          title="Nenhum projeto em andamento"
          text="Quando você aprovar uma proposta, o projeto aparece aqui com todas as etapas."
        />
      )}
    </div>
  );
}
