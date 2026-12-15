/**
 * Cliente do banco compartilhado. A API importa daqui, e não de @prisma/client
 * diretamente, para que todos usem o mesmo cliente gerado a partir deste schema.
 */
export * from '@prisma/client';
