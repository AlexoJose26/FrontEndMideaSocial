import { NextRequest, NextResponse } from "next/server";

import {
  and,
  asc,
  count,
  eq,
} from "drizzle-orm";

import { db } from "@/lib/db";

import {
  curtidas,
  publicacoes,
  usuarios,
} from "@/lib/db/schema";

import { requireUser } from "@/lib/auth/require-user";

/* =========================================================
   TIPOS DE REAÇÃO
   ========================================================= */

const TIPOS_VALIDOS = [
  "gosto",
  "adoro",
  "riso",
  "tristeza",
  "coragem",
] as const;

type TipoReacao =
  (typeof TIPOS_VALIDOS)[number];

function normalizarTipo(
  valor: unknown,
): TipoReacao {
  const tipo = String(
    valor ?? "",
  )
    .trim()
    .toLowerCase();

  if (
    TIPOS_VALIDOS.includes(
      tipo as TipoReacao,
    )
  ) {
    return tipo as TipoReacao;
  }

  return "gosto";
}

function respostaErro(
  message: string,
  status = 400,
) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    {
      status,
    },
  );
}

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
      return respostaErro(
        auth.error ||
          "Não autenticado.",
        auth.status || 401,
      );
    }

    const publicacaoId =
      request.nextUrl.searchParams.get(
        "publicacaoId",
      );

    if (!publicacaoId) {
      return respostaErro(
        "O publicacaoId é obrigatório.",
      );
    }

    /* =======================================================
       VERIFICAR PUBLICAÇÃO
       ======================================================= */

    const [publicacao] =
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

    if (!publicacao) {
      return respostaErro(
        "Publicação não encontrada.",
        404,
      );
    }

    /* =======================================================
       REAÇÕES
       ======================================================= */

    const registros =
      await db
        .select({
          id: curtidas.id,

          tipo: curtidas.tipo,

          publicacaoId:
            curtidas.publicacaoId,

          createdAt:
            curtidas.createdAt,

          usuario: {
            id: usuarios.id,
            nome: usuarios.nome,
            fotoPerfil:
              usuarios.fotoPerfil,
          },
        })
        .from(curtidas)
        .innerJoin(
          usuarios,
          eq(
            curtidas.usuarioId,
            usuarios.id,
          ),
        )
        .where(
          eq(
            curtidas.publicacaoId,
            publicacaoId,
          ),
        )
        .orderBy(
          asc(
            curtidas.createdAt,
          ),
        );

    /* =======================================================
       CONTAGENS
       ======================================================= */

    const contagens =
      await db
        .select({
          tipo: curtidas.tipo,

          quantidade:
            count(curtidas.id),
        })
        .from(curtidas)
        .where(
          eq(
            curtidas.publicacaoId,
            publicacaoId,
          ),
        )
        .groupBy(
          curtidas.tipo,
        );

    const resumo: Record<
      TipoReacao,
      number
    > = {
      gosto: 0,
      adoro: 0,
      riso: 0,
      tristeza: 0,
      coragem: 0,
    };

    for (
      const item of contagens
    ) {
      const tipo =
        normalizarTipo(
          item.tipo,
        );

      resumo[tipo] =
        Number(
          item.quantidade ?? 0,
        );
    }

    /* =======================================================
       MINHA REAÇÃO
       ======================================================= */

    const minhaReacao =
      registros.find(
        (item) =>
          item.usuario?.id ===
          auth.user!.id,
      )?.tipo ?? null;

    /* =======================================================
       RESPOSTA
       ======================================================= */

    return NextResponse.json(
      {
        success: true,

        curtidas:
          registros,

        reacoes:
          registros,

        total:
          registros.length,

        resumo,

        minhaReacao,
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
      "[CURTIDAS GET]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível carregar as reações.",
      },
      {
        status: 500,
      },
    );
  }
}

/* =========================================================
   POST
   Adiciona / altera / remove reação
   ========================================================= */

export async function POST(
  request: NextRequest,
) {
  try {
    const auth =
      await requireUser(request);

    if (!auth.user) {
      return respostaErro(
        auth.error ||
          "Não autenticado.",
        auth.status || 401,
      );
    }

    let body: any;

    try {
      body =
        await request.json();
    } catch {
      return respostaErro(
        "Corpo da requisição inválido.",
      );
    }

    const publicacaoId =
      String(
        body?.publicacaoId ?? "",
      ).trim();

    if (!publicacaoId) {
      return respostaErro(
        "O publicacaoId é obrigatório.",
      );
    }

    const tipo =
      normalizarTipo(
        body?.tipo,
      );

    /* =======================================================
       VERIFICAR PUBLICAÇÃO
       ======================================================= */

    const [publicacao] =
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

    if (!publicacao) {
      return respostaErro(
        "Publicação não encontrada.",
        404,
      );
    }

    /* =======================================================
       REAÇÃO EXISTENTE
       ======================================================= */

    const [existente] =
      await db
        .select({
          id: curtidas.id,
          tipo: curtidas.tipo,
        })
        .from(curtidas)
        .where(
          and(
            eq(
              curtidas.usuarioId,
              auth.user.id,
            ),

            eq(
              curtidas.publicacaoId,
              publicacaoId,
            ),
          ),
        )
        .limit(1);

    /* =======================================================
       MESMA REAÇÃO -> REMOVER
       ======================================================= */

    if (
      existente &&
      existente.tipo === tipo
    ) {
      await db
        .delete(curtidas)
        .where(
          eq(
            curtidas.id,
            existente.id,
          ),
        );

      return NextResponse.json({
        success: true,
        action: "removed",
        tipo: null,
        reacao: null,
        ativo: false,
      });
    }

    /* =======================================================
       OUTRA REAÇÃO -> ALTERAR
       ======================================================= */

    if (existente) {
      const [updated] =
        await db
          .update(curtidas)
          .set({
            tipo,
            createdAt:
              new Date(),
          })
          .where(
            eq(
              curtidas.id,
              existente.id,
            ),
          )
          .returning();

      return NextResponse.json({
        success: true,
        action: "changed",
        tipo,
        reacao: tipo,
        ativo: true,
        curtida:
          updated ?? null,
      });
    }

    /* =======================================================
       NOVA REAÇÃO
       ======================================================= */

    const [inserida] =
      await db
        .insert(curtidas)
        .values({
          usuarioId:
            auth.user.id,

          publicacaoId,

          tipo,
        })
        .returning({
          id: curtidas.id,
          tipo: curtidas.tipo,
          publicacaoId:
            curtidas.publicacaoId,
          createdAt:
            curtidas.createdAt,
        });

    return NextResponse.json(
      {
        success: true,

        action: "created",

        tipo,

        reacao: tipo,

        ativo: true,

        curtida:
          inserida ?? null,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error(
      "[CURTIDAS POST]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível atualizar a reação.",
      },
      {
        status: 500,
      },
    );
  }
}
