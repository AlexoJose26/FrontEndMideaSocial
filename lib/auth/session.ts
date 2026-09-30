import "server-only";

import crypto from "node:crypto";

import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";

import {
  sessoes,
  usuarios,
} from "@/lib/db/schema";

const SESSION_DURATION_DAYS = 7;

function hashToken(
  token: string,
): string {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
}

function generateToken(): string {
  return crypto
    .randomBytes(48)
    .toString("base64url");
}

// =========================================================
// CRIAR SESSÃO
// =========================================================

export async function createSession(
  usuarioId: string,
) {
  const token = generateToken();

  const tokenHash = hashToken(token);

  const expiresAt = new Date(
    Date.now() +
      SESSION_DURATION_DAYS *
        24 *
        60 *
        60 *
        1000,
  );

  const [session] = await db
    .insert(sessoes)
    .values({
      usuarioId,
      tokenHash,
      expiresAt,
      revoked: false,
    })
    .returning({
      id: sessoes.id,
      usuarioId: sessoes.usuarioId,
      expiresAt: sessoes.expiresAt,
    });

  if (!session) {
    throw new Error(
      "Não foi possível criar a sessão.",
    );
  }

  return {
    token,
    sessionId: session.id,
    userId: session.usuarioId,
    expiresAt: session.expiresAt,
  };
}

// =========================================================
// OBTER SESSÃO
// =========================================================

export async function getSession(
  token: string,
) {
  if (!token) {
    return null;
  }

  const tokenHash = hashToken(token);

  const [session] = await db
    .select({
      sessionId: sessoes.id,
      userId: sessoes.usuarioId,
      expiresAt: sessoes.expiresAt,
      revoked: sessoes.revoked,
    })
    .from(sessoes)
    .where(
      eq(
        sessoes.tokenHash,
        tokenHash,
      ),
    )
    .limit(1);

  if (!session) {
    return null;
  }

  // Sessão revogada
  if (session.revoked) {
    return null;
  }

  // Sessão expirada
  const expiresAt =
    new Date(
      session.expiresAt,
    ).getTime();

  if (expiresAt <= Date.now()) {
    await revokeSessionById(
      session.sessionId,
    );

    return null;
  }

  return {
    sessionId: session.sessionId,
    userId: session.userId,
    expiresAt: session.expiresAt,
  };
}

// =========================================================
// REVOGAR SESSÃO PELO TOKEN
// =========================================================

export async function revokeSession(
  token: string,
): Promise<boolean> {
  if (!token) {
    return false;
  }

  const tokenHash = hashToken(token);

  const result = await db
    .update(sessoes)
    .set({
      revoked: true,
    })
    .where(
      and(
        eq(
          sessoes.tokenHash,
          tokenHash,
        ),
        eq(
          sessoes.revoked,
          false,
        ),
      ),
    )
    .returning({
      id: sessoes.id,
    });

  return result.length > 0;
}

// =========================================================
// REVOGAR POR ID
// =========================================================

export async function revokeSessionById(
  sessionId: string,
): Promise<boolean> {
  const result = await db
    .update(sessoes)
    .set({
      revoked: true,
    })
    .where(
      and(
        eq(
          sessoes.id,
          sessionId,
        ),
        eq(
          sessoes.revoked,
          false,
        ),
      ),
    )
    .returning({
      id: sessoes.id,
    });

  return result.length > 0;
}

// =========================================================
// REVOGAR TODAS AS SESSÕES DO UTILIZADOR
// =========================================================

export async function revokeAllUserSessions(
  usuarioId: string,
): Promise<void> {
  await db
    .update(sessoes)
    .set({
      revoked: true,
    })
    .where(
      and(
        eq(
          sessoes.usuarioId,
          usuarioId,
        ),
        eq(
          sessoes.revoked,
          false,
        ),
      ),
    );
}

// =========================================================
// LIMPAR SESSÕES REVOGADAS
// =========================================================

export async function cleanupSessions(): Promise<void> {
  await db
    .delete(sessoes)
    .where(
      eq(
        sessoes.revoked,
        true,
      ),
    );
}

// =========================================================
// OBTER UTILIZADOR DA SESSÃO
// =========================================================

export async function getSessionUser(
  token: string,
) {
  const session =
    await getSession(token);

  if (!session) {
    return null;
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
    .where(
      eq(
        usuarios.id,
        session.userId,
      ),
    )
    .limit(1);

  if (!user) {
    await revokeSessionById(
      session.sessionId,
    );

    return null;
  }

  return {
    session,
    user,
  };
}
