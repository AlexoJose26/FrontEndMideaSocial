import { NextRequest, NextResponse } from "next/server";

import { asc, eq, ilike } from "drizzle-orm";

import { db } from "@/lib/db";

import { usuarios } from "@/lib/db/schema";

import { requireUser } from "@/lib/auth/require-user";

/**
 * GET /api/usuarios
 *
 * Permite pesquisar/listar usuários autenticados.
 *
 * Exemplos:
 * /api/usuarios
 * /api/usuarios?q=alexo
 * /api/usuarios?q=alexo&limit=10
 */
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

    const searchParams =
      request.nextUrl.searchParams;

    const busca =
      searchParams.get("q")?.trim() ?? "";

    const limitRaw = Number(
      searchParams.get("limit") ?? "20",
    );

    const limit = Math.min(
      Math.max(
        Number.isFinite(limitRaw)
          ? limitRaw
          : 20,
        1,
      ),
      50,
    );

    const query = db
      .select({
        id: usuarios.id,
        nome: usuarios.nome,
        email: usuarios.email,
        fotoPerfil: usuarios.fotoPerfil,
        bio: usuarios.bio,
        createdAt: usuarios.createdAt,
        updatedAt: usuarios.updatedAt,
      })
      .from(usuarios);

    const resultado = busca
      ? await query
          .where(
            ilike(
              usuarios.nome,
              `%${busca}%`,
            ),
          )
          .orderBy(
            asc(usuarios.nome),
          )
          .limit(limit)
      : await query
          .orderBy(
            asc(usuarios.nome),
          )
          .limit(limit);

    return NextResponse.json({
      success: true,
      users: resultado,
    });
  } catch (error) {
    console.error(
      "[USUARIOS GET]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível obter os utilizadores.",
      },
      { status: 500 },
    );
  }
}

/**
 * PATCH /api/usuarios
 *
 * Atualiza o perfil do usuário autenticado.
 *
 * Campos aceitos:
 * - nome
 * - bio
 * - fotoPerfil
 *
 * O usuário não pode alterar:
 * - id
 * - email
 * - senhaHash
 * - createdAt
 */
export async function PATCH(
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

    const usuarioId = auth.user.id;

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Corpo da requisição inválido.",
        },
        { status: 400 },
      );
    }

    if (
      !body ||
      typeof body !== "object"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Dados inválidos.",
        },
        { status: 400 },
      );
    }

    const dados = body as Record<
      string,
      unknown
    >;

    /*
     * Nome
     */
    let nome: string | undefined;

    if (
      Object.prototype.hasOwnProperty.call(
        dados,
        "nome",
      )
    ) {
      if (
        typeof dados.nome !== "string"
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "O nome deve ser um texto.",
          },
          { status: 400 },
        );
      }

      nome = dados.nome.trim();

      if (nome.length < 3) {
        return NextResponse.json(
          {
            success: false,
            message:
              "O nome deve ter pelo menos 3 caracteres.",
          },
          { status: 400 },
        );
      }

      if (nome.length > 120) {
        return NextResponse.json(
          {
            success: false,
            message:
              "O nome não pode ultrapassar 120 caracteres.",
          },
          { status: 400 },
        );
      }
    }

    /*
     * Bio
     */
    let bio: string | null | undefined;

    if (
      Object.prototype.hasOwnProperty.call(
        dados,
        "bio",
      )
    ) {
      if (
        dados.bio !== null &&
        typeof dados.bio !== "string"
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "A bio deve ser um texto.",
          },
          { status: 400 },
        );
      }

      bio =
        dados.bio === null
          ? null
          : dados.bio.trim();

      if (
        typeof bio === "string" &&
        bio.length > 1000
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "A bio não pode ultrapassar 1000 caracteres.",
          },
          { status: 400 },
        );
      }
    }

    /*
     * Foto de perfil
     *
     * A API aceita:
     *
     * fotoPerfil: "..."
     *
     * ou:
     *
     * fotoPerfil: null
     *
     * A imagem pode ser enviada como data URL/base64,
     * caminho local suportado pela aplicação ou URL,
     * dependendo da forma como o frontend está armazenando
     * a foto.
     */
    let fotoPerfil:
      | string
      | null
      | undefined;

    if (
      Object.prototype.hasOwnProperty.call(
        dados,
        "fotoPerfil",
      )
    ) {
      if (
        dados.fotoPerfil !== null &&
        typeof dados.fotoPerfil !== "string"
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "A foto de perfil deve ser um texto ou nula.",
          },
          { status: 400 },
        );
      }

      fotoPerfil =
        dados.fotoPerfil === null
          ? null
          : dados.fotoPerfil.trim();

      if (
        typeof fotoPerfil === "string" &&
        fotoPerfil.length > 5_000_000
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "A imagem de perfil é demasiado grande.",
          },
          { status: 400 },
        );
      }
    }

    /*
     * Verifica se existe alguma alteração.
     */
    if (
      nome === undefined &&
      bio === undefined &&
      fotoPerfil === undefined
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Nenhum dado foi enviado para atualização.",
        },
        { status: 400 },
      );
    }

    /*
     * Monta somente os campos enviados.
     */
    const atualizacao: {
      nome?: string;
      bio?: string | null;
      fotoPerfil?: string | null;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if (nome !== undefined) {
      atualizacao.nome = nome;
    }

    if (bio !== undefined) {
      atualizacao.bio = bio;
    }

    if (fotoPerfil !== undefined) {
      atualizacao.fotoPerfil =
        fotoPerfil;
    }

    /*
     * Atualiza somente o usuário autenticado.
     */
    const [usuarioAtualizado] =
      await db
        .update(usuarios)
        .set(atualizacao)
        .where(eq(usuarios.id, usuarioId))
        .returning({
          id: usuarios.id,
          nome: usuarios.nome,
          email: usuarios.email,
          fotoPerfil:
            usuarios.fotoPerfil,
          bio: usuarios.bio,
          createdAt:
            usuarios.createdAt,
          updatedAt:
            usuarios.updatedAt,
        });

    if (!usuarioAtualizado) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Utilizador não encontrado.",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message:
        "Perfil atualizado com sucesso.",
      user: usuarioAtualizado,
    });
  } catch (error) {
    console.error(
      "[USUARIOS PATCH]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível atualizar o perfil.",
      },
      { status: 500 },
    );
  }
}

