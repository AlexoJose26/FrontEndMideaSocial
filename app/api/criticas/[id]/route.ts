import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { criticas } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/require-user";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

export async function PATCH(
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
    const body = await request.json();

    const [existing] = await db
      .select()
      .from(criticas)
      .where(
        and(
          eq(criticas.id, id),
          eq(
            criticas.usuarioId,
            auth.user.id,
          ),
        ),
      )
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Crítica não encontrada.",
        },
        { status: 404 },
      );
    }

    const avaliacao =
      body?.avaliacao !== undefined
        ? Number(body.avaliacao)
        : existing.avaliacao;

    if (
      !Number.isInteger(avaliacao) ||
      avaliacao < 1 ||
      avaliacao > 5
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "A avaliação deve estar entre 1 e 5.",
        },
        { status: 400 },
      );
    }

    const [updated] = await db
      .update(criticas)
      .set({
        titulo:
          body?.titulo !== undefined
            ? String(body.titulo).trim() ||
              null
            : existing.titulo,

        conteudo:
          body?.conteudo !== undefined
            ? String(
                body.conteudo,
              ).trim()
            : existing.conteudo,

        avaliacao,
        updatedAt: new Date(),
      })
      .where(
        eq(criticas.id, id),
      )
      .returning();

    return NextResponse.json({
      success: true,
      message:
        "Crítica atualizada com sucesso.",
      critica: updated,
    });
  } catch (error) {
    console.error(
      "[CRITICA PATCH]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível atualizar a crítica.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(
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

    const deleted = await db
      .delete(criticas)
      .where(
        and(
          eq(criticas.id, id),
          eq(
            criticas.usuarioId,
            auth.user.id,
          ),
        ),
      )
      .returning({
        id: criticas.id,
      });

    if (!deleted.length) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Crítica não encontrada.",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message:
        "Crítica eliminada com sucesso.",
    });
  } catch (error) {
    console.error(
      "[CRITICA DELETE]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível eliminar a crítica.",
      },
      { status: 500 },
    );
  }
}
