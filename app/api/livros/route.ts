import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq, ilike } from "drizzle-orm";
import { db } from "@/lib/db";
import { livros } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/require-user";

function normalizarTexto(value: unknown): string | null {
if (value === undefined || value === null) {
return null;
}

const texto = String(value).trim();

return texto || null;
}

function normalizarNumero(value: unknown): number | null {
if (
value === undefined ||
value === null ||
value === ""
) {
return null;
}

const numero = Number(value);

return Number.isFinite(numero) ? numero : null;
}

function normalizarData(value: unknown): Date | null {
if (
value === undefined ||
value === null ||
value === ""
) {
return null;
}

const data = new Date(String(value));

return Number.isNaN(data.getTime()) ? null : data;
}

export async function GET(request: NextRequest) {
try {
const auth = await requireUser(request);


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

const params = request.nextUrl.searchParams;

const busca =
  params.get("search")?.trim() ||
  params.get("q")?.trim() ||
  params.get("titulo")?.trim() ||
  "";

const limitRaw = Number(
  params.get("limit") ?? "20",
);

const limit = Math.min(
  Math.max(
    Number.isFinite(limitRaw)
      ? Math.trunc(limitRaw)
      : 20,
    1,
  ),
  50,
);

const resultado = busca
  ? await db
      .select()
      .from(livros)
      .where(
        ilike(
          livros.titulo,
          `%${busca}%`,
        ),
      )
      .orderBy(
        asc(livros.titulo),
      )
      .limit(limit)
  : await db
      .select()
      .from(livros)
      .orderBy(
        asc(livros.titulo),
      )
      .limit(limit);

return NextResponse.json(
  {
    success: true,
    livros: resultado,
    total: resultado.length,
    busca: busca || null,
  },
  {
    status: 200,
  },
);


} catch (error) {
console.error("[LIVROS GET]", error);


return NextResponse.json(
  {
    success: false,
    message:
      "Não foi possível obter os livros.",
  },
  {
    status: 500,
  },
);


}
}

export async function POST(request: NextRequest) {
try {
const auth = await requireUser(request);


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

let body: Record<string, unknown>;

try {
  body = await request.json();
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

const titulo = String(
  body?.titulo ?? "",
).trim();

if (!titulo) {
  return NextResponse.json(
    {
      success: false,
      message:
        "O título do livro é obrigatório.",
    },
    {
      status: 400,
    },
  );
}

const googleBooksId =
  normalizarTexto(
    body?.googleBooksId,
  );

const autor =
  normalizarTexto(body?.autor);

const descricao =
  normalizarTexto(
    body?.descricao,
  );

const capa =
  normalizarTexto(body?.capa);

const isbn =
  normalizarTexto(body?.isbn);

const categoria =
  normalizarTexto(
    body?.categoria,
  );

const paginas =
  normalizarNumero(
    body?.paginas,
  );

const publicadoEm =
  normalizarData(
    body?.publicadoEm,
  );

const pdfUrl =
  normalizarTexto(
    body?.pdfUrl,
  );

const pdfNome =
  normalizarTexto(
    body?.pdfNome,
  );

if (
  pdfUrl &&
  !/^https?:\/\//i.test(pdfUrl) &&
  !pdfUrl.startsWith("/api/") &&
  !pdfUrl.startsWith("/uploads/")
) {
  return NextResponse.json(
    {
      success: false,
      message:
        "A URL do PDF deve ser uma URL HTTP/HTTPS ou uma rota interna da aplicação.",
    },
    {
      status: 400,
    },
  );
}

if (googleBooksId) {
  const [existenteGoogle] =
    await db
      .select()
      .from(livros)
      .where(
        eq(
          livros.googleBooksId,
          googleBooksId,
        ),
      )
      .limit(1);

  if (existenteGoogle) {
    return NextResponse.json(
      {
        success: true,
        created: false,
        message:
          "O livro já existe no BookNook.",
        livro: existenteGoogle,
      },
      {
        status: 200,
      },
    );
  }
}

if (!googleBooksId && autor) {
  const existentes =
    await db
      .select()
      .from(livros)
      .where(
        and(
          ilike(
            livros.titulo,
            titulo,
          ),
          ilike(
            livros.autor,
            autor,
          ),
        ),
      )
      .limit(1);

  if (existentes.length > 0) {
    return NextResponse.json(
      {
        success: true,
        created: false,
        message:
          "Este livro já existe no BookNook.",
        livro: existentes[0],
      },
      {
        status: 200,
      },
    );
  }
}

const [livro] =
  await db
    .insert(livros)
    .values({
      googleBooksId,
      titulo,
      autor,
      descricao,
      capa,
      isbn,
      categoria,
      paginas,
      publicadoEm,
      pdfUrl,
      pdfNome,
    })
    .returning();

if (!livro) {
  return NextResponse.json(
    {
      success: false,
      message:
        "Não foi possível criar o livro.",
    },
    {
      status: 500,
    },
  );
}

return NextResponse.json(
  {
    success: true,
    created: true,
    message:
      "Livro criado com sucesso.",
    livro,
  },
  {
    status: 201,
  },
);


} catch (error) {
console.error("[LIVROS POST]", error);


return NextResponse.json(
  {
    success: false,
    message:
      "Não foi possível criar o livro.",
  },
  {
    status: 500,
  },
);


}
}
