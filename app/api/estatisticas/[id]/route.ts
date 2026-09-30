import { NextRequest, NextResponse } from "next/server";
import {
  eq,
  sql,
} from "drizzle-orm";

import { db } from "@/lib/db";
import {
  comentarios,
  curtidas,
  partilhas,
  publicacoes,
} from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/require-user";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    const auth = await requireUser(request);

    if (!auth.user) {
      return NextResponse.json(
        {
          success: false,
          message: auth.error,
        },
        { status: auth.status },
      );
    }

    const { id } = await context.params;

    const [post] = await db
      .select({
        id: publicacoes.id,
      })
      .from(publicacoes)
      .where(
        eq(publicacoes.id, id),
      )
      .limit(1);

    if (!post) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Publicação não encontrada.",
        },
        { status: 404 },
      );
    }

    const [likes] = await db
      .select({
        count: sql<number>`count(*)`,
      })
      .from(curtidas)
      .where(
        eq(
          curtidas.publicacaoId,
          id,
        ),
      );

    const [comments] = await db
      .select({
        count: sql<number>`count(*)`,
      })
      .from(comentarios)
      .where(
        eq(
          comentarios.publicacaoId,
          id,
        ),
      );

    const [shares] = await db
      .select({
        count: sql<number>`count(*)`,
      })
      .from(partilhas)
      .where(
        eq(
          partilhas.publicacaoId,
          id,
        ),
      );

    return NextResponse.json({
      success: true,
      estatisticas: {
        visualizacoes: 0,
        curtidas: Number(
          likes?.count ?? 0,
        ),
        comentarios: Number(
          comments?.count ?? 0,
        ),
        partilhas: Number(
          shares?.count ?? 0,
        ),
      },
    });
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
      { status: 500 },
    );
  }
}
