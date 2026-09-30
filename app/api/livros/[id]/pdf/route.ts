import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  estantes,
  livros,
} from "@/lib/db/schema";

import { requireUser } from "@/lib/auth/require-user";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB

function normalizarNomeArquivo(nome: string) {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function obterExtensao(nome: string) {
  return path.extname(nome).toLowerCase();
}

function ehPdf(file: File) {
  const extensao = obterExtensao(file.name);

  return (
    file.type === "application/pdf" ||
    extensao === ".pdf"
  );
}

function construirNomePdf(nomeOriginal: string) {
  const nomeLimpo = normalizarNomeArquivo(nomeOriginal);

  if (!nomeLimpo) {
    return "livro.pdf";
  }

  if (obterExtensao(nomeLimpo) !== ".pdf") {
    return `${nomeLimpo}.pdf`;
  }

  return nomeLimpo;
}

function caminhoArquivoLocal(
  livroId: string,
  nomeArquivo: string,
) {
  const pastaPublica = path.join(
    process.cwd(),
    "public",
  );

  const pastaLivros = path.join(
    pastaPublica,
    "uploads",
    "livros",
    livroId,
  );

  const caminhoCompleto = path.join(
    pastaLivros,
    nomeArquivo,
  );

  return {
    pastaPublica,
    pastaLivros,
    caminhoCompleto,
  };
}

function verificarCaminhoSeguro(
  caminhoCompleto: string,
  raizPublica: string,
) {
  const caminhoNormalizado = path.resolve(
    caminhoCompleto,
  );

  const raizNormalizada = path.resolve(
    raizPublica,
  );

  return (
    caminhoNormalizado === raizNormalizada ||
    caminhoNormalizado.startsWith(
      `${raizNormalizada}${path.sep}`,
    )
  );
}

async function apagarArquivoLocal(
  pdfUrl: string | null | undefined,
) {
  if (!pdfUrl) {
    return;
  }

  if (!pdfUrl.startsWith("/uploads/")) {
    return;
  }

  const caminhoRelativo = pdfUrl.replace(
    /^\/+/,
    "",
  );

  const caminhoCompleto = path.join(
    process.cwd(),
    "public",
    caminhoRelativo,
  );

  const raizPublica = path.join(
    process.cwd(),
    "public",
  );

  if (
    !verificarCaminhoSeguro(
      caminhoCompleto,
      raizPublica,
    )
  ) {
    return;
  }

  try {
    await fs.unlink(caminhoCompleto);
  } catch {
    // O arquivo pode já não existir.
  }
}

export async function POST(
  request: NextRequest,
  context: {
    params: Promise<{
      id: string;
    }>;
  },
) {
  try {
    const auth = await requireUser(request);

    if (!auth.ok) {
      return NextResponse.json(
        {
          success: false,
          message: "Não autenticado.",
        },
        {
          status: 401,
        },
      );
    }

    const { id: livroId } = await context.params;

    if (!livroId) {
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

    /*
     * O utilizador só pode enviar PDF para um livro
     * que esteja na sua própria estante.
     */
    const [registroEstante] = await db
      .select({
        estanteId: estantes.id,
        livroId: estantes.livroId,
        status: estantes.status,
      })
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

    if (!registroEstante) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Este livro precisa estar na tua estante antes de receber um PDF.",
        },
        {
          status: 404,
        },
      );
    }

    const [livroAtual] = await db
      .select({
        id: livros.id,
        titulo: livros.titulo,
        pdfUrl: livros.pdfUrl,
        pdfNome: livros.pdfNome,
      })
      .from(livros)
      .where(eq(livros.id, livroId))
      .limit(1);

    if (!livroAtual) {
      return NextResponse.json(
        {
          success: false,
          message: "Livro não encontrado.",
        },
        {
          status: 404,
        },
      );
    }

    const formData = await request.formData();

    const arquivo = formData.get("file");

    if (!(arquivo instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Nenhum arquivo PDF foi enviado.",
        },
        {
          status: 400,
        },
      );
    }

    if (arquivo.size <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "O arquivo enviado está vazio.",
        },
        {
          status: 400,
        },
      );
    }

    if (arquivo.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O PDF não pode ultrapassar 100 MB.",
        },
        {
          status: 413,
        },
      );
    }

    if (!ehPdf(arquivo)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O arquivo precisa estar no formato PDF.",
        },
        {
          status: 400,
        },
      );
    }

    /*
     * Nome seguro para armazenamento.
     */
    const nomePdf = construirNomePdf(
      arquivo.name,
    );

    /*
     * Em desenvolvimento/local:
     *
     * public/uploads/livros/<livroId>/<arquivo>.pdf
     *
     * Em produção na Vercel, o filesystem local
     * não deve ser usado como armazenamento permanente.
     *
     * Para produção, configure Vercel Blob através
     * de BLOB_READ_WRITE_TOKEN.
     */
    const blobToken =
      process.env.BLOB_READ_WRITE_TOKEN;

    /*
     * ============================================================
     * VERCEL BLOB
     * ============================================================
     */
    if (blobToken) {
      try {
        const { put, del } = await import(
          "@vercel/blob"
        );

        const nomeBlob =
          `livros/${livroId}/${Date.now()}-${nomePdf}`;

        const blob = await put(
          nomeBlob,
          arquivo,
          {
            access: "public",
            token: blobToken,
            contentType:
              "application/pdf",
            addRandomSuffix: false,
          },
        );

        /*
         * Remove o PDF anterior quando ele também
         * estiver armazenado no Vercel Blob.
         */
        if (
          livroAtual.pdfUrl &&
          !livroAtual.pdfUrl.startsWith(
            "/uploads/",
          )
        ) {
          try {
            await del(
              livroAtual.pdfUrl,
              {
                token: blobToken,
              },
            );
          } catch {
            // Não impedir o novo upload por causa
            // de falha ao remover o arquivo antigo.
          }
        }

        await db
          .update(livros)
          .set({
            pdfUrl: blob.url,
            pdfNome: arquivo.name,
          })
          .where(eq(livros.id, livroId));

        return NextResponse.json(
          {
            success: true,
            message:
              "PDF enviado com sucesso.",
            pdfUrl: blob.url,
            pdfNome: arquivo.name,
            livro: {
              id: livroAtual.id,
              titulo: livroAtual.titulo,
            },
          },
          {
            status: 200,
          },
        );
      } catch (error) {
        console.error(
          "[PDF] Erro no Vercel Blob:",
          error,
        );

        return NextResponse.json(
          {
            success: false,
            message:
              "Não foi possível armazenar o PDF.",
          },
          {
            status: 500,
          },
        );
      }
    }

    /*
     * ============================================================
     * ARMAZENAMENTO LOCAL
     * ============================================================
     *
     * Usado quando BLOB_READ_WRITE_TOKEN não está
     * configurado.
     */
    const { pastaLivros, caminhoCompleto } =
      caminhoArquivoLocal(
        livroId,
        `${Date.now()}-${nomePdf}`,
      );

    const raizPublica = path.join(
      process.cwd(),
      "public",
    );

    if (
      !verificarCaminhoSeguro(
        caminhoCompleto,
        raizPublica,
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Caminho de armazenamento inválido.",
        },
        {
          status: 400,
        },
      );
    }

    await fs.mkdir(
      pastaLivros,
      {
        recursive: true,
      },
    );

    const buffer = Buffer.from(
      await arquivo.arrayBuffer(),
    );

    await fs.writeFile(
      caminhoCompleto,
      buffer,
    );

    /*
     * Remove o PDF local anterior depois de
     * armazenar o novo.
     */
    await apagarArquivoLocal(
      livroAtual.pdfUrl,
    );

    const nomeArquivoFinal =
      path.basename(caminhoCompleto);

    const pdfUrl =
      `/uploads/livros/${encodeURIComponent(
        livroId,
      )}/${encodeURIComponent(
        nomeArquivoFinal,
      )}`;

    try {
      await db
        .update(livros)
        .set({
          pdfUrl,
          pdfNome: arquivo.name,
        })
        .where(eq(livros.id, livroId));
    } catch (error) {
      /*
       * Se o banco falhar, remove o arquivo que
       * acabamos de gravar para evitar ficheiros órfãos.
       */
      try {
        await fs.unlink(caminhoCompleto);
      } catch {
        // Ignorar falha de limpeza.
      }

      throw error;
    }

    return NextResponse.json(
      {
        success: true,
        message:
          "PDF enviado com sucesso.",
        pdfUrl,
        pdfNome: arquivo.name,
        armazenamento: "local",
        livro: {
          id: livroAtual.id,
          titulo: livroAtual.titulo,
        },
      },
      {
        status: 200,
      },
    );
  } catch (error) {
    console.error(
      "[POST /api/livros/[id]/pdf]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Erro interno ao enviar o PDF.",
      },
      {
        status: 500,
      },
    );
  }
}
