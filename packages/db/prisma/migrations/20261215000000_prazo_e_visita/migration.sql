-- Prazo, investimento previsto e preferências de visita nas solicitações do portal.

-- AlterTable
ALTER TABLE "QuoteRequest" ADD COLUMN     "planning" JSONB,
ADD COLUMN     "visitPreferences" JSONB;
