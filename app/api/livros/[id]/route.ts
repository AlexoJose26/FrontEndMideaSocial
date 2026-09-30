import {
  NextRequest,
  NextResponse,
} from "next/server";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";

import {
  livros,
} from "@/lib/db/schema";

import { requireUser } from "@/lib/auth/require-user";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

/* =========================================================
   GET /api/livros/:id
   ========================================================= */

export async function GET(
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
          message: auth.error,
        },
        {
          status: auth.status,
        },
      );
    }

    const { id } =
      await context.params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O ID do livro é obrigatório.",
        },
        {
          status: 400,
        },
      );
    }

    const [livro] =
      await db
        .select()
        .from(livros)
        .where(
          eq(
            livros.id,
            id,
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

    return NextResponse.json({
      success: true,
      livro,
    });
  } catch (error) {
    console.error(
      "[LIVRO GET]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível obter o livro.",
      },
      {
        status: 500,
      },
    );
  }
}

/* =========================================================
   PATCH /api/livros/:id

   Permite atualizar os dados do livro.

   Útil principalmente para:
   - adicionar PDF
   - alterar PDF
   - remover PDF
   - atualizar informações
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
          message: auth.error,
        },
        {
          status: auth.status,
        },
      );
    }

    const { id } =
      await context.params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O ID do livro é obrigatório.",
        },
        {
          status: 400,
        },
      );
    }

    const [
      livroExistente,
    ] = await db
      .select()
      .from(livros)
      .where(
        eq(
          livros.id,
          id,
        ),
      )
      .limit(1);

    if (!livroExistente) {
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

    let body: Record<
      string,
      unknown
    >;

    try {
      body =
        await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message:
            "O corpo da requisição contém JSON inválido.",
        },
        {
          status: 400,
        },
      );
    }

    const dados: Partial<
      typeof livros.$inferInsert
    > = {};

    if (
      body.titulo !== undefined
    ) {
      const titulo =
        String(
          body.titulo ?? "",
        ).trim();

      if (!titulo) {
        return NextResponse.json(
          {
            success: false,
            message:
              "O título do livro não pode ficar vazio.",
          },
          {
            status: 400,
          },
        );
      }

      dados.titulo = titulo;
    }

    if (
      body.autor !== undefined
    ) {
      dados.autor =
        body.autor === null
          ? null
          : String(
              body.autor,
            ).trim() || null;
    }

    if (
      body.descricao !==
      undefined
    ) {
      dados.descricao =
        body.descricao === null
          ? null
          : String(
              body.descricao,
            ).trim() || null;
    }

    if (
      body.capa !== undefined
    ) {
      dados.capa =
        body.capa === null
          ? null
          : String(
              body.capa,
            ).trim() || null;
    }

    if (
      body.isbn !== undefined
    ) {
      dados.isbn =
        body.isbn === null
          ? null
          : String(
              body.isbn,
            ).trim() || null;
    }

    if (
      body.categoria !==
      undefined
    ) {
      dados.categoria =
        body.categoria === null
          ? null
          : String(
              body.categoria,
            ).trim() || null;
    }

    if (
      body.paginas !==
      undefined
    ) {
      const paginas =
        body.paginas === null ||
        body.paginas === ""
          ? null
          : Number(
              body.paginas,
            );

      if (
        paginas !== null &&
        (!Number.isFinite(
          paginas,
        ) ||
          paginas <= 0)
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "O número de páginas deve ser maior que zero.",
          },
          {
            status: 400,
          },
        );
      }

      dados.paginas =
        paginas === null
          ? null
          : Math.trunc(
              paginas,
            );
    }

    if (
      body.publicadoEm !==
      undefined
    ) {
      if (
        body.publicadoEm ===
          null ||
        body.publicadoEm ===
          ""
      ) {
        dados.publicadoEm =
          null;
      } else {
        const data =
          new Date(
            String(
              body.publicadoEm,
            ),
          );

        if (
          Number.isNaN(
            data.getTime(),
          )
        ) {
          return NextResponse.json(
            {
              success: false,
              message:
                "A data de publicação é inválida.",
            },
            {
              status: 400,
            },
          );
        }

        dados.publicadoEm =
          data;
      }
    }

    /* =====================================================
       PDF
       ===================================================== */

    if (
      body.pdfUrl !==
      undefined
    ) {
      const pdfUrl =
        body.pdfUrl === null
          ? null
          : String(
              body.pdfUrl,
            ).trim() || null;

      if (
        pdfUrl &&
        !/^https?:\/\//i.test(
          pdfUrl,
        ) &&
        !pdfUrl.startsWith(
          "/api/",
        )
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "A URL do PDF deve ser uma URL HTTP/HTTPS ou uma rota interna.",
          },
          {
            status: 400,
          },
        );
      }

      dados.pdfUrl =
        pdfUrl;
    }

    if (
      body.pdfNome !==
      undefined
    ) {
      dados.pdfNome =
        body.pdfNome === null
          ? null
          : String(
              body.pdfNome,
            ).trim() || null;
    }

    if (
      Object.keys(dados)
        .length === 0
    ) {
      return NextResponse.json({
        success: true,
        message:
          "Nenhuma alteração foi enviada.",
        livro: livroExistente,
      });
    }

    dados.updatedAt =
      new Date();

    const [livroAtualizado] =
      await db
        .update(livros)
        .set(dados)
        .where(
          eq(
            livros.id,
            id,
          ),
        )
        .returning();

    return NextResponse.json({
      success: true,
      message:
        "Livro atualizado com sucesso.",
      livro:
        livroAtualizado,
    });
  } catch (error) {
    console.error(
      "[LIVRO PATCH]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível atualizar o livro.",
      },
      {
        status: 500,
      },
    );
  }
}

/* =========================================================
   DELETE /api/livros/:id

   Remove o livro.

   Atenção:
   a relação com estantes/publicações/críticas
   depende das regras onDelete definidas no schema.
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
          message: auth.error,
        },
        {
          status: auth.status,
        },
      );
    }

    const { id } =
      await context.params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O ID do livro é obrigatório.",
        },
        {
          status: 400,
        },
      );
    }

    const [
      livroExistente,
    ] = await db
      .select()
      .from(livros)
      .where(
        eq(
          livros.id,
          id,
        ),
      )
      .limit(1);

    if (!livroExistente) {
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

    await db
      .delete(livros)
      .where(
        eq(
          livros.id,
          id,
        ),
      );

    return NextResponse.json({
      success: true,
      message:
        "Livro removido com sucesso.",
    });
  } catch (error) {
    console.error(
      "[LIVRO DELETE]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível remover o livro.",
      },
      {
        status: 500,
      },
    );
  }
}
