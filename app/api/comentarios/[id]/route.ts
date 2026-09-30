import { NextRequest, NextResponse } from "next/server";

import {
  and,
  eq,
} from "drizzle-orm";

import { db } from "@/lib/db";

import {
  comentarios,
} from "@/lib/db/schema";

import {
  requireUser,
} from "@/lib/auth/require-user";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

/* =========================================================
   PATCH
   ========================================================= */

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    const auth =
      await requireUser(request);

    if (!auth.user) {
      return NextResponse.json(
        {
          success: false,
          message:
            auth.error ||
            "Não autenticado.",
        },
        {
          status:
            auth.status || 401,
        },
      );
    }

    const { id } =
      await context.params;

    let body: any;

    try {
      body =
        await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message:
            "Corpo da requisição inválido.",
        },
        {
          status: 400,
        },
      );
    }

    const conteudo =
      String(
        body?.conteudo ?? "",
      ).trim();

    if (!conteudo) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O comentário não pode ficar vazio.",
        },
        {
          status: 400,
        },
      );
    }

    if (conteudo.length > 2000) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O comentário não pode ultrapassar 2000 caracteres.",
        },
        {
          status: 400,
        },
      );
    }

    const [updated] =
      await db
        .update(comentarios)
        .set({
          conteudo,

          updatedAt:
            new Date(),
        })
        .where(
          and(
            eq(
              comentarios.id,
              id,
            ),

            eq(
              comentarios.usuarioId,
              auth.user.id,
            ),
          ),
        )
        .returning();

    if (!updated) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Comentário não encontrado ou não pertence ao usuário.",
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json({
      success: true,

      message:
        "Comentário atualizado com sucesso.",

      comentario: updated,
    });
  } catch (error) {
    console.error(
      "[COMENTARIO PATCH]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível atualizar o comentário.",
      },
      {
        status: 500,
      },
    );
  }
}

/* =========================================================
   DELETE
   ========================================================= */

export async function DELETE(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    const auth =
      await requireUser(request);

    if (!auth.user) {
      return NextResponse.json(
        {
          success: false,
          message:
            auth.error ||
            "Não autenticado.",
        },
        {
          status:
            auth.status || 401,
        },
      );
    }

    const { id } =
      await context.params;

    const deleted =
      await db
        .delete(comentarios)
        .where(
          and(
            eq(
              comentarios.id,
              id,
            ),

            eq(
              comentarios.usuarioId,
              auth.user.id,
            ),
          ),
        )
        .returning({
          id: comentarios.id,
        });

    if (
      deleted.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Comentário não encontrado ou não pertence ao usuário.",
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json({
      success: true,

      message:
        "Comentário eliminado com sucesso.",
    });
  } catch (error) {
    console.error(
      "[COMENTARIO DELETE]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível eliminar o comentário.",
      },
      {
        status: 500,
      },
    );
  }
}
