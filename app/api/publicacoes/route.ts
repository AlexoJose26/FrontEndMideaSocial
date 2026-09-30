import { NextRequest, NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  usuarios,
  livros,
  publicacoes,
  curtidas,
  comentarios,
  partilhas,
} from "@/lib/db/schema";

/**
 * GET /api/publicacoes
 *
 * Exemplos:
 *
 * /api/publicacoes
 * /api/publicacoes?usuarioId=UUID
 *
 * Retorna as publicações de um usuário ou todas as publicações
 * quando nenhum usuarioId é informado.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const usuarioId = searchParams.get("usuarioId")?.trim() || null;

    /*
     * Subconsultas para obter as estatísticas diretamente do banco.
     * Assim o perfil recebe tudo em uma única requisição.
     */
    const curtidasCount = sql<number>`
      (
        SELECT COUNT(*)::int
        FROM ${curtidas}
        WHERE ${curtidas.publicacaoId} = ${publicacoes.id}
      )
    `;

    const comentariosCount = sql<number>`
      (
        SELECT COUNT(*)::int
        FROM ${comentarios}
        WHERE ${comentarios.publicacaoId} = ${publicacoes.id}
      )
    `;

    const partilhasCount = sql<number>`
      (
        SELECT COUNT(*)::int
        FROM ${partilhas}
        WHERE ${partilhas.publicacaoId} = ${publicacoes.id}
      )
    `;

    /*
     * Quando usuarioId é informado, retorna apenas as publicações
     * daquele usuário.
     */
    const query = db
      .select({
        id: publicacoes.id,
        usuarioId: publicacoes.usuarioId,
        livroId: publicacoes.livroId,
        conteudo: publicacoes.conteudo,
        tipo: publicacoes.tipo,
        createdAt: publicacoes.createdAt,
        updatedAt: publicacoes.updatedAt,

        usuario: {
          id: usuarios.id,
          nome: usuarios.nome,
          fotoPerfil: usuarios.fotoPerfil,
          bio: usuarios.bio,
        },

        livro: {
          id: livros.id,
          googleBooksId: livros.googleBooksId,
          titulo: livros.titulo,
          autor: livros.autor,
          descricao: livros.descricao,
          capa: livros.capa,
          isbn: livros.isbn,
          categoria: livros.categoria,
          paginas: livros.paginas,
          publicadoEm: livros.publicadoEm,
        },

        curtidas: curtidasCount,
        comentarios: comentariosCount,
        partilhas: partilhasCount,
      })
      .from(publicacoes)
      .innerJoin(
        usuarios,
        eq(publicacoes.usuarioId, usuarios.id),
      )
      .leftJoin(
        livros,
        eq(publicacoes.livroId, livros.id),
      )
      .orderBy(desc(publicacoes.createdAt));

    /*
     * Drizzle permite adicionar o filtro antes da execução.
     */
    const resultado = usuarioId
      ? await query.where(eq(publicacoes.usuarioId, usuarioId))
      : await query;

    return NextResponse.json(
      {
        success: true,
        publicacoes: resultado,
        total: resultado.length,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("[API PUBLICACOES] Erro ao buscar publicações:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Não foi possível carregar as publicações.",
        publicacoes: [],
      },
      { status: 500 },
    );
  }
}

