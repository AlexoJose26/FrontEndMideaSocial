import { NextRequest, NextResponse } from "next/server";

import {
  and,
  desc,
  eq,
  inArray,
  sql,
} from "drizzle-orm";

import { db } from "@/lib/db";

import {
  comentarios,
  curtidas,
  livros,
  partilhas,
  publicacoes,
  usuarios,
} from "@/lib/db/schema";

import { requireUser } from "@/lib/auth/require-user";

/* =========================================================
   GET /api/feed
   ========================================================= */

export async function GET(request: NextRequest) {
  try {
    const auth = await requireUser(request);

    if (!auth.user) {
      return NextResponse.json(
        {
          success: false,
          message: auth.error || "Não autenticado.",
          posts: [],
          feed: [],
        },
        {
          status: auth.status || 401,
          headers: {
            "Cache-Control": "no-store",
          },
        },
      );
    }

    /* =======================================================
       PAGINAÇÃO
       ======================================================= */

    const params =
      request.nextUrl.searchParams;

    const offsetRaw = Number(
      params.get("offset") ?? "0",
    );

    const limitRaw = Number(
      params.get("limit") ?? "10",
    );

    const offset = Math.max(
      Number.isFinite(offsetRaw)
        ? Math.floor(offsetRaw)
        : 0,
      0,
    );

    const limit = Math.min(
      Math.max(
        Number.isFinite(limitRaw)
          ? Math.floor(limitRaw)
          : 10,
        1,
      ),
      50,
    );

    /* =======================================================
       PUBLICAÇÕES
       ======================================================= */

    const posts = await db
      .select({
        id: publicacoes.id,
        usuarioId: publicacoes.usuarioId,
        livroId: publicacoes.livroId,
        conteudo: publicacoes.conteudo,
        tipo: publicacoes.tipo,
        createdAt: publicacoes.createdAt,
        updatedAt: publicacoes.updatedAt,

        usuario: {
          id: usuarios.id,
          nome: usuarios.nome,
          fotoPerfil: usuarios.fotoPerfil,
        },

        livro: {
          id: livros.id,
          titulo: livros.titulo,
          autor: livros.autor,
          capa: livros.capa,
        },
      })
      .from(publicacoes)

      .innerJoin(
        usuarios,
        eq(
          publicacoes.usuarioId,
          usuarios.id,
        ),
      )

      .leftJoin(
        livros,
        eq(
          publicacoes.livroId,
          livros.id,
        ),
      )

      .orderBy(
        desc(publicacoes.createdAt),
      )

      .limit(limit)
      .offset(offset);

    /* =======================================================
       SEM PUBLICAÇÕES
       ======================================================= */

    if (posts.length === 0) {
      return NextResponse.json(
        {
          success: true,
          posts: [],
          feed: [],
          hasMore: false,
          offset,
          limit,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "no-store",
          },
        },
      );
    }

    /* =======================================================
       IDS
       ======================================================= */

    const postIds = posts.map(
      (post) => post.id,
    );

    /* =======================================================
       CONSULTAS AGRUPADAS
       ======================================================= */

    const [
      likesCounts,
      commentsCounts,
      sharesCounts,
      myLikes,
    ] = await Promise.all([
      /* -----------------------------------------------------
         REAÇÕES
         ----------------------------------------------------- */

      db
        .select({
          publicacaoId:
            curtidas.publicacaoId,

          count: sql<number>`
            count(*)::int
          `,
        })
        .from(curtidas)
        .where(
          inArray(
            curtidas.publicacaoId,
            postIds,
          ),
        )
        .groupBy(
          curtidas.publicacaoId,
        ),

      /* -----------------------------------------------------
         COMENTÁRIOS
         ----------------------------------------------------- */

      db
        .select({
          publicacaoId:
            comentarios.publicacaoId,

          count: sql<number>`
            count(*)::int
          `,
        })
        .from(comentarios)
        .where(
          inArray(
            comentarios.publicacaoId,
            postIds,
          ),
        )
        .groupBy(
          comentarios.publicacaoId,
        ),

      /* -----------------------------------------------------
         PARTILHAS
         ----------------------------------------------------- */

      db
        .select({
          publicacaoId:
            partilhas.publicacaoId,

          count: sql<number>`
            count(*)::int
          `,
        })
        .from(partilhas)
        .where(
          inArray(
            partilhas.publicacaoId,
            postIds,
          ),
        )
        .groupBy(
          partilhas.publicacaoId,
        ),

      /* -----------------------------------------------------
         REAÇÕES DO UTILIZADOR
         ----------------------------------------------------- */

      db
        .select({
          publicacaoId:
            curtidas.publicacaoId,

          tipo: curtidas.tipo,
        })
        .from(curtidas)
        .where(
          and(
            eq(
              curtidas.usuarioId,
              auth.user.id,
            ),

            inArray(
              curtidas.publicacaoId,
              postIds,
            ),
          ),
        ),
    ]);

    /* =======================================================
       MAPAS
       ======================================================= */

    const likesMap = new Map<
      string,
      number
    >();

    for (const item of likesCounts) {
      likesMap.set(
        item.publicacaoId,
        Number(item.count ?? 0),
      );
    }

    const commentsMap = new Map<
      string,
      number
    >();

    for (const item of commentsCounts) {
      commentsMap.set(
        item.publicacaoId,
        Number(item.count ?? 0),
      );
    }

    const sharesMap = new Map<
      string,
      number
    >();

    for (const item of sharesCounts) {
      sharesMap.set(
        item.publicacaoId,
        Number(item.count ?? 0),
      );
    }

    const myReactionsMap = new Map<
      string,
      string
    >();

    for (const item of myLikes) {
      myReactionsMap.set(
        item.publicacaoId,
        item.tipo,
      );
    }

    /* =======================================================
       ENRIQUECER FEED
       ======================================================= */

    const enriched = posts.map(
      (post) => {
        const myReaction =
          myReactionsMap.get(
            post.id,
          ) ?? null;

        return {
          ...post,

          estatisticas: {
            curtidas:
              likesMap.get(
                post.id,
              ) ?? 0,

            comentarios:
              commentsMap.get(
                post.id,
              ) ?? 0,

            partilhas:
              sharesMap.get(
                post.id,
              ) ?? 0,
          },

          likedByMe:
            myReaction !== null,

          myReaction,
        };
      },
    );

    /* =======================================================
       RESPOSTA
       ======================================================= */

    return NextResponse.json(
      {
        success: true,

        posts: enriched,

        feed: enriched,

        hasMore:
          enriched.length === limit,

        offset,

        limit,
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
      "[FEED GET]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível carregar o feed.",
        posts: [],
        feed: [],
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}

/* =========================================================
   POST /api/feed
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

    const conteudo =
      String(
        body?.conteudo ?? "",
      ).trim();

    const tipo =
      String(
        body?.tipo ?? "texto",
      ).trim();

    const livroId =
      body?.livroId
        ? String(
            body.livroId,
          ).trim()
        : null;

    /* =======================================================
       VALIDAÇÃO DO CONTEÚDO
       ======================================================= */

    if (!conteudo) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O conteúdo da publicação é obrigatório.",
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
            "A publicação não pode ultrapassar 10000 caracteres.",
        },
        {
          status: 400,
        },
      );
    }

    /* =======================================================
       VALIDAÇÃO DO TIPO
       ======================================================= */

    const tiposValidos =
      [
        "texto",
        "livro",
        "leitura",
        "critica",
      ] as const;

    if (
      !tiposValidos.includes(
        tipo as (typeof tiposValidos)[number],
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Tipo de publicação inválido.",
        },
        {
          status: 400,
        },
      );
    }

    /* =======================================================
       VALIDAÇÃO DO LIVRO
       ======================================================= */

    if (livroId) {
      const [livro] =
        await db
          .select({
            id: livros.id,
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
    }

    /* =======================================================
       CRIAR
       ======================================================= */

    const [post] =
      await db
        .insert(publicacoes)
        .values({
          usuarioId:
            auth.user.id,

          livroId,

          conteudo,

          tipo:
            tipo as
              | "texto"
              | "livro"
              | "leitura"
              | "critica",
        })
        .returning();

    return NextResponse.json(
      {
        success: true,

        message:
          "Publicação criada com sucesso.",

        post,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error(
      "[FEED POST]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível criar a publicação.",
      },
      {
        status: 500,
      },
    );
  }
}
