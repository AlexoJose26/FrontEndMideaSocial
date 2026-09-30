import { NextRequest, NextResponse } from "next/server";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";

import { usuarios } from "@/lib/db/schema";

import { requireUser } from "@/lib/auth/require-user";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

/**
 * GET /api/usuarios/[id]
 *
 * Obtém os dados de um utilizador específico.
 */
export async function GET(
  request: NextRequest,
  context: RouteContext,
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

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "ID do utilizador não informado.",
        },
        { status: 400 },
      );
    }

    const [user] = await db
      .select({
        id: usuarios.id,
        nome: usuarios.nome,
        email: usuarios.email,
        fotoPerfil: usuarios.fotoPerfil,
        bio: usuarios.bio,
        createdAt: usuarios.createdAt,
        updatedAt: usuarios.updatedAt,
      })
      .from(usuarios)
      .where(eq(usuarios.id, id))
      .limit(1);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Utilizador não encontrado.",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error(
      "[USUARIO GET]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível obter o utilizador.",
      },
      { status: 500 },
    );
  }
}

/**
 * PATCH /api/usuarios/[id]
 *
 * Atualiza o perfil do utilizador autenticado.
 *
 * Exemplo:
 *
 * PATCH /api/usuarios/UUID
 *
 * Campos permitidos:
 * - nome
 * - bio
 * - fotoPerfil
 */
export async function PATCH(
  request: NextRequest,
  context: RouteContext,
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

    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "ID do utilizador não informado.",
        },
        { status: 400 },
      );
    }

    /*
     * Segurança:
     * o usuário autenticado só pode alterar
     * o próprio perfil.
     */
    if (auth.user.id !== id) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Não pode editar o perfil de outro utilizador.",
        },
        { status: 403 },
      );
    }

    /*
     * Verifica se o usuário realmente existe.
     */
    const [existingUser] = await db
      .select({
        id: usuarios.id,
      })
      .from(usuarios)
      .where(eq(usuarios.id, id))
      .limit(1);

    if (!existingUser) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Utilizador não encontrado.",
        },
        { status: 404 },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message:
            "Corpo da requisição inválido.",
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

    const data = body as Record<
      string,
      unknown
    >;

    /*
     * Nome
     */
    let nome: string | undefined;

    if (
      Object.prototype.hasOwnProperty.call(
        data,
        "nome",
      )
    ) {
      if (
        typeof data.nome !== "string"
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

      nome = data.nome.trim();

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
    let bio:
      | string
      | null
      | undefined;

    if (
      Object.prototype.hasOwnProperty.call(
        data,
        "bio",
      )
    ) {
      if (
        data.bio !== null &&
        typeof data.bio !== "string"
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "A bio deve ser um texto ou nula.",
          },
          { status: 400 },
        );
      }

      bio =
        data.bio === null
          ? null
          : data.bio.trim();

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
     */
    let fotoPerfil:
      | string
      | null
      | undefined;

    if (
      Object.prototype.hasOwnProperty.call(
        data,
        "fotoPerfil",
      )
    ) {
      if (
        data.fotoPerfil !== null &&
        typeof data.fotoPerfil !== "string"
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
        data.fotoPerfil === null
          ? null
          : data.fotoPerfil.trim();

      /*
       * Evita receber uma carga de dados
       * excessivamente grande.
       */
      if (
        typeof fotoPerfil === "string" &&
        fotoPerfil.length > 5_000_000
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              "A foto de perfil é demasiado grande.",
          },
          { status: 400 },
        );
      }
    }

    /*
     * Não existe nada para atualizar.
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
     * Dados que realmente serão atualizados.
     *
     * Email e senhaHash ficam propositalmente
     * fora desta operação.
     */
    const values: {
      nome?: string;
      bio?: string | null;
      fotoPerfil?: string | null;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    if (nome !== undefined) {
      values.nome = nome;
    }

    if (bio !== undefined) {
      values.bio = bio;
    }

    if (fotoPerfil !== undefined) {
      values.fotoPerfil =
        fotoPerfil;
    }

    /*
     * Atualiza somente o usuário autenticado.
     */
    const [updatedUser] =
      await db
        .update(usuarios)
        .set(values)
        .where(eq(usuarios.id, id))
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

    if (!updatedUser) {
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
      user: updatedUser,
    });
  } catch (error) {
    console.error(
      "[USUARIO PATCH]",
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

