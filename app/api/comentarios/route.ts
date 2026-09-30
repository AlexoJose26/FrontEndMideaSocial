import { NextRequest, NextResponse } from "next/server";

import {
  asc,
  eq,
} from "drizzle-orm";

import { db } from "@/lib/db";

import {
  comentarios,
  publicacoes,
  usuarios,
} from "@/lib/db/schema";

import { requireUser } from "@/lib/auth/require-user";

/* =========================================================
   GET
   ========================================================= */

export async function GET(
  request: NextRequest,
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
          comentarios: [],
          total: 0,
        },
        {
          status:
            auth.status || 401,
        },
      );
    }

    const publicacaoId =
      request.nextUrl.searchParams.get(
        "publicacaoId",
      );

    if (!publicacaoId) {
      return NextResponse.json(
        {
          success: false,
          message:
            "A publicação é obrigatória.",
        },
        {
          status: 400,
        },
      );
    }

    /* =======================================================
       PUBLICAÇÃO
       ======================================================= */

    const [post] =
      await db
        .select({
          id: publicacoes.id,
        })
        .from(publicacoes)
        .where(
          eq(
            publicacoes.id,
            publicacaoId,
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
       COMENTÁRIOS
       ======================================================= */

    const resultado =
      await db
        .select({
          id: comentarios.id,

          publicacaoId:
            comentarios.publicacaoId,

          parentId:
            comentarios.parentId,

          conteudo:
            comentarios.conteudo,

          createdAt:
            comentarios.createdAt,

          updatedAt:
            comentarios.updatedAt,

          usuario: {
            id: usuarios.id,
            nome: usuarios.nome,
            fotoPerfil:
              usuarios.fotoPerfil,
          },
        })
        .from(comentarios)
        .innerJoin(
          usuarios,
          eq(
            comentarios.usuarioId,
            usuarios.id,
          ),
        )
        .where(
          eq(
            comentarios.publicacaoId,
            publicacaoId,
          ),
        )
        .orderBy(
          asc(
            comentarios.createdAt,
          ),
        );

    return NextResponse.json(
      {
        success: true,
        comentarios: resultado,
        total: resultado.length,
      },
      {
        status: 200,
        headers: {
          "Cache-Control":
            "no-store",
        },
      },
    );
  } catch (error) {
    console.error(
      "[COMENTARIOS GET]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível obter os comentários.",
        comentarios: [],
        total: 0,
      },
      {
        status: 500,
      },
    );
  }
}

/* =========================================================
   POST
   ========================================================= */

export async function POST(
  request: NextRequest,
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

    const publicacaoId =
      String(
        body?.publicacaoId ?? "",
      ).trim();

    const conteudo =
      String(
        body?.conteudo ?? "",
      ).trim();

    const parentId =
      body?.parentId
        ? String(
            body.parentId,
          ).trim()
        : null;

    /* =======================================================
       VALIDAÇÕES
       ======================================================= */

    if (!publicacaoId) {
      return NextResponse.json(
        {
          success: false,
          message:
            "A publicação é obrigatória.",
        },
        {
          status: 400,
        },
      );
    }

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

    /* =======================================================
       PUBLICAÇÃO
       ======================================================= */

    const [post] =
      await db
        .select({
          id: publicacoes.id,
        })
        .from(publicacoes)
        .where(
          eq(
            publicacoes.id,
            publicacaoId,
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
       COMENTÁRIO PAI
       ======================================================= */

    if (parentId) {
      const [parent] =
        await db
          .select({
            id: comentarios.id,

            publicacaoId:
              comentarios.publicacaoId,
          })
          .from(comentarios)
          .where(
            eq(
              comentarios.id,
              parentId,
            ),
          )
          .limit(1);

      if (!parent) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Comentário pai não encontrado.",
          },
          {
            status: 404,
          },
        );
      }

      if (
        parent.publicacaoId !==
        publicacaoId
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "O comentário pai pertence a outra publicação.",
          },
          {
            status: 400,
          },
        );
      }
    }

    /* =======================================================
       CRIAR
       ======================================================= */

    const [comentario] =
      await db
        .insert(comentarios)
        .values({
          usuarioId:
            auth.user.id,

          publicacaoId,

          parentId,

          conteudo,
        })
        .returning();

    return NextResponse.json(
      {
        success: true,

        message:
          "Comentário criado com sucesso.",

        comentario,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error(
      "[COMENTARIOS POST]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível criar o comentário.",
      },
      {
        status: 500,
      },
    );
  }
}
