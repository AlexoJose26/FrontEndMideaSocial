import "dotenv/config";

import { eq } from "drizzle-orm";

import { seedDb } from "./seed-db";
import { usuarios } from "./schema";
import { hashPassword } from "../auth/password";

async function seed() {
  console.log("Iniciando seed do BookNook...");
  console.log("");

  const emailDev = "dev@booknook.local";
  const senhaDev = "BookNook@123";

  const [usuarioExistente] = await seedDb
    .select({
      id: usuarios.id,
      email: usuarios.email,
    })
    .from(usuarios)
    .where(eq(usuarios.email, emailDev))
    .limit(1);

  let usuarioId: string;

  if (usuarioExistente) {
    usuarioId = usuarioExistente.id;

    console.log("Usuario de desenvolvimento ja existe.");
    console.log(`Email: ${usuarioExistente.email}`);
  } else {
    const senhaHash = await hashPassword(senhaDev);

    const [novoUsuario] = await seedDb
      .insert(usuarios)
      .values({
        nome: "BookNook Dev",
        email: emailDev,
        senhaHash,
        bio: "Usuario de desenvolvimento do BookNook.",
      })
      .returning({
        id: usuarios.id,
      });

    if (!novoUsuario) {
      throw new Error(
        "Nao foi possivel criar o usuario de desenvolvimento.",
      );
    }

    usuarioId = novoUsuario.id;

    console.log("Usuario de desenvolvimento criado.");
  }

  console.log("");
  console.log("Nenhum livro sera criado pelo seed.");
  console.log(
    "Os livros serao obtidos atraves da pesquisa externa e adicionados ao banco apenas quando necessario.",
  );

  console.log("");
  console.log("Seed concluido com sucesso.");
  console.log("");

  console.log("Usuario de desenvolvimento:");
  console.log(`Email: ${emailDev}`);
  console.log(`Senha: ${senhaDev}`);
  console.log(`ID: ${usuarioId}`);
  console.log("");
}

seed()
  .catch((error) => {
    console.error("Erro durante o seed:", error);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });
