import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

export async function hashPassword(
  password: string,
): Promise<string> {
  if (!password) {
    throw new Error("A senha é obrigatória.");
  }

  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compara uma senha normal com o hash armazenado no banco.
 */
export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  if (!password || !passwordHash) {
    return false;
  }

  return bcrypt.compare(password, passwordHash);
}
