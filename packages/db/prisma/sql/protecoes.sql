-- Proteções no próprio banco, além das regras da API.
-- Aplicar como migration separada, depois da migration inicial:
--   pnpm --filter @blindar/db exec prisma migrate dev --create-only --name protecoes
--   (cole este conteúdo no migration.sql gerado e rode: pnpm --filter @blindar/db migrate:dev)

-- 1. Versões de orçamento emitidas não podem ser alteradas.
--    Só é permitido marcá-las como SUBSTITUIDA quando surge uma versão nova.
CREATE OR REPLACE FUNCTION bloquear_alteracao_versao_emitida() RETURNS trigger AS $$
BEGIN
  IF OLD."state" = 'EMITIDA' THEN
    IF NEW."state" = 'SUBSTITUIDA'
       AND (to_jsonb(NEW) - 'state') = (to_jsonb(OLD) - 'state') THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Versão de orçamento emitida não pode ser alterada (id %)', OLD."id";
  END IF;
  IF OLD."state" = 'SUBSTITUIDA' THEN
    RAISE EXCEPTION 'Versão de orçamento substituída não pode ser alterada (id %)', OLD."id";
  END IF;
  -- Rascunho: alteração e exclusão liberadas (em DELETE, NEW é nulo)
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER versao_emitida_imutavel
  BEFORE UPDATE OR DELETE ON "QuoteVersion"
  FOR EACH ROW EXECUTE FUNCTION bloquear_alteracao_versao_emitida();

-- Itens e linhas de custo de uma versão emitida também ficam congelados.
CREATE OR REPLACE FUNCTION bloquear_item_de_versao_emitida() RETURNS trigger AS $$
DECLARE
  estado "VersionState";
BEGIN
  SELECT v."state" INTO estado
    FROM "QuoteVersion" v
   WHERE v."id" = COALESCE(OLD."quoteVersionId", NEW."quoteVersionId");
  IF estado <> 'RASCUNHO' THEN
    RAISE EXCEPTION 'Itens de versão emitida não podem ser alterados';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER itens_versao_emitida_imutaveis
  BEFORE INSERT OR UPDATE OR DELETE ON "QuoteItem"
  FOR EACH ROW EXECUTE FUNCTION bloquear_item_de_versao_emitida();

-- 2. Auditoria e históricos de preço só recebem inserções.
CREATE OR REPLACE FUNCTION somente_insercao() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'A tabela % só aceita inserções', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auditoria_somente_insercao
  BEFORE UPDATE OR DELETE ON "AuditLog"
  FOR EACH ROW EXECUTE FUNCTION somente_insercao();

CREATE TRIGGER historico_status_somente_insercao
  BEFORE UPDATE OR DELETE ON "QuoteStatusHistory"
  FOR EACH ROW EXECUTE FUNCTION somente_insercao();
