import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";

import {
  partilhas,
  publicacoes,
  usuarios,
} from "@/lib/db/schema";

import { requireUser } from "@/lib/auth/require-user";

/* =========================================================
   GET /api/partilhas?publicacaoId=...
   Lista as partilhas de uma publicação
   ========================================================= */

export async function GET(request: NextRequest) {
  try {
    const auth = await requireUser(request);

    if (!auth.user) {
      return NextResponse.json(
        {
          success: false,
          message: auth.error || "Não autenticado.",
          partilhas: [],
          total: 0,
        },
        {
          status: auth.status || 401,
          headers: {
            "Cache-Control": "no-store",
          },
        },
      );
    }

    const publicacaoId =
      request.nextUrl.searchParams.get("publicacaoId");

    if (!publicacaoId) {
      return NextResponse.json(
        {
          success: false,
          message: "A publicação é obrigatória.",
        },
        {
          status: 400,
        },
      );
    }

    const [post] = await db
      .select({
        id: publicacoes.id,
      })
      .from(publicacoes)
      .where(eq(publicacoes.id, publicacaoId))
      .limit(1);

    if (!post) {
      return NextResponse.json(
        {
          success: false,
          message: "Publicação não encontrada.",
        },
        {
          status: 404,
        },
      );
    }

    const resultado = await db
      .select({
        id: partilhas.id,
        publicacaoId: partilhas.publicacaoId,
        comentario: partilhas.comentario,
        createdAt: partilhas.createdAt,

        usuario: {
          id: usuarios.id,
          nome: usuarios.nome,
          fotoPerfil: usuarios.fotoPerfil,
        },
      })
      .from(partilhas)
      .innerJoin(
        usuarios,
        eq(
          partilhas.usuarioId,
          usuarios.id,
        ),
      )
      .where(
        eq(
          partilhas.publicacaoId,
          publicacaoId,
        ),
      )
      .orderBy(
        asc(partilhas.createdAt),
      );

    return NextResponse.json(
      {
        success: true,
        partilhas: resultado,
        total: resultado.length,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error(
      "[PARTILHAS GET]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível obter as partilhas.",
        partilhas: [],
        total: 0,
      },
      {
        status: 500,
      },
    );
  }
}

/* =========================================================
   POST /api/partilhas
   Cria uma partilha
   ========================================================= */

export async function POST(request: NextRequest) {
  try {
    const auth = await requireUser(request);

    if (!auth.user) {
      return NextResponse.json(
        {
          success: false,
          message: auth.error || "Não autenticado.",
        },
        {
          status: auth.status || 401,
        },
      );
    }

    let body: any;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Corpo da requisição inválido.",
        },
        {
          status: 400,
        },
      );
    }

    const publicacaoId = String(
      body?.publicacaoId ?? "",
    ).trim();

    const comentario =
      body?.comentario !== undefined &&
      body?.comentario !== null
        ? String(body.comentario).trim()
        : null;

    if (!publicacaoId) {
      return NextResponse.json(
        {
          success: false,
          message: "A publicação é obrigatória.",
        },
        {
          status: 400,
        },
      );
    }

    if (comentario && comentario.length > 2000) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O comentário da partilha não pode ultrapassar 2000 caracteres.",
        },
        {
          status: 400,
        },
      );
    }

    const [post] = await db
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
          message: "Publicação não encontrada.",
        },
        {
          status: 404,
        },
      );
    }

    const [partilha] = await db
      .insert(partilhas)
      .values({
        usuarioId: auth.user.id,
        publicacaoId,
        comentario: comentario || null,
      })
      .returning();

    return NextResponse.json(
      {
        success: true,
        message:
          "Publicação partilhada com sucesso.",
        partilha,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error(
      "[PARTILHAS POST]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível partilhar a publicação.",
      },
      {
        status: 500,
      },
    );
  }
}
