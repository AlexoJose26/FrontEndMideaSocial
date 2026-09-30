import { NextRequest, NextResponse } from "next/server";

import {
  count,
  eq,
} from "drizzle-orm";

import { db } from "@/lib/db";

import {
  usuarios,
  livros,
  criticas,
  estantes,
  publicacoes,
} from "@/lib/db/schema";

import { requireUser } from "@/lib/auth/require-user";

export async function GET(
  request: NextRequest,
) {
  try {
    const auth = await requireUser(request);

    if (!auth?.user) {
      return NextResponse.json(
        {
          success: false,
          message: "Sessão não autenticada.",
        },
        {
          status: 401,
        },
      );
    }

    const usuarioId = auth.user.id;

    /*
     * =====================================================
     * ESTATÍSTICAS GERAIS
     * =====================================================
     */

    const [
      utilizadoresResult,
      livrosResult,
      criticasResult,
      publicacoesResult,
      estantesResult,
    ] = await Promise.all([
      db
        .select({
          total: count(),
        })
        .from(usuarios),

      db
        .select({
          total: count(),
        })
        .from(livros),

      db
        .select({
          total: count(),
        })
        .from(criticas),

      db
        .select({
          total: count(),
        })
        .from(publicacoes),

      db
        .select({
          total: count(),
        })
        .from(estantes),
    ]);

    /*
     * =====================================================
     * ESTATÍSTICAS DO UTILIZADOR LOGADO
     * =====================================================
     */

    const [
      minhasPublicacoesResult,
      minhasCriticasResult,
      minhaEstanteResult,
      registrosEstante,
    ] = await Promise.all([
      db
        .select({
          total: count(),
        })
        .from(publicacoes)
        .where(
          eq(
            publicacoes.usuarioId,
            usuarioId,
          ),
        ),

      db
        .select({
          total: count(),
        })
        .from(criticas)
        .where(
          eq(
            criticas.usuarioId,
            usuarioId,
          ),
        ),

      db
        .select({
          total: count(),
        })
        .from(estantes)
        .where(
          eq(
            estantes.usuarioId,
            usuarioId,
          ),
        ),

      db
        .select({
          status: estantes.status,
        })
        .from(estantes)
        .where(
          eq(
            estantes.usuarioId,
            usuarioId,
          ),
        ),
    ]);

    /*
     * =====================================================
     * ESTADOS DA ESTANTE
     * =====================================================
     */

    const lendo =
      registrosEstante.filter(
        (item) =>
          item.status === "lendo",
      ).length;

    const lidos =
      registrosEstante.filter(
        (item) =>
          item.status === "lido",
      ).length;

    const queroLer =
      registrosEstante.filter(
        (item) =>
          item.status === "quero_ler",
      ).length;

    /*
     * =====================================================
     * RESPOSTA
     * =====================================================
     */

    return NextResponse.json({
      success: true,

      site: {
        utilizadores:
          Number(
            utilizadoresResult[0]?.total ??
              0,
          ),

        livros:
          Number(
            livrosResult[0]?.total ??
              0,
          ),

        criticas:
          Number(
            criticasResult[0]?.total ??
              0,
          ),

        publicacoes:
          Number(
            publicacoesResult[0]?.total ??
              0,
          ),

        estantes:
          Number(
            estantesResult[0]?.total ??
              0,
          ),
      },

      utilizador: {
        id: usuarioId,

        publicacoes:
          Number(
            minhasPublicacoesResult[0]?.total ??
              0,
          ),

        criticas:
          Number(
            minhasCriticasResult[0]?.total ??
              0,
          ),

        estante:
          Number(
            minhaEstanteResult[0]?.total ??
              0,
          ),

        lendo,

        lidos,

        queroLer,
      },
    });
  } catch (error) {
    console.error(
      "Erro no dashboard:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível carregar as estatísticas.",
      },
      {
        status: 500,
      },
    );
  }
}
