import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  criticas,
  livros,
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
        { status: auth.status },
      );
    }

    const livroId =
      request.nextUrl.searchParams.get(
        "livroId",
      );

    const resultado = await db
      .select({
        id: criticas.id,
        titulo: criticas.titulo,
        conteudo: criticas.conteudo,
        avaliacao: criticas.avaliacao,
        createdAt: criticas.createdAt,
        updatedAt: criticas.updatedAt,

        usuario: {
          id: usuarios.id,
          nome: usuarios.nome,
          fotoPerfil:
            usuarios.fotoPerfil,
        },

        livro: {
          id: livros.id,
          titulo: livros.titulo,
          autor: livros.autor,
          capa: livros.capa,
        },
      })
      .from(criticas)
      .innerJoin(
        usuarios,
        eq(
          criticas.usuarioId,
          usuarios.id,
        ),
      )
      .innerJoin(
        livros,
        eq(
          criticas.livroId,
          livros.id,
        ),
      )
      .where(
        livroId
          ? eq(
              criticas.livroId,
              livroId,
            )
          : undefined,
      )
      .orderBy(
        desc(criticas.createdAt),
      );

    return NextResponse.json({
      success: true,
      criticas: resultado,
    });
  } catch (error) {
    console.error(
      "[CRITICAS GET]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível obter as críticas.",
      },
      { status: 500 },
    );
  }
}

export async function POST(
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
        { status: auth.status },
      );
    }

    const body = await request.json();

    const livroId =
      String(
        body?.livroId ?? "",
      ).trim();

    const titulo =
      String(
        body?.titulo ?? "",
      ).trim();

    const conteudo =
      String(
        body?.conteudo ?? "",
      ).trim();

    const avaliacao =
      Number(body?.avaliacao);

    if (!livroId) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O livro é obrigatório.",
        },
        { status: 400 },
      );
    }

    if (!conteudo) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O conteúdo da crítica é obrigatório.",
        },
        { status: 400 },
      );
    }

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

    const [livro] = await db
      .select({
        id: livros.id,
      })
      .from(livros)
      .where(
        eq(livros.id, livroId),
      )
      .limit(1);

    if (!livro) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Livro não encontrado.",
        },
        { status: 404 },
      );
    }

    const [critica] = await db
      .insert(criticas)
      .values({
        usuarioId: auth.user.id,
        livroId,
        titulo: titulo || null,
        conteudo,
        avaliacao,
      })
      .returning();

    return NextResponse.json(
      {
        success: true,
        message:
          "Crítica criada com sucesso.",
        critica,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error(
      "[CRITICAS POST]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível criar a crítica.",
      },
      { status: 500 },
    );
  }
}
