import { NextRequest, NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/require-user";

export async function GET(
  request: NextRequest,
) {
  try {
    // ---------------------------------------------------------
    // VALIDAR SESSÃO
    // ---------------------------------------------------------

    const auth = await requireUser(request);

    if (!auth.user) {
      return NextResponse.json(
        {
          success: false,
          message:
            auth.error || "Não autenticado.",
          user: null,
        },
        {
          status: auth.status || 401,
        },
      );
    }

    // ---------------------------------------------------------
    // UTILIZADOR AUTENTICADO
    // ---------------------------------------------------------

    return NextResponse.json(
      {
        success: true,
        message:
          "Utilizador obtido com sucesso.",
        user: auth.user,
        expiresAt:
          auth.session?.expiresAt ?? null,
      },
      {
        status: 200,
        headers: {
          "Cache-Control":
            "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error: unknown) {
    console.error(
      "[AUTH ME]",
      error,
    );

    return NextResponse.json(
      {
        success: false,
        message:
          "Não foi possível obter o utilizador.",
        user: null,
      },
      {
        status: 500,
      },
    );
  }
}
