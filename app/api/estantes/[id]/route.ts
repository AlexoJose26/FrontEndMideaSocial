import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { estantes } from "@/lib/db/schema";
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

    const [existente] = await db
      .select()
      .from(estantes)
      .where(
        and(
          eq(estantes.id, id),
          eq(
            estantes.usuarioId,
            auth.user.id,
          ),
        ),
      )
      .limit(1);

    if (!existente) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Item da estante não encontrado.",
        },
        { status: 404 },
      );
    }

    const [updated] = await db
      .update(estantes)
      .set({
        status:
          body?.status ?? existente.status,
        progresso:
          body?.progresso !== undefined
            ? Number(body.progresso)
            : existente.progresso,
        nota:
          body?.nota !== undefined
            ? Number(body.nota)
            : existente.nota,
        updatedAt: new Date(),
      })
      .where(eq(estantes.id, id))
      .returning();

    return NextResponse.json({
      success: true,
      message:
        "Estante atualizada com sucesso.",
      estante: updated,
    });
  } catch (error) {
    console.error(
      "[ESTANTE PATCH]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível atualizar a estante.",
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
      .delete(estantes)
      .where(
        and(
          eq(estantes.id, id),
          eq(
            estantes.usuarioId,
            auth.user.id,
          ),
        ),
      )
      .returning({
        id: estantes.id,
      });

    if (!deleted.length) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Item da estante não encontrado.",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message:
        "Livro removido da estante.",
    });
  } catch (error) {
    console.error(
      "[ESTANTE DELETE]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível remover o livro.",
      },
      { status: 500 },
    );
  }
}
