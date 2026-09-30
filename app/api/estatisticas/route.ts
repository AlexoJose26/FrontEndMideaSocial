import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  comentarios,
  criticas,
  curtidas,
  estantes,
  livros,
  partilhas,
  publicacoes,
  usuarios,
} from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/require-user";

export async function GET(
  request: NextRequest,
) {
  try {
    const auth = await requireUser(request);

    if (!auth.user) {
      return NextResponse.json(
        {
          success: false,
          message: auth.error,
        },
        {
          status: auth.status,
        },
      );
    }

    // ---------------------------------------------------------
    // ESTATÍSTICAS GERAIS DA PLATAFORMA
    // ---------------------------------------------------------

    const [
      usuariosResult,
      livrosResult,
      publicacoesResult,
      criticasResult,
      curtidasResult,
      comentariosResult,
      partilhasResult,
      estantesResult,
    ] = await Promise.all([
      db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(usuarios),

      db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(livros),

      db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(publicacoes),

      db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(criticas),

      db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(curtidas),

      db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(comentarios),

      db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(partilhas),

      db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(estantes),
    ]);

    // ---------------------------------------------------------
    // ESTATÍSTICAS DA ESTANTE DO UTILIZADOR
    // ---------------------------------------------------------

    const estantesPorStatus =
      await db
        .select({
          status: estantes.status,
          total: sql<number>`count(*)`,
        })
        .from(estantes)
        .where(
          eq(
            estantes.usuarioId,
            auth.user.id,
          ),
        )
        .groupBy(estantes.status);

    // ---------------------------------------------------------
    // PUBLICAÇÕES DO UTILIZADOR
    // ---------------------------------------------------------

    const [minhasPublicacoesResult] =
      await db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(publicacoes)
        .where(
          eq(
            publicacoes.usuarioId,
            auth.user.id,
          ),
        );

    // ---------------------------------------------------------
    // CRÍTICAS DO UTILIZADOR
    // ---------------------------------------------------------

    const [minhasCriticasResult] =
      await db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(criticas)
        .where(
          eq(
            criticas.usuarioId,
            auth.user.id,
          ),
        );

    // ---------------------------------------------------------
    // CURTIDAS FEITAS PELO UTILIZADOR
    // ---------------------------------------------------------

    const [minhasCurtidasResult] =
      await db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(curtidas)
        .where(
          eq(
            curtidas.usuarioId,
            auth.user.id,
          ),
        );

    // ---------------------------------------------------------
    // COMENTÁRIOS FEITOS PELO UTILIZADOR
    // ---------------------------------------------------------

    const [meusComentariosResult] =
      await db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(comentarios)
        .where(
          eq(
            comentarios.usuarioId,
            auth.user.id,
          ),
        );

    // ---------------------------------------------------------
    // PARTILHAS FEITAS PELO UTILIZADOR
    // ---------------------------------------------------------

    const [minhasPartilhasResult] =
      await db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(partilhas)
        .where(
          eq(
            partilhas.usuarioId,
            auth.user.id,
          ),
        );

    // ---------------------------------------------------------
    // PUBLICAÇÕES POR TIPO
    // ---------------------------------------------------------

    const publicacoesPorTipo =
      await db
        .select({
          tipo: publicacoes.tipo,
          total: sql<number>`count(*)`,
        })
        .from(publicacoes)
        .groupBy(publicacoes.tipo);

    // ---------------------------------------------------------
    // CONVERTER CONTADORES PARA NUMBER
    // ---------------------------------------------------------

    const totalUsuarios = Number(
      usuariosResult[0]?.total ?? 0,
    );

    const totalLivros = Number(
      livrosResult[0]?.total ?? 0,
    );

    const totalPublicacoes = Number(
      publicacoesResult[0]?.total ?? 0,
    );

    const totalCriticas = Number(
      criticasResult[0]?.total ?? 0,
    );

    const totalCurtidas = Number(
      curtidasResult[0]?.total ?? 0,
    );

    const totalComentarios = Number(
      comentariosResult[0]?.total ?? 0,
    );

    const totalPartilhas = Number(
      partilhasResult[0]?.total ?? 0,
    );

    const totalEstantes = Number(
      estantesResult[0]?.total ?? 0,
    );

    // ---------------------------------------------------------
    // ESTANTE DO UTILIZADOR
    // ---------------------------------------------------------

    const estante = {
      queroLer: 0,
      lendo: 0,
      lido: 0,
      total: 0,
    };

    for (const item of estantesPorStatus) {
      const total = Number(
        item.total ?? 0,
      );

      if (item.status === "quero_ler") {
        estante.queroLer = total;
      }

      if (item.status === "lendo") {
        estante.lendo = total;
      }

      if (item.status === "lido") {
        estante.lido = total;
      }
    }

    estante.total =
      estante.queroLer +
      estante.lendo +
      estante.lido;

    // ---------------------------------------------------------
    // RESPOSTA
    // ---------------------------------------------------------

    return NextResponse.json(
      {
        success: true,

        estatisticas: {
          plataforma: {
            usuarios: totalUsuarios,
            livros: totalLivros,
            publicacoes: totalPublicacoes,
            criticas: totalCriticas,
            curtidas: totalCurtidas,
            comentarios: totalComentarios,
            partilhas: totalPartilhas,
            itensEstantes: totalEstantes,
          },

          utilizador: {
            id: auth.user.id,
            nome: auth.user.nome,

            publicacoes: Number(
              minhasPublicacoesResult?.total ?? 0,
            ),

            criticas: Number(
              minhasCriticasResult?.total ?? 0,
            ),

            curtidas: Number(
              minhasCurtidasResult?.total ?? 0,
            ),

            comentarios: Number(
              meusComentariosResult?.total ?? 0,
            ),

            partilhas: Number(
              minhasPartilhasResult?.total ?? 0,
            ),
          },

          estante,

          publicacoesPorTipo:
            publicacoesPorTipo.map(
              (item) => ({
                tipo: item.tipo,
                total: Number(
                  item.total ?? 0,
                ),
              }),
            ),
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control":
            "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error) {
    console.error(
      "[ESTATISTICAS GET]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível obter as estatísticas.",
      },
      {
        status: 500,
      },
    );
  }
}
