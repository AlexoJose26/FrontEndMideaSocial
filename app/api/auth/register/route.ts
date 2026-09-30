import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { usuarios } from "@/lib/db/schema";
import { hashPassword } from "@/lib/auth/password";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const nome = String(body?.nome ?? "").trim();

    const email = String(body?.email ?? "")
      .trim()
      .toLowerCase();

    const senha = String(body?.senha ?? "");

    // ---------------------------------------------------------
    // VALIDAÇÃO DO NOME
    // ---------------------------------------------------------

    if (nome.length < 3) {
      return NextResponse.json(
        {
          success: false,
          message:
            "O nome deve ter pelo menos 3 caracteres.",
          user: null,
        },
        { status: 400 },
      );
    }

    // ---------------------------------------------------------
    // VALIDAÇÃO DO EMAIL
    // ---------------------------------------------------------

    const formatoEmail =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email || !formatoEmail.test(email)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Introduza um endereço de email válido.",
          user: null,
        },
        { status: 400 },
      );
    }

    // ---------------------------------------------------------
    // VALIDAÇÃO DA PALAVRA-PASSE
    // ---------------------------------------------------------

    if (senha.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message:
            "A palavra-passe deve ter pelo menos 6 caracteres.",
          user: null,
        },
        { status: 400 },
      );
    }

    // ---------------------------------------------------------
    // VERIFICAR EMAIL EXISTENTE
    // ---------------------------------------------------------

    const [utilizadorExistente] = await db
      .select({
        id: usuarios.id,
      })
      .from(usuarios)
      .where(eq(usuarios.email, email))
      .limit(1);

    if (utilizadorExistente) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Já existe uma conta com este email.",
          user: null,
        },
        { status: 409 },
      );
    }

    // ---------------------------------------------------------
    // CRIPTOGRAFAR A PALAVRA-PASSE
    // ---------------------------------------------------------

    const senhaHash = await hashPassword(senha);

    // ---------------------------------------------------------
    // CRIAR UTILIZADOR NO POSTGRESQL
    // ---------------------------------------------------------

    const [novoUsuario] = await db
      .insert(usuarios)
      .values({
        nome,
        email,
        senhaHash,
        fotoPerfil: null,
        bio: null,
      })
      .returning({
        id: usuarios.id,
        nome: usuarios.nome,
        email: usuarios.email,
        fotoPerfil: usuarios.fotoPerfil,
        bio: usuarios.bio,
        createdAt: usuarios.createdAt,
        updatedAt: usuarios.updatedAt,
      });

    if (!novoUsuario) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Não foi possível criar a conta.",
          user: null,
        },
        { status: 500 },
      );
    }

    // ---------------------------------------------------------
    // RESPOSTA
    // ---------------------------------------------------------

    return NextResponse.json(
      {
        success: true,
        message: "Conta criada com sucesso.",
        user: novoUsuario,
      },
      {
        status: 201,
        headers: {
          "Cache-Control":
            "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error: unknown) {
    console.error(
      "[AUTH REGISTER]",
      error,
    );

    // PostgreSQL unique violation
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "23505"
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Já existe uma conta com este email.",
          user: null,
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível criar a conta.",
        user: null,
      },
      { status: 500 },
    );
  }
}
