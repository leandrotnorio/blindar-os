/**
 * Descobre o tipo real do arquivo pelos primeiros bytes ("assinatura"), sem
 * confiar no nome nem no tipo informado pelo navegador. Um arquivo .png que na
 * verdade é um script, por exemplo, é recusado.
 */

export interface DetectedType {
  mimeType: string;
  extension: string;
}

const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1']);

const startsWith = (buffer: Buffer, bytes: number[], offset = 0) =>
  buffer.length >= offset + bytes.length &&
  bytes.every((byte, index) => buffer[offset + index] === byte);

const ascii = (buffer: Buffer, start: number, end: number) =>
  buffer.subarray(start, end).toString('latin1');

export function detectFileType(buffer: Buffer): DetectedType | null {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) {
    return { mimeType: 'image/jpeg', extension: 'jpg' };
  }
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mimeType: 'image/png', extension: 'png' };
  }
  if (buffer.length >= 12 && ascii(buffer, 0, 4) === 'RIFF' && ascii(buffer, 8, 12) === 'WEBP') {
    return { mimeType: 'image/webp', extension: 'webp' };
  }
  if (
    buffer.length >= 12 &&
    ascii(buffer, 4, 8) === 'ftyp' &&
    HEIF_BRANDS.has(ascii(buffer, 8, 12))
  ) {
    return { mimeType: 'image/heic', extension: 'heic' };
  }
  if (ascii(buffer, 0, 5) === '%PDF-') {
    return { mimeType: 'application/pdf', extension: 'pdf' };
  }
  return null;
}

const FORBIDDEN_NAME_CHARS = '"<>|*?:';

/** Nome original só para exibição: sem caminhos, sem caracteres de controle, tamanho limitado. */
export function safeDisplayName(name: string, fallbackExtension: string): string {
  const lastPart = name.split(/[\\/]/).pop() ?? '';
  const base = [...lastPart]
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code >= 32 && code !== 127 && !FORBIDDEN_NAME_CHARS.includes(char);
    })
    .join('')
    .trim()
    .slice(0, 150);
  return base.length > 0 ? base : `arquivo.${fallbackExtension}`;
}
