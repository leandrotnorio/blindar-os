import { detectFileType, safeDisplayName } from './file-signature';

const bytes = (...values: number[]) => Buffer.from(values);

describe('detectFileType', () => {
  it('reconhece os formatos aceitos pelo conteúdo', () => {
    expect(detectFileType(bytes(0xff, 0xd8, 0xff, 0xe0))?.mimeType).toBe('image/jpeg');
    expect(detectFileType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))?.mimeType).toBe(
      'image/png',
    );
    expect(
      detectFileType(Buffer.from('RIFF\u0000\u0000\u0000\u0000WEBPVP8 ', 'latin1'))?.mimeType,
    ).toBe('image/webp');
    expect(
      detectFileType(Buffer.from('\u0000\u0000\u0000\u0018ftypheic', 'latin1'))?.mimeType,
    ).toBe('image/heic');
    expect(detectFileType(Buffer.from('%PDF-1.7\n', 'latin1'))?.mimeType).toBe('application/pdf');
  });

  it('recusa arquivos com outro conteúdo, mesmo com nome de imagem', () => {
    expect(detectFileType(Buffer.from('<script>alert(1)</script>'))).toBeNull();
    expect(detectFileType(Buffer.from('MZ\u0090\u0000', 'latin1'))).toBeNull();
    expect(detectFileType(Buffer.alloc(0))).toBeNull();
  });
});

describe('safeDisplayName', () => {
  it('remove caminhos e caracteres perigosos', () => {
    expect(safeDisplayName('../../etc/passwd', 'pdf')).toBe('passwd');
    expect(safeDisplayName('C:\\fotos\\sala "nova".jpg', 'jpg')).toBe('sala nova.jpg');
    expect(safeDisplayName('', 'png')).toBe('arquivo.png');
  });
});
