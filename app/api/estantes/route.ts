import { NextRequest, NextResponse } from "next/server";

import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";

import {
  estantes,
  livros,
} from "@/lib/db/schema";

import { requireUser } from "@/lib/auth/require-user";

const statuses = [
  "quero_ler",
  "lendo",
  "lido",
] as const;

type EstanteStatus =
  (typeof statuses)[number];

function normalizarNumero(
  value: unknown,
  fallback: number | null = null,
) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return fallback;
  }

  const numero = Number(value);

  if (!Number.isFinite(numero)) {
    return fallback;
  }

  return numero;
}

function limitarProgresso(
  value: unknown,
  fallback = 0,
) {
  const numero = normalizarNumero(
    value,
    fallback,
  );

  return Math.min(
    100,
    Math.max(0, numero ?? fallback),
  );
}

function normalizarNota(
  value: unknown,
) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const numero = Number(value);

  if (!Number.isFinite(numero)) {
    return null;
  }

  return Math.min(
    10,
    Math.max(0, numero),
  );
}

function statusValido(
  value: unknown,
): value is EstanteStatus {
  return (
    typeof value === "string" &&
    statuses.includes(
      value as EstanteStatus,
    )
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
      return NextResponse.json(
        {
          success: false,
          message: auth.error,
        },
        {
          status: auth.status,
        },
      );
    }

    const status =
      request.nextUrl.searchParams.get(
        "status",
      );

    const conditions = [
      eq(
        estantes.usuarioId,
        auth.user.id,
      ),
    ];

    if (
      status &&
      statusValido(status)
    ) {
      conditions.push(
        eq(
          estantes.status,
          status,
        ),
      );
    }

    const resultado =
      await db
        .select({
          id: estantes.id,
          usuarioId:
            estantes.usuarioId,
          livroId:
            estantes.livroId,
          status:
            estantes.status,
          progresso:
            estantes.progresso,
          nota:
            estantes.nota,
          createdAt:
            estantes.createdAt,
          updatedAt:
            estantes.updatedAt,

          livro: {
            id: livros.id,
            titulo:
              livros.titulo,
            autor:
              livros.autor,
            descricao:
              livros.descricao,
            capa:
              livros.capa,
            googleBooksId:
              livros.googleBooksId,
            isbn:
              livros.isbn,
            categoria:
              livros.categoria,
            paginas:
              livros.paginas,
            publicadoEm:
              livros.publicadoEm,
          },
        })
        .from(estantes)
        .leftJoin(
          livros,
          eq(
            estantes.livroId,
            livros.id,
          ),
        )
        .where(
          and(...conditions),
        );

    return NextResponse.json({
      success: true,
      estantes: resultado,
    });
  } catch (error) {
    console.error(
      "[ESTANTES GET]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível obter a estante.",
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
          message: auth.error,
        },
        {
          status: auth.status,
        },
      );
    }

    const body =
      await request.json();

    const livroId =
      String(
        body?.livroId ?? "",
      ).trim();

    const statusRecebido =
      String(
        body?.status ??
          "quero_ler",
      ).trim();

    if (!livroId) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O livro é obrigatório.",
        },
        {
          status: 400,
        },
      );
    }

    if (
      !statusValido(
        statusRecebido,
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Status da estante inválido.",
        },
        {
          status: 400,
        },
      );
    }

    const status =
      statusRecebido;

    /* =====================================================
       CONFIRMAR QUE O LIVRO EXISTE
    ====================================================== */

    const [livro] =
      await db
        .select({
          id: livros.id,
          titulo:
            livros.titulo,
          autor:
            livros.autor,
          capa:
            livros.capa,
          googleBooksId:
            livros.googleBooksId,
        })
        .from(livros)
        .where(
          eq(
            livros.id,
            livroId,
          ),
        )
        .limit(1);

    if (!livro) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Livro não encontrado.",
        },
        {
          status: 404,
        },
      );
    }

    /* =====================================================
       NORMALIZAR PROGRESSO
    ====================================================== */

    let progresso =
      limitarProgresso(
        body?.progresso,
        0,
      );

    if (status === "quero_ler") {
      progresso = 0;
    }

    if (status === "lido") {
      progresso = 100;
    }

    const nota =
      normalizarNota(
        body?.nota,
      );

    /* =====================================================
       PROCURAR ESTANTE EXISTENTE
    ====================================================== */

    const [existente] =
      await db
        .select()
        .from(estantes)
        .where(
          and(
            eq(
              estantes.usuarioId,
              auth.user.id,
            ),
            eq(
              estantes.livroId,
              livroId,
            ),
          ),
        )
        .limit(1);

    /* =====================================================
       ATUALIZAR ESTANTE
    ====================================================== */

    if (existente) {
      const [updated] =
        await db
          .update(estantes)
          .set({
            status,

            progresso,

            nota:
              body?.nota !==
              undefined
                ? nota
                : existente.nota,

            updatedAt:
              new Date(),
          })
          .where(
            eq(
              estantes.id,
              existente.id,
            ),
          )
          .returning();

      return NextResponse.json({
        success: true,
        created: false,
        message:
          status === "lendo"
            ? "Livro marcado como a ler."
            : status === "lido"
              ? "Leitura concluída."
              : "Livro guardado em quero ler.",
        estante: updated?.[0] ??
          null,
        livro,
      });
    }

    /* =====================================================
       CRIAR NOVA ESTANTE
    ====================================================== */

    const [estante] =
      await db
        .insert(estantes)
        .values({
          usuarioId:
            auth.user.id,
          livroId,
          status,
          progresso,
          nota,
        })
        .returning();

    return NextResponse.json(
      {
        success: true,
        created: true,
        message:
          "Livro adicionado à estante.",
        estante,
        livro,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error(
      "[ESTANTES POST]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível atualizar a estante.",
      },
      {
        status: 500,
      },
    );
  }
}
