import { relations } from "drizzle-orm";

import {
  comentarios,
  curtidas,
  criticas,
  estantes,
  estatisticasPublicacoes,
  livros,
  partilhas,
  publicacoes,
  sessoes,
  usuarios,
} from "./schema";

/* ==========================================================================
   USUÁRIOS
   ========================================================================== */

export const usuariosRelations = relations(
  usuarios,
  ({ many }) => ({
    // Livros na estante do usuário
    estantes: many(estantes),

    // Publicações criadas pelo usuário
    publicacoes: many(publicacoes),

    // Críticas escritas pelo usuário
    criticas: many(criticas),

    // Curtidas dadas pelo usuário
    curtidas: many(curtidas),

    // Comentários escritos pelo usuário
    comentarios: many(comentarios),

    // Partilhas realizadas pelo usuário
    partilhas: many(partilhas),

    // Sessões de autenticação
    sessoes: many(sessoes),
  }),
);

/* ==========================================================================
   LIVROS
   ========================================================================== */

export const livrosRelations = relations(
  livros,
  ({ many }) => ({
    // Usuários que adicionaram o livro às estantes
    estantes: many(estantes),

    // Publicações relacionadas ao livro
    publicacoes: many(publicacoes),

    // Críticas feitas sobre o livro
    criticas: many(criticas),
  }),
);

/* ==========================================================================
   ESTANTES
   ========================================================================== */

export const estantesRelations = relations(
  estantes,
  ({ one }) => ({
    // Usuário dono da entrada na estante
    usuario: one(usuarios, {
      fields: [estantes.usuarioId],
      references: [usuarios.id],
    }),

    // Livro adicionado à estante
    livro: one(livros, {
      fields: [estantes.livroId],
      references: [livros.id],
    }),
  }),
);

/* ==========================================================================
   PUBLICAÇÕES / FEED
   ========================================================================== */

export const publicacoesRelations = relations(
  publicacoes,
  ({ one, many }) => ({
    // Autor da publicação
    usuario: one(usuarios, {
      fields: [publicacoes.usuarioId],
      references: [usuarios.id],
    }),

    // Livro relacionado à publicação
    //
    // livroId pode ser NULL, portanto esta relação é opcional.
    livro: one(livros, {
      fields: [publicacoes.livroId],
      references: [livros.id],
    }),

    // Curtidas da publicação
    curtidas: many(curtidas),

    // Comentários da publicação
    comentarios: many(comentarios),

    // Partilhas da publicação
    partilhas: many(partilhas),

    // Estatísticas agregadas da publicação
    estatisticas: one(estatisticasPublicacoes, {
      fields: [publicacoes.id],
      references: [estatisticasPublicacoes.publicacaoId],
    }),
  }),
);

/* ==========================================================================
   CRÍTICAS
   ========================================================================== */

export const criticasRelations = relations(
  criticas,
  ({ one }) => ({
    // Usuário que escreveu a crítica
    usuario: one(usuarios, {
      fields: [criticas.usuarioId],
      references: [usuarios.id],
    }),

    // Livro avaliado
    livro: one(livros, {
      fields: [criticas.livroId],
      references: [livros.id],
    }),
  }),
);

/* ==========================================================================
   CURTIDAS
   ========================================================================== */

export const curtidasRelations = relations(
  curtidas,
  ({ one }) => ({
    // Usuário que deu a curtida
    usuario: one(usuarios, {
      fields: [curtidas.usuarioId],
      references: [usuarios.id],
    }),

    // Publicação curtida
    publicacao: one(publicacoes, {
      fields: [curtidas.publicacaoId],
      references: [publicacoes.id],
    }),
  }),
);

/* ==========================================================================
   COMENTÁRIOS
   ========================================================================== */

export const comentariosRelations = relations(
  comentarios,
  ({ one, many }) => ({
    // Usuário que escreveu o comentário
    usuario: one(usuarios, {
      fields: [comentarios.usuarioId],
      references: [usuarios.id],
    }),

    // Publicação onde o comentário foi feito
    publicacao: one(publicacoes, {
      fields: [comentarios.publicacaoId],
      references: [publicacoes.id],
    }),

    // Comentário pai
    //
    // Permite estruturar respostas a comentários.
    parent: one(comentarios, {
      fields: [comentarios.parentId],
      references: [comentarios.id],
      relationName: "comentario_respostas",
    }),

    // Respostas deste comentário
    respostas: many(comentarios, {
      relationName: "comentario_respostas",
    }),
  }),
);

/* ==========================================================================
   PARTILHAS
   ========================================================================== */

export const partilhasRelations = relations(
  partilhas,
  ({ one }) => ({
    // Usuário que realizou a partilha
    usuario: one(usuarios, {
      fields: [partilhas.usuarioId],
      references: [usuarios.id],
    }),

    // Publicação partilhada
    publicacao: one(publicacoes, {
      fields: [partilhas.publicacaoId],
      references: [publicacoes.id],
    }),
  }),
);

/* ==========================================================================
   ESTATÍSTICAS DAS PUBLICAÇÕES
   ========================================================================== */

export const estatisticasRelations = relations(
  estatisticasPublicacoes,
  ({ one }) => ({
    // Publicação à qual pertencem as estatísticas
    //
    // A relação é 1:1 porque publicacaoId é a chave primária
    // da tabela estatisticas_publicacoes.
    publicacao: one(publicacoes, {
      fields: [estatisticasPublicacoes.publicacaoId],
      references: [publicacoes.id],
    }),
  }),
);

/* ==========================================================================
   SESSÕES DE AUTENTICAÇÃO
   ========================================================================== */

export const sessoesRelations = relations(
  sessoes,
  ({ one }) => ({
    // Usuário dono da sessão
    usuario: one(usuarios, {
      fields: [sessoes.usuarioId],
      references: [usuarios.id],
    }),
  }),
);
