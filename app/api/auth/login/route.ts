import { NextRequest, NextResponse } from "next/server";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";

import { usuarios } from "@/lib/db/schema";

import { verifyPassword } from "@/lib/auth/password";

import { createSession } from "@/lib/auth/session";

const SESSION_COOKIE_NAME = "authToken";

const SESSION_DURATION_DAYS = 7;

const SESSION_MAX_AGE =
  SESSION_DURATION_DAYS * 24 * 60 * 60;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const email = String(body?.email ?? "")
      .trim()
      .toLowerCase();

    const senha = String(body?.senha ?? "");

    // ---------------------------------------------------------
    // VALIDAÇÃO DO EMAIL
    // ---------------------------------------------------------

    if (!email) {
      return NextResponse.json(
        {
          success: false,
          message: "O email é obrigatório.",
          user: null,
        },
        {
          status: 400,
        },
      );
    }

    // ---------------------------------------------------------
    // VALIDAÇÃO DA PALAVRA-PASSE
    // ---------------------------------------------------------

    if (!senha) {
      return NextResponse.json(
        {
          success: false,
          message: "A palavra-passe é obrigatória.",
          user: null,
        },
        {
          status: 400,
        },
      );
    }

    // ---------------------------------------------------------
    // PROCURAR UTILIZADOR
    // ---------------------------------------------------------

    const [user] = await db
      .select({
        id: usuarios.id,
        nome: usuarios.nome,
        email: usuarios.email,
        senhaHash: usuarios.senhaHash,
        fotoPerfil: usuarios.fotoPerfil,
        bio: usuarios.bio,
        createdAt: usuarios.createdAt,
        updatedAt: usuarios.updatedAt,
      })
      .from(usuarios)
      .where(eq(usuarios.email, email))
      .limit(1);

    // ---------------------------------------------------------
    // UTILIZADOR NÃO ENCONTRADO
    // ---------------------------------------------------------

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Email ou palavra-passe incorretos.",
          user: null,
        },
        {
          status: 401,
        },
      );
    }

    // ---------------------------------------------------------
    // VALIDAR PALAVRA-PASSE
    // ---------------------------------------------------------

    const passwordValid = await verifyPassword(
      senha,
      user.senhaHash,
    );

    if (!passwordValid) {
      return NextResponse.json(
        {
          success: false,
          message: "Email ou palavra-passe incorretos.",
          user: null,
        },
        {
          status: 401,
        },
      );
    }

    // ---------------------------------------------------------
    // CRIAR SESSÃO NO POSTGRESQL
    // ---------------------------------------------------------

    const session = await createSession(user.id);

    // ---------------------------------------------------------
    // UTILIZADOR SEGURO
    // Nunca enviar senhaHash
    // ---------------------------------------------------------

    const safeUser = {
      id: user.id,
      nome: user.nome,
      email: user.email,
      fotoPerfil: user.fotoPerfil,
      bio: user.bio,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    // ---------------------------------------------------------
    // CRIAR RESPOSTA
    // ---------------------------------------------------------

    const response = NextResponse.json(
      {
        success: true,
        message: "Login efetuado com sucesso.",
        token: session.token,
        expiresAt: session.expiresAt,
        user: safeUser,
      },
      {
        status: 200,
        headers: {
          "Cache-Control":
            "no-store, no-cache, must-revalidate",
        },
      },
    );

    // ---------------------------------------------------------
    // GRAVAR SESSÃO NO COOKIE
    // ---------------------------------------------------------

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: session.token,
      httpOnly: true,

      // Em desenvolvimento HTTP pode funcionar.
      // Em produção HTTPS será utilizado.
      secure: process.env.NODE_ENV === "production",

      sameSite: "lax",

      // O cookie deve estar disponível em toda a aplicação.
      path: "/",

      // 7 dias
      maxAge: SESSION_MAX_AGE,

      expires: new Date(session.expiresAt),
    });

    console.log(
      "[AUTH LOGIN] Sessão criada para:",
      user.email,
    );

    console.log(
      "[AUTH LOGIN] Cookie de autenticação criado.",
    );

    return response;
  } catch (error: unknown) {
    console.error("[AUTH LOGIN]", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível iniciar sessão.",
        user: null,
      },
      {
        status: 500,
      },
    );
  }
}
