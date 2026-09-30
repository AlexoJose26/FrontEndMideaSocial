import "server-only";

import { NextRequest } from "next/server";

import { getSessionUser } from "@/lib/auth/session";

const AUTH_COOKIE_NAME = "authToken";

const FALLBACK_COOKIE_NAMES = [
  "auth_token",
  "token",
  "session",
  "sessionToken",
];

export async function requireUser(
  request: NextRequest,
) {
  try {
    let token: string | null = null;

    // =========================================================
    // 1. AUTHORIZATION: BEARER
    // =========================================================

    const authorization =
      request.headers.get("authorization");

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

    // =========================================================
    // 2. COOKIE PRINCIPAL
    // =========================================================

    if (!token) {
      token =
        request.cookies.get(
          AUTH_COOKIE_NAME,
        )?.value ?? null;
    }

    // =========================================================
    // 3. COOKIES ANTIGOS
    // =========================================================

    if (!token) {
      for (const cookieName of FALLBACK_COOKIE_NAMES) {
        const cookieToken =
          request.cookies.get(cookieName)?.value;

        if (cookieToken) {
          token = cookieToken;
          break;
        }
      }
    }

    // =========================================================
    // 4. NENHUM TOKEN
    // =========================================================

    if (!token) {
      return {
        user: null,
        session: null,
        error: "Não autenticado.",
        status: 401,
      };
    }

    // =========================================================
    // 5. VALIDAR SESSÃO NO POSTGRESQL
    // =========================================================

    const result =
      await getSessionUser(token);

    if (!result) {
      return {
        user: null,
        session: null,
        error: "Sessão expirada ou inválida.",
        status: 401,
      };
    }

    // =========================================================
    // 6. UTILIZADOR AUTENTICADO
    // =========================================================

    return {
      user: result.user,
      session: result.session,
      error: null,
      status: 200,
    };
  } catch (error) {
    console.error(
      "[REQUIRE USER]",
      error,
    );

    return {
      user: null,
      session: null,
      error:
        "Não foi possível validar a sessão.",
      status: 401,
    };
  }
}
