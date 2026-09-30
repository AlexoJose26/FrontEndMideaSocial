import { NextRequest, NextResponse } from "next/server";

import {
  and,
  eq,
} from "drizzle-orm";

import { db } from "@/lib/db";

import {
  publicacoes,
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

    /* =======================================================
       LOCALIZAR PUBLICAÇÃO DO UTILIZADOR
       ======================================================= */

    const [post] =
      await db
        .select()
        .from(publicacoes)
        .where(
          and(
            eq(
              publicacoes.id,
              id,
            ),

            eq(
              publicacoes.usuarioId,
              auth.user.id,
            ),
          ),
        )
        .limit(1);

    if (!post) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Publicação não encontrada.",
        },
        {
          status: 404,
        },
      );
    }

    /* =======================================================
       CONTEÚDO
       ======================================================= */

    const conteudo =
      body?.conteudo !==
      undefined
        ? String(
            body.conteudo,
          ).trim()
        : post.conteudo;

    if (!conteudo) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O conteúdo não pode ficar vazio.",
        },
        {
          status: 400,
        },
      );
    }

    if (conteudo.length > 10000) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O conteúdo não pode ultrapassar 10000 caracteres.",
        },
        {
          status: 400,
        },
      );
    }

    /* =======================================================
       ATUALIZAR
       ======================================================= */

    const [updated] =
      await db
        .update(publicacoes)
        .set({
          conteudo,

          updatedAt:
            new Date(),
        })
        .where(
          and(
            eq(
              publicacoes.id,
              id,
            ),

            eq(
              publicacoes.usuarioId,
              auth.user.id,
            ),
          ),
        )
        .returning();

    return NextResponse.json({
      success: true,

      message:
        "Publicação atualizada com sucesso.",

      post: updated,
    });
  } catch (error) {
    console.error(
      "[FEED PATCH]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível atualizar a publicação.",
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
        .delete(publicacoes)
        .where(
          and(
            eq(
              publicacoes.id,
              id,
            ),

            eq(
              publicacoes.usuarioId,
              auth.user.id,
            ),
          ),
        )
        .returning({
          id: publicacoes.id,
        });

    if (
      deleted.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Publicação não encontrada.",
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json({
      success: true,

      message:
        "Publicação eliminada com sucesso.",
    });
  } catch (error) {
    console.error(
      "[FEED DELETE]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível eliminar a publicação.",
      },
      {
        status: 500,
      },
    );
  }
}
