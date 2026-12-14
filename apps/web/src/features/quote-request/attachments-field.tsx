'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { Camera, FileText, X } from 'lucide-react';
import { ATTACHMENT_RULES } from '@blindar/quote-rules';

const MAX_MB = ATTACHMENT_RULES.maxBytes / (1024 * 1024);

function isAccepted(file: File): boolean {
  const name = file.name.toLowerCase();
  return (
    (ATTACHMENT_RULES.acceptedTypes as readonly string[]).includes(file.type) ||
    ATTACHMENT_RULES.acceptedExtensions.some((extension) => name.endsWith(extension))
  );
}

/**
 * Fotos e documentos da obra. A checagem aqui só avisa o cliente na hora;
 * a API valida de novo tipo real, tamanho e quantidade antes de guardar.
 */
export function AttachmentsField({
  files,
  onChange,
}: {
  files: File[];
  onChange: (files: File[]) => void;
}) {
  const inputId = useId();
  const [error, setError] = useState<string>();

  const previews = useMemo(
    () => files.map((file) => (file.type.startsWith('image/') ? URL.createObjectURL(file) : null)),
    [files],
  );
  useEffect(() => () => previews.forEach((url) => url && URL.revokeObjectURL(url)), [previews]);

  function add(list: FileList | null) {
    if (!list) {
      return;
    }
    const incoming = Array.from(list);
    const rejected = incoming.filter(
      (file) => !isAccepted(file) || file.size > ATTACHMENT_RULES.maxBytes,
    );
    const accepted = incoming.filter((file) => !rejected.includes(file));
    const next = [...files, ...accepted].slice(0, ATTACHMENT_RULES.maxFiles);

    if (rejected.length > 0) {
      setError(
        `Alguns arquivos não foram adicionados. Use fotos (JPG, PNG, WEBP, HEIC) ou PDF de até ${MAX_MB} MB.`,
      );
    } else if (files.length + accepted.length > ATTACHMENT_RULES.maxFiles) {
      setError(`Você pode enviar até ${ATTACHMENT_RULES.maxFiles} arquivos.`);
    } else {
      setError(undefined);
    }
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-3">
      <label
        htmlFor={inputId}
        className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed border-prata bg-surface px-4 py-6 text-center transition-colors hover:border-azul focus-within:border-azul"
      >
        <Camera aria-hidden className="size-6 text-azul" />
        <span className="text-sm font-medium text-ink">Adicionar fotos ou documentos</span>
        <span className="text-xs text-ink-muted">
          Fotos do local, desenhos ou projetos. Até {ATTACHMENT_RULES.maxFiles} arquivos de {MAX_MB}{' '}
          MB.
        </span>
        <input
          id={inputId}
          type="file"
          multiple
          accept={[...ATTACHMENT_RULES.acceptedTypes, ...ATTACHMENT_RULES.acceptedExtensions].join(
            ',',
          )}
          className="sr-only"
          onChange={(event) => {
            add(event.target.files);
            event.target.value = '';
          }}
        />
      </label>

      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}

      {files.length > 0 ? (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {files.map((file, index) => {
            const preview = previews[index];
            return (
              <li
                key={`${file.name}-${file.size}-${index}`}
                className="relative aspect-square overflow-hidden rounded-card border border-line-soft bg-mineral"
              >
                {preview ? (
                  // Pré-visualização local (blob:): não passa pelo otimizador de imagens do Next
                  <img src={preview} alt={file.name} className="size-full object-cover" />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center gap-1 p-2 text-center">
                    <FileText aria-hidden className="size-6 text-azul" />
                    <span className="line-clamp-2 break-all text-[10px] text-ink-muted">
                      {file.name}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onChange(files.filter((_, position) => position !== index))}
                  aria-label={`Remover ${file.name}`}
                  className="absolute right-1 top-1 flex size-8 items-center justify-center rounded-full bg-grafite/80 text-white"
                >
                  <X aria-hidden className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
