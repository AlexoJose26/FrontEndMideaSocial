CREATE TYPE "public"."curtida_tipo" AS ENUM('gosto', 'adoro', 'riso', 'tristeza', 'coragem');--> statement-breakpoint
ALTER TABLE "curtidas" ADD COLUMN "tipo" "curtida_tipo" DEFAULT 'gosto' NOT NULL;--> statement-breakpoint
CREATE INDEX "criticas_created_at_idx" ON "criticas" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "curtidas_tipo_idx" ON "curtidas" USING btree ("tipo");--> statement-breakpoint
CREATE INDEX "curtidas_publicacao_tipo_idx" ON "curtidas" USING btree ("publicacao_id","tipo");--> statement-breakpoint
CREATE INDEX "curtidas_created_at_idx" ON "curtidas" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "estantes_livro_idx" ON "estantes" USING btree ("livro_id");--> statement-breakpoint
CREATE INDEX "livros_autor_idx" ON "livros" USING btree ("autor");--> statement-breakpoint
CREATE INDEX "livros_categoria_idx" ON "livros" USING btree ("categoria");--> statement-breakpoint
CREATE INDEX "livros_isbn_idx" ON "livros" USING btree ("isbn");--> statement-breakpoint
CREATE INDEX "publicacoes_tipo_idx" ON "publicacoes" USING btree ("tipo");--> statement-breakpoint
CREATE INDEX "sessoes_revoked_idx" ON "sessoes" USING btree ("revoked");--> statement-breakpoint
CREATE INDEX "sessoes_usuario_revoked_idx" ON "sessoes" USING btree ("usuario_id","revoked");--> statement-breakpoint
ALTER TABLE "criticas" ADD CONSTRAINT "criticas_avaliacao_check" CHECK (
        "criticas"."avaliacao" >= 0
        AND "criticas"."avaliacao" <= 5
      );--> statement-breakpoint
ALTER TABLE "estantes" ADD CONSTRAINT "estantes_progresso_check" CHECK ("estantes"."progresso" >= 0 AND "estantes"."progresso" <= 100);--> statement-breakpoint
ALTER TABLE "estantes" ADD CONSTRAINT "estantes_nota_check" CHECK (
        "estantes"."nota" IS NULL
        OR (
          "estantes"."nota" >= 0
          AND "estantes"."nota" <= 5
        )
      );--> statement-breakpoint
ALTER TABLE "estatisticas_publicacoes" ADD CONSTRAINT "estatisticas_visualizacoes_check" CHECK ("estatisticas_publicacoes"."visualizacoes" >= 0);--> statement-breakpoint
ALTER TABLE "estatisticas_publicacoes" ADD CONSTRAINT "estatisticas_curtidas_check" CHECK ("estatisticas_publicacoes"."curtidas" >= 0);--> statement-breakpoint
ALTER TABLE "estatisticas_publicacoes" ADD CONSTRAINT "estatisticas_comentarios_check" CHECK ("estatisticas_publicacoes"."comentarios" >= 0);--> statement-breakpoint
ALTER TABLE "estatisticas_publicacoes" ADD CONSTRAINT "estatisticas_partilhas_check" CHECK ("estatisticas_publicacoes"."partilhas" >= 0);--> statement-breakpoint
ALTER TABLE "livros" ADD CONSTRAINT "livros_paginas_check" CHECK ("livros"."paginas" IS NULL OR "livros"."paginas" > 0);