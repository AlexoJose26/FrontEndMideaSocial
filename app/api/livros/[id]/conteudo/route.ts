import { NextRequest, NextResponse } from "next/server";

import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";

import {
  estantes,
  livros,
} from "@/lib/db/schema";

import { requireUser } from "@/lib/auth/require-user";

type Params = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  request: NextRequest,
  { params }: Params,
) {
  try {
    const auth = await requireUser(request);

    if (!auth?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          message: "Sessão expirada ou inválida.",
        },
        {
          status: 401,
        },
      );
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "ID do livro não informado.",
        },
        {
          status: 400,
        },
      );
    }

    const resultado = await db
      .select({
        estante: estantes,
        livro: livros,
      })
      .from(estantes)
      .innerJoin(
        livros,
        eq(
          estantes.livroId,
          livros.id,
        ),
      )
      .where(
        and(
          eq(
            estantes.usuarioId,
            auth.user.id,
          ),
          eq(
            estantes.livroId,
            id,
          ),
        ),
      )
      .limit(1);

    if (resultado.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Este livro não está na tua estante.",
        },
        {
          status: 404,
        },
      );
    }

    const registro = resultado[0];

    const livro = registro.livro;
    const estante = registro.estante;

    const pdfUrl =
      typeof livro.pdfUrl === "string" &&
      livro.pdfUrl.trim().length > 0
        ? livro.pdfUrl
        : null;

    const pdfNome =
      typeof livro.pdfNome === "string" &&
      livro.pdfNome.trim().length > 0
        ? livro.pdfNome
        : null;

    /*
     * IMPORTANTE:
     *
     * Livro sem PDF NÃO é erro.
     * A página da estante precisa receber 200
     * para conseguir mostrar o botão "Adicionar PDF".
     */
    if (!pdfUrl) {
      return NextResponse.json(
        {
          success: true,

          disponivel: false,

          tipo: null,

          titulo: livro.titulo ?? null,

          autor: livro.autor ?? null,

          pdfUrl: null,

          pdfNome: null,

          conteudo: null,

          paginas: [],

          totalPaginas: 0,

          fonte: "BookNook",

          mensagem:
            "Este livro está na tua estante, mas ainda não possui um PDF disponível para leitura.",

          estante: {
            id: estante.id,
            livroId: estante.livroId,
            status: estante.status,
            progresso: estante.progresso ?? 0,
          },
        },
        {
          status: 200,
        },
      );
    }

    /*
     * Livro com PDF.
     */
    return NextResponse.json(
      {
        success: true,

        disponivel: true,

        tipo: "pdf",

        titulo: livro.titulo ?? null,

        autor: livro.autor ?? null,

        pdfUrl,

        pdfNome,

        conteudo: null,

        paginas: [],

        totalPaginas: 0,

        fonte: "BookNook PDF",

        mensagem: null,

        estante: {
          id: estante.id,
          livroId: estante.livroId,
          status: estante.status,
          progresso: estante.progresso ?? 0,
        },
      },
      {
        status: 200,
      },
    );
  } catch (error) {
    console.error(
      "Erro ao carregar conteúdo do livro:",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível carregar o conteúdo do livro.",
      },
      {
        status: 500,
      },
    );
  }
}
