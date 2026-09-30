import { NextRequest, NextResponse } from "next/server";

import { revokeSession } from "@/lib/auth/session";

const AUTH_COOKIE_NAME = "authToken";

export async function POST(
  request: NextRequest,
) {
  try {
    // ---------------------------------------------------------
    // 1. TENTAR OBTER TOKEN PELO AUTHORIZATION
    // ---------------------------------------------------------

    const authorization =
      request.headers.get("authorization");

    let token: string | null = null;

    if (authorization) {
      const parts = authorization
        .trim()
        .split(/\s+/);

      if (parts.length === 2) {
        const [type, value] = parts;

        if (
          type.toLowerCase() === "bearer" &&
          value
        ) {
          token = value;
        }
      }
    }

    // ---------------------------------------------------------
    // 2. SE NÃO EXISTIR AUTHORIZATION,
    //    OBTER TOKEN PELO COOKIE
    // ---------------------------------------------------------

    if (!token) {
      token =
        request.cookies.get(
          AUTH_COOKIE_NAME,
        )?.value ?? null;
    }

    // ---------------------------------------------------------
    // 3. COMPATIBILIDADE COM COOKIES ANTIGOS
    // ---------------------------------------------------------

    if (!token) {
      const fallbackCookies = [
        "auth_token",
        "token",
        "session",
        "sessionToken",
      ];

      for (const cookieName of fallbackCookies) {
        const cookieToken =
          request.cookies.get(cookieName)?.value;

        if (cookieToken) {
          token = cookieToken;
          break;
        }
      }
    }

    // ---------------------------------------------------------
    // 4. REVOGAR SESSÃO
    // ---------------------------------------------------------

    if (token) {
      try {
        await revokeSession(token);

        console.log(
          "[AUTH LOGOUT] Sessão revogada.",
        );
      } catch (error) {
        console.error(
          "[AUTH LOGOUT] Erro ao revogar sessão:",
          error,
        );

        // Mesmo que a sessão já tenha sido
        // revogada ou não exista, continuamos
        // apagando o cookie.
      }
    } else {
      console.log(
        "[AUTH LOGOUT] Nenhum token encontrado.",
      );
    }

    // ---------------------------------------------------------
    // 5. CRIAR RESPOSTA
    // ---------------------------------------------------------

    const response = NextResponse.json(
      {
        success: true,
        message:
          "Sessão terminada com sucesso.",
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
    // 6. APAGAR COOKIE PRINCIPAL
    // ---------------------------------------------------------

    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: "",
      httpOnly: true,
      secure:
        process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
      expires: new Date(0),
    });

    // ---------------------------------------------------------
    // 7. APAGAR POSSÍVEIS COOKIES ANTIGOS
    // ---------------------------------------------------------

    const oldCookies = [
      "auth_token",
      "token",
      "session",
      "sessionToken",
    ];

    for (const cookieName of oldCookies) {
      response.cookies.set({
        name: cookieName,
        value: "",
        httpOnly: true,
        secure:
          process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
        expires: new Date(0),
      });
    }

    // ---------------------------------------------------------
    // 8. DEVOLVER RESPOSTA
    // ---------------------------------------------------------

    return response;
  } catch (error: unknown) {
    console.error(
      "[AUTH LOGOUT]",
      error,
    );

    // Mesmo em caso de erro, tentamos limpar
    // o cookie do navegador.

    const response = NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível terminar a sessão.",
      },
      {
        status: 500,
        headers: {
          "Cache-Control":
            "no-store, no-cache, must-revalidate",
        },
      },
    );

    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: "",
      httpOnly: true,
      secure:
        process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
      expires: new Date(0),
    });

    return response;
  }
}
